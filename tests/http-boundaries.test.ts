import { describe, expect, it } from "vitest";
import { assertSameOrigin } from "@/platform/auth/origin";
import { readBytes } from "@/server/http/read-body";
describe("HTTP boundaries", () => {
  it("accepts local external Host and rejects another origin", () => {
    expect(assertSameOrigin("http://127.0.0.1:3000", "127.0.0.1:3000")).toBe(
      "http://127.0.0.1:3000",
    );
    expect(() =>
      assertSameOrigin("https://evil.example", "127.0.0.1:3000"),
    ).toThrow();
    expect(() => assertSameOrigin(null, "localhost")).toThrow();
  });
  it("limits streamed bodies even when Content-Length is absent", async () => {
    const request = new Request("http://localhost", {
      method: "POST",
      body: "oversized",
    });
    await expect(readBytes(request, 3)).rejects.toThrow("too large");
  });
});
