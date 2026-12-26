import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { applicationOrigin } from "@/platform/auth/origin";
const { exchange, verify } = vi.hoisted(() => ({
  exchange: vi.fn(),
  verify: vi.fn(),
}));
vi.mock("@/platform/auth/context", () => ({
  authClient: async () => ({
    auth: { exchangeCodeForSession: exchange, verifyOtp: verify },
  }),
}));
import { GET } from "@/app/auth/callback/route";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});
describe("hosted sign-in callback", () => {
  it("verifies token-hash email links used by server-rendered auth templates", async () => {
    vi.stubEnv("APP_ORIGIN", "http://127.0.0.1:3000");
    verify.mockResolvedValue({ error: null });
    const response = await GET(
      new NextRequest(
        "http://localhost:3000/auth/callback?token_hash=synthetic-hash&type=email",
        { headers: { host: "127.0.0.1:3000" } },
      ),
    );
    expect(verify).toHaveBeenCalledWith({
      token_hash: "synthetic-hash",
      type: "email",
    });
    expect(response.headers.get("location")).toBe("http://127.0.0.1:3000/");
    expect(exchange).not.toHaveBeenCalled();
  });
  it("rejects an unexpected email-link type without exchanging it", async () => {
    vi.stubEnv("APP_ORIGIN", "");
    const response = await GET(
      new NextRequest(
        "http://localhost:3000/auth/callback?token_hash=synthetic-hash&type=recovery",
        { headers: { host: "127.0.0.1:3000" } },
      ),
    );
    expect(verify).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toContain("auth=failed");
  });

  it("preserves the external Host when Next internally uses localhost", async () => {
    vi.stubEnv("APP_ORIGIN", "");
    exchange.mockResolvedValue({ error: null });
    const response = await GET(
      new NextRequest("http://localhost:3000/auth/callback?code=test-code", {
        headers: { host: "127.0.0.1:3000" },
      }),
    );
    expect(response.headers.get("location")).toBe("http://127.0.0.1:3000/");
    expect(exchange).toHaveBeenCalledWith("test-code");
  });
  it("returns expired links to the login page with a safe status flag", async () => {
    vi.stubEnv("APP_ORIGIN", "http://127.0.0.1:3000");
    exchange.mockResolvedValue({ error: { message: "expired" } });
    const response = await GET(
      new NextRequest("http://localhost:3000/auth/callback?code=expired", {
        headers: { host: "127.0.0.1:3000" },
      }),
    );
    expect(response.headers.get("location")).toBe(
      "http://127.0.0.1:3000/?auth=failed",
    );
  });
  it("does not redirect a mismatched Host to a configured application", () => {
    vi.stubEnv("APP_ORIGIN", "https://bachat.example");
    expect(() =>
      applicationOrigin(
        new Request("http://localhost/auth/callback", {
          headers: { host: "unexpected.example" },
        }),
      ),
    ).toThrow("Invalid application origin");
  });
});
