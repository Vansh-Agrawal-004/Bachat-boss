import { afterEach, expect, it, vi } from "vitest";
import { signInJudge, isJudgeEmail } from "@/platform/auth/judge-sign-in";
const makeAuth = (email: string) => ({
  signInWithPassword: vi
    .fn()
    .mockResolvedValue({ data: { user: { email } }, error: null }),
  signOut: vi.fn().mockResolvedValue({ error: null }),
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});
it("requires an explicitly configured judge account and rejects other identities before provider access", async () => {
  vi.stubEnv("JUDGE_LOGIN_EMAIL", "");
  const auth = makeAuth("judge@example.com");
  await expect(
    signInJudge(auth, "judge@example.com", "synthetic-password"),
  ).rejects.toMatchObject({ code: "JUDGE_LOGIN_DISABLED" });
  vi.stubEnv("JUDGE_LOGIN_EMAIL", "judge@example.com");
  await expect(
    signInJudge(auth, "personal@example.com", "synthetic-password"),
  ).rejects.toMatchObject({ code: "INVALID_JUDGE_CREDENTIALS", status: 401 });
  expect(auth.signInWithPassword).not.toHaveBeenCalled();
});
it("normalizes email, preserves the exact password and uses ordinary provider authentication", async () => {
  const email = `${crypto.randomUUID()}@example.com`;
  vi.stubEnv("JUDGE_LOGIN_EMAIL", email.toUpperCase());
  const auth = makeAuth(email);
  expect(isJudgeEmail(` ${email} `)).toBe(true);
  expect(
    await signInJudge(auth, ` ${email.toUpperCase()} `, " synthetic password "),
  ).toEqual({ signedIn: true });
  expect(auth.signInWithPassword).toHaveBeenCalledWith({
    email,
    password: " synthetic password ",
  });
  expect(auth.signOut).not.toHaveBeenCalled();
});
it("does not expose upstream credential errors", async () => {
  const email = `${crypto.randomUUID()}@example.com`;
  vi.stubEnv("JUDGE_LOGIN_EMAIL", email);
  const auth = makeAuth(email);
  auth.signInWithPassword.mockResolvedValue({
    data: { user: null },
    error: { status: 400, message: "private diagnostic" },
  });
  await expect(
    signInJudge(auth, email, "synthetic-password"),
  ).rejects.toMatchObject({
    code: "INVALID_JUDGE_CREDENTIALS",
    message: "Judge email or password is incorrect.",
  });
});
it("clears an unexpected returned identity instead of accepting a different account", async () => {
  const email = `${crypto.randomUUID()}@example.com`;
  vi.stubEnv("JUDGE_LOGIN_EMAIL", email);
  const auth = makeAuth("different@example.com");
  await expect(
    signInJudge(auth, email, "synthetic-password"),
  ).rejects.toMatchObject({ status: 401 });
  expect(auth.signOut).toHaveBeenCalledOnce();
});
it("returns bounded retry metadata for provider limits", async () => {
  const email = `${crypto.randomUUID()}@example.com`;
  vi.stubEnv("JUDGE_LOGIN_EMAIL", email);
  const auth = makeAuth(email);
  auth.signInWithPassword.mockResolvedValue({
    data: { user: null },
    error: { status: 429 },
  });
  await expect(
    signInJudge(auth, email, "synthetic-password"),
  ).rejects.toMatchObject({ status: 429, retryAfterSeconds: 60 });
});
it("bounds repeated password attempts without extending the reset window", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
  const email = `${crypto.randomUUID()}@example.com`;
  vi.stubEnv("JUDGE_LOGIN_EMAIL", email);
  const auth = makeAuth(email);
  for (let i = 0; i < 10; i++)
    await signInJudge(auth, email, "synthetic-password");
  vi.advanceTimersByTime(10_000);
  await expect(
    signInJudge(auth, email, "synthetic-password"),
  ).rejects.toMatchObject({
    code: "JUDGE_SIGN_IN_LIMIT",
    retryAfterSeconds: 590,
  });
  expect(auth.signInWithPassword).toHaveBeenCalledTimes(10);
  vi.advanceTimersByTime(590_000);
  await expect(signInJudge(auth, email, "synthetic-password")).resolves.toEqual(
    { signedIn: true },
  );
});
