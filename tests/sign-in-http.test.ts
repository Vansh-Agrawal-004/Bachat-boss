import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const { send, password, signOut } = vi.hoisted(() => ({
  send: vi.fn(),
  password: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/platform/auth/context", () => ({
  authClient: async () => ({
    auth: { signInWithOtp: send, signInWithPassword: password, signOut },
  }),
  context: vi.fn(),
  mode: () => "supabase",
}));
import { GET, POST } from "@/server/http/handler";
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});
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

it("disables private endpoints in a public-only release while serving the sample preview", async () => {
  vi.stubEnv("PUBLIC_PLAYGROUND_ONLY", "1");
  const privateResponse = await GET(
    new NextRequest("http://127.0.0.1:3000/api/account/export"),
    {
      params: Promise.resolve({ path: ["account", "export"] }),
    },
  );
  expect(privateResponse.status).toBe(503);
  expect((await privateResponse.json()).error.code).toBe("PLAYGROUND_ONLY");
  const sampleResponse = await GET(
    new NextRequest("http://127.0.0.1:3000/api/demo-sample"),
    {
      params: Promise.resolve({ path: ["demo-sample"] }),
    },
  );
  expect(sampleResponse.status).toBe(200);
  const sample = await sampleResponse.json();
  expect(sample.rows).toHaveLength(20);
  expect(
    sample.rows.every((row: { errors: string[] }) => row.errors.length === 0),
  ).toBe(true);
  expect(send).not.toHaveBeenCalled();
});

it("accepts judge credentials only with a same-origin POST and never returns them", async () => {
  const email = `${crypto.randomUUID()}@example.com`;
  vi.stubEnv("JUDGE_LOGIN_EMAIL", email);
  password.mockResolvedValue({ data: { user: { email } }, error: null });
  const request = (origin: string) =>
    new NextRequest("http://127.0.0.1:3000/api/auth/judge", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
        origin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password: "synthetic-private-password" }),
    });
  const denied = await POST(request("https://other.example"), {
    params: Promise.resolve({ path: ["auth", "judge"] }),
  });
  expect(denied.status).toBe(403);
  expect(password).not.toHaveBeenCalled();
  const accepted = await POST(request("http://127.0.0.1:3000"), {
    params: Promise.resolve({ path: ["auth", "judge"] }),
  });
  expect(accepted.status).toBe(200);
  expect(await accepted.json()).toEqual({ signedIn: true });
  expect(accepted.headers.get("Cache-Control")).toContain("no-store");
  expect(send).not.toHaveBeenCalled();
});
it("blocks judge sign-in in a playground-only deployment", async () => {
  vi.stubEnv("PUBLIC_PLAYGROUND_ONLY", "1");
  const response = await POST(
    new NextRequest("http://127.0.0.1:3000/api/auth/judge", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
        origin: "http://127.0.0.1:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "synthetic@example.com",
        password: "synthetic-password",
      }),
    }),
    { params: Promise.resolve({ path: ["auth", "judge"] }) },
  );
  expect(response.status).toBe(503);
  expect(password).not.toHaveBeenCalled();
});
