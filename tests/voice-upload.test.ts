import { afterEach, expect, it, vi } from "vitest";
import { transcribe } from "@/integrations/sarvam/client";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it.each([
  ["audio/webm;codecs=opus", "audio/webm", "recording.webm"],
  ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "recording.mp4"],
  ["audio/wav", "audio/wav", "recording.wav"],
])(
  "normalizes %s for Sarvam while preserving the recording bytes",
  async (type, expected, name) => {
    vi.stubEnv("SARVAM_API_KEY", "synthetic-test-key");
    vi.stubEnv("SARVAM_STT_MODEL", "saaras:v4");
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ transcript: "Synthetic speech" }), {
          status: 200,
        }),
      );
    vi.stubGlobal("fetch", fetch);
    expect(await transcribe(new File([bytes], name, { type }))).toBe(
      "Synthetic speech",
    );
    const form = fetch.mock.calls[0][1].body as FormData;
    const upload = form.get("file") as File;
    expect(upload.type).toBe(expected);
    expect(upload.name).toBe(name);
    expect(new Uint8Array(await upload.arrayBuffer())).toEqual(bytes);
    expect(form.get("model")).toBe("saaras:v4");
    expect(form.get("mode")).toBe("transcribe");
  },
);
