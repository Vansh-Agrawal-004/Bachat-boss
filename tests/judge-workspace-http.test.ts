import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { emptyState } from "@/modules/money/domain/types";
import { sampleCsv, sampleMapping } from "@/modules/imports/application/sample";
const { accountContext } = vi.hoisted(() => ({ accountContext: vi.fn() }));
vi.mock("@/platform/auth/context", () => ({
  context: accountContext,
  mode: () => "supabase",
  authClient: vi.fn(),
}));
import { authClient } from "@/platform/auth/context";
import { GET, POST } from "@/server/http/handler";
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});
it("reports shared judge mode and rejects a custom CSV before saving", async () => {
  const state = emptyState();
  const save = vi.fn();
  accountContext.mockResolvedValue({
    requestId: "synthetic",
    userId: crypto.randomUUID(),
    demo: false,
    judge: true,
    repository: { read: async () => structuredClone(state), save },
  });
  const overview = await GET(
    new NextRequest("http://127.0.0.1:3000/api/overview"),
    { params: Promise.resolve({ path: ["overview"] }) },
  );
  expect((await overview.json()).mode).toBe("judge");
  const request = (csv: string) =>
    new NextRequest("http://127.0.0.1:3000/api/imports/preview", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
        origin: "http://127.0.0.1:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ csv, mapping: sampleMapping }),
    });
  const denied = await POST(
    request(sampleCsv + "\n2026-12-25,Extra synthetic row,1,debit,Other"),
    { params: Promise.resolve({ path: ["imports", "preview"] }) },
  );
  expect(denied.status).toBe(400);
  expect((await denied.json()).error.code).toBe("SYNTHETIC_ONLY");
  expect(save).not.toHaveBeenCalled();
  const allowed = await POST(request(sampleCsv), {
    params: Promise.resolve({ path: ["imports", "preview"] }),
  });
  expect(allowed.status).toBe(200);
  expect((await allowed.json()).rows).toHaveLength(20);
  expect(save).toHaveBeenCalledOnce();
});

it.each([false, true])(
  "signs out only this browser session and surfaces provider failure (%s)",
  async (failure) => {
    accountContext.mockResolvedValue({
      userId: crypto.randomUUID(),
      demo: false,
      judge: true,
    });
    const signOut = vi.fn().mockResolvedValue({
      error: failure ? { message: "private provider diagnostic" } : null,
    });
    vi.mocked(authClient).mockResolvedValue({
      auth: { signOut },
    } as unknown as Awaited<ReturnType<typeof authClient>>);
    const response = await POST(
      new NextRequest("http://127.0.0.1:3000/api/auth/logout", {
        method: "POST",
        headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" },
      }),
      { params: Promise.resolve({ path: ["auth", "logout"] }) },
    );
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(response.status).toBe(failure ? 503 : 200);
    const result = await response.json();
    if (failure) expect(result.error.code).toBe("LOGOUT_UNAVAILABLE");
    else expect(result).toEqual({ signedOut: true });
    expect(JSON.stringify(result)).not.toContain("private provider diagnostic");
  },
);
