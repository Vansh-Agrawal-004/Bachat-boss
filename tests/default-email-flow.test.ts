import { afterEach, expect, it, vi } from "vitest";
import { createServerClient } from "@supabase/ssr";
afterEach(() => vi.unstubAllGlobals());
it("starts default-email PKCE sign-in with a callback and browser verifier cookie", async () => {
  const jar = new Map<string, string>();
  const transport = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal("fetch", transport);
  const client = createServerClient(
    "https://example.supabase.co",
    "sb_publishable_test",
    {
      cookies: {
        getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
        setAll: (values) => {
          values.forEach(({ name, value }) => jar.set(name, value));
        },
      },
    },
  );
  const { error } = await client.auth.signInWithOtp({
    email: "synthetic@example.com",
    options: { emailRedirectTo: "http://127.0.0.1:3000/auth/callback" },
  });
  expect(error).toBeNull();
  const [url, options] = transport.mock.calls[0];
  expect(new URL(String(url)).searchParams.get("redirect_to")).toBe(
    "http://127.0.0.1:3000/auth/callback",
  );
  const body = JSON.parse(options.body);
  expect(body.code_challenge_method).toBe("s256");
  expect(body.code_challenge).toEqual(expect.any(String));
  expect([...jar.keys()].some((key) => key.includes("code-verifier"))).toBe(
    true,
  );
});
