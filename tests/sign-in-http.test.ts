import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/platform/auth/context", () => ({
  authClient: async () => ({ auth: { signInWithOtp: send } }),
  context: vi.fn(),
  mode: () => "supabase",
}));
import { POST } from "@/server/http/handler";
afterEach(() => vi.resetAllMocks());
it("returns provider identity and Retry-After metadata without leaking the upstream body", async () => {
  send.mockResolvedValue({
    error: {
      code: "over_email_send_rate_limit",
      status: 429,
      message: "upstream diagnostic should not be echoed",
    },
  });
  const request = new NextRequest("http://127.0.0.1:3000/api/auth/login", {
    method: "POST",
    headers: {
      host: "127.0.0.1:3000",
      origin: "http://127.0.0.1:3000",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email: `${crypto.randomUUID()}@example.com` }),
  });
  const response = await POST(request, {
    params: Promise.resolve({ path: ["auth", "login"] }),
  });
  expect(response.status).toBe(429);
  expect(response.headers.get("Retry-After")).toBe("3600");
  const payload = await response.json();
  expect(payload.error.code).toBe("SIGN_IN_PROVIDER_LIMIT");
  expect(payload.error.retryAfterSeconds).toBe(3600);
  expect(payload.error.message).not.toContain("upstream diagnostic");
});
