import { afterEach, describe, expect, it, vi } from "vitest";
import { coach } from "@/modules/coach/application/coach-service";
import { emptyState } from "@/modules/money/domain/types";
import { generateReply } from "@/integrations/sarvam/client";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Sarvam boundary", () => {
  it("falls back without a key and records the outcome without a raw message", async () => {
    vi.stubEnv("SARVAM_API_KEY", "");
    const state = emptyState();
    const result = await coach(state, "private message", "en");
    expect(result.source).toBe("fallback");
    expect(state.aiRuns[0].outcome).toBe("fallback_not_configured");
    expect(JSON.stringify(state.aiRuns)).not.toContain("private message");
  });
  it("falls back on an upstream failure", async () => {
    vi.stubEnv("SARVAM_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 503 })),
    );
    const state = emptyState();
    expect((await coach(state, "Help me start", "hi")).source).toBe("fallback");
    expect(state.aiRuns[0].outcome).toBe("fallback_provider_error");
  });
  it("rejects malformed model output instead of passing it into the UI", async () => {
    vi.stubEnv("SARVAM_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          choices: [
            { message: { content: '{"reply":12,"action":"transfer"}' } },
          ],
        }),
      ),
    );
    await expect(generateReply({}, "hello", "en")).rejects.toThrow();
  });
  it("sends a minimal structured summary and uses the configured provider model", async () => {
    vi.stubEnv("SARVAM_API_KEY", "test-key");
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [
          {
            message: { content: '{"reply":"Review one recurring charge."}' },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    const state = emptyState();
    const result = await coach(state, "Help me start", "en");
    expect(result.source).toBe("sarvam");
    const sent = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(sent.model).toBe("sarvam-105b");
    expect(sent.reasoning_effort).toBe("none");
    expect(sent.response_format.type).toBe("json_schema");
    expect(sent.response_format.json_schema.strict).toBe(true);
    expect(sent.response_format.json_schema.schema.required).toEqual(["reply"]);
    expect(sent.messages[0].content).not.toContain(state.accountId);
    expect(sent.messages[0].content).not.toContain("description");
  });
});
