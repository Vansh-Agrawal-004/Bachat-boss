import { afterEach, describe, expect, it, vi } from "vitest";
import { rateLimit, rateLimitMany } from "@/platform/telemetry/rate-limit";
import { RetryableError } from "@/platform/errors";
import { requestEmailSignIn } from "@/platform/auth/sign-in";
import {
  formatCountdown,
  remainingSeconds,
} from "@/components/sign-in-cooldown";
afterEach(() => vi.useRealTimers());
describe("rate-limit reset semantics", () => {
  it("returns remaining wait, never extends it on blocked retries, and resets at the boundary", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000000);
    const key = crypto.randomUUID();
    rateLimit(key, 1, 60_000);
    vi.advanceTimersByTime(20_000);
    try {
      rateLimit(key, 1, 60_000);
      throw new Error("expected rejection");
    } catch (error) {
      expect(error).toBeInstanceOf(RetryableError);
      expect((error as RetryableError).retryAfterSeconds).toBe(40);
    }
    vi.advanceTimersByTime(10_000);
    expect(() => rateLimit(key, 1, 60_000)).toThrow();
    vi.advanceTimersByTime(30_000);
    expect(() => rateLimit(key, 1, 60_000)).not.toThrow();
  });
  it("does not consume another quota when one policy rejects a request", () => {
    const blocked = crypto.randomUUID(),
      unused = crypto.randomUUID();
    rateLimit(blocked, 1);
    expect(() =>
      rateLimitMany([
        { key: unused, limit: 1, windowMs: 60000 },
        { key: blocked, limit: 1, windowMs: 60000 },
      ]),
    ).toThrow();
    expect(() => rateLimit(unused, 1)).not.toThrow();
  });
  it("formats deadlines accurately", () => {
    expect(remainingSeconds(60000, 20001)).toBe(40);
    expect(remainingSeconds(60000, 60000)).toBe(0);
    expect(formatCountdown(599)).toBe("9:59");
  });
});
describe("email sign-in policy", () => {
  it("remembers a provider cooldown without issuing another email request or extending it", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000000);
    const email = `${crypto.randomUUID()}@example.com`;
    const auth = {
      signInWithOtp: vi
        .fn()
        .mockResolvedValue({
          error: { status: 429, message: "Request this after 120 seconds." },
        }),
    };
    await expect(
      requestEmailSignIn(auth, email, "http://127.0.0.1:3000"),
    ).rejects.toMatchObject({ retryAfterSeconds: 120 });
    vi.advanceTimersByTime(30000);
    await expect(
      requestEmailSignIn(auth, email, "http://127.0.0.1:3000"),
    ).rejects.toMatchObject({
      code: "SIGN_IN_PROVIDER_LIMIT",
      retryAfterSeconds: 90,
    });
    expect(auth.signInWithOtp).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(90000);
    await expect(
      requestEmailSignIn(auth, email, "http://127.0.0.1:3000"),
    ).rejects.toMatchObject({ retryAfterSeconds: 120 });
    expect(auth.signInWithOtp).toHaveBeenCalledTimes(2);
  });

  it("normalizes email identity and blocks concurrent resends without calling Supabase again", async () => {
    const email = `${crypto.randomUUID()}@example.com`;
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    expect(
      await requestEmailSignIn(
        { signInWithOtp },
        ` ${email.toUpperCase()} `,
        "http://127.0.0.1:3000",
      ),
    ).toEqual({ sent: true, retryAfterSeconds: 60 });
    await expect(
      requestEmailSignIn({ signInWithOtp }, email, "http://127.0.0.1:3000"),
    ).rejects.toMatchObject({
      code: "SIGN_IN_COOLDOWN",
      retryAfterSeconds: 60,
    });
    expect(signInWithOtp).toHaveBeenCalledTimes(1);
  });
  it("preserves the three-per-ten-minute limit", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000000);
    const email = `${crypto.randomUUID()}@example.com`;
    const auth = { signInWithOtp: vi.fn().mockResolvedValue({ error: null }) };
    for (let i = 0; i < 3; i++) {
      await requestEmailSignIn(auth, email, "http://127.0.0.1:3000");
      vi.advanceTimersByTime(60_000);
    }
    await expect(
      requestEmailSignIn(auth, email, "http://127.0.0.1:3000"),
    ).rejects.toMatchObject({
      code: "SIGN_IN_APP_LIMIT",
      retryAfterSeconds: 420,
    });
    expect(auth.signInWithOtp).toHaveBeenCalledTimes(3);
  });
  it("distinguishes provider hourly limits from our own limit", async () => {
    const auth = {
      signInWithOtp: vi.fn().mockResolvedValue({
        error: { status: 429, code: "over_email_send_rate_limit" },
      }),
    };
    await expect(
      requestEmailSignIn(
        auth,
        `${crypto.randomUUID()}@example.com`,
        "http://127.0.0.1:3000",
      ),
    ).rejects.toMatchObject({
      code: "SIGN_IN_PROVIDER_LIMIT",
      status: 429,
      retryAfterSeconds: 3600,
    });
  });
  it("uses a supplied provider cooldown rather than inventing an exact reset", async () => {
    const auth = {
      signInWithOtp: vi.fn().mockResolvedValue({
        error: {
          status: 429,
          message:
            "For security purposes, you can only request this after 47 seconds.",
        },
      }),
    };
    await expect(
      requestEmailSignIn(
        auth,
        `${crypto.randomUUID()}@example.com`,
        "http://127.0.0.1:3000",
      ),
    ).rejects.toMatchObject({
      code: "SIGN_IN_PROVIDER_LIMIT",
      retryAfterSeconds: 47,
    });
  });
});
