import { describe, expect, it } from "vitest";
import { coach } from "@/modules/coach/application/coach-service";
import { emptyState } from "@/modules/money/domain/types";
import { sampleCsv, sampleMapping } from "@/modules/imports/application/sample";
import {
  previewImport,
  commitImport,
} from "@/modules/imports/application/import-service";
import { synthesize, transcribe } from "@/integrations/sarvam/client";
const live = process.env.BACHAT_RUN_LIVE_TESTS === "1";
describe.skipIf(!live)(
  "live Sarvam app integration (synthetic data only)",
  () => {
    for (const language of ["en", "hi"] as const)
      it(`uses the real coach adapter in ${language} without fallback`, async () => {
        const state = emptyState();
        const preview = previewImport(state, sampleCsv, sampleMapping);
        commitImport(
          state,
          preview.id,
          preview.rows.map((r) => r.rowNumber),
        );
        const response = await coach(
          state,
          "Help me pick one small subscription review quest.",
          language,
        );
        expect(response.source).toBe("sarvam");
        expect(response.reply.length).toBeGreaterThan(10);
        expect(response.reply).not.toMatch(/\bUI\b|\bAPI\b|यूआई|एपीआई/);
        expect(state.aiRuns[0].outcome).toBe("success");
        if (language === "hi")
          expect(response.reply).toMatch(/[\u0900-\u097F]/);
      }, 30_000);
    it("round-trips synthetic speech through the production voice adapters", async () => {
      const audio = await synthesize(
        "Hello Boss. Let us review one subscription today.",
        "en",
      );
      expect(audio.length).toBeGreaterThan(100);
      const file = new File(
        [Buffer.from(audio, "base64")],
        "synthetic-check.wav",
        { type: "audio/wav" },
      );
      const transcript = await transcribe(file);
      expect(transcript.toLowerCase()).toMatch(/boss|subscription|review/);
    }, 40_000);
  },
);
