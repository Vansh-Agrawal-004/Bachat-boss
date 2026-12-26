/** Safe diagnostics: never print keys, token-bearing URLs or upstream bodies. */
let failures = 0;
const live = process.argv.includes("--live");
const report = (pass, label, detail) => {
  console.log(`${pass ? "PASS" : "FAIL"}  ${label}: ${detail}`);
  if (!pass) failures++;
};
const configured = (name) => Boolean(process.env[name]?.trim());
const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SARVAM_API_KEY",
];
for (const name of required)
  report(
    configured(name),
    name,
    configured(name) ? "present (value hidden)" : "missing in .env.local",
  );
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
let validSupabase = false;
try {
  const url = new URL(supabaseUrl);
  validSupabase =
    url.protocol === "https:" &&
    url.hostname.endsWith(".supabase.co") &&
    url.pathname === "/" &&
    !url.search &&
    !url.username &&
    !url.password;
} catch {
  /* missing/malformed */
}
if (configured("NEXT_PUBLIC_SUPABASE_URL"))
  report(
    validSupabase,
    "Supabase URL",
    "expected https://PROJECT_REF.supabase.co",
  );
const validKey = Boolean(supabaseKey?.startsWith("sb_publishable_"));
if (configured("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"))
  report(
    validKey,
    "Supabase key type",
    "use a publishable key, never a secret/service-role key",
  );
report(
  !process.env.APP_ORIGIN || process.env.APP_ORIGIN === "http://127.0.0.1:3000",
  "Local origin",
  "use http://127.0.0.1:3000 consistently for this setup",
);
console.log(
  `INFO  App mode: ${process.env.APP_MODE === "supabase" ? "Supabase" : "synthetic demo (switch after setup)"}`,
);
if (!live)
  console.log(
    "INFO  Network tests not requested. Run npm run setup:check -- --live after adding the keys.",
  );
const request = (url, options = {}) =>
  fetch(url, { ...options, signal: AbortSignal.timeout(30_000) });
if (live && validSupabase && validKey) {
  try {
    const response = await request(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
    });
    report(
      response.ok,
      "Supabase authentication endpoint",
      `HTTP ${response.status}`,
    );
    if (response.ok) {
      const settings = await response.json();
      report(
        Boolean(settings.external?.email),
        "Email sign-in",
        "email provider must be enabled",
      );
    }
    const rpc = await request(`${supabaseUrl}/rest/v1/rpc/read_workspace`, {
      method: "POST",
      headers: { apikey: supabaseKey, "Content-Type": "application/json" },
      body: "{}",
    });
    const result = await rpc.json().catch(() => ({}));
    report(
      result.code === "42501" && [401, 403].includes(rpc.status),
      "Workspace RPC visibility",
      "expected permission denial for an unsigned-in caller; missing RPC means apply the migration",
    );
    console.log(
      "INFO  Authenticated persistence and row isolation still require a signed-in app session.",
    );
  } catch {
    report(
      false,
      "Supabase reachability",
      "request failed or timed out; verify URL, key and network",
    );
  }
}
if (live && configured("SARVAM_API_KEY")) {
  const headers = {
    "api-subscription-key": process.env.SARVAM_API_KEY,
    "Content-Type": "application/json",
  };
  try {
    const response = await request(
      "https://api.sarvam.ai/v2/chat/completions",
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: process.env.SARVAM_CHAT_MODEL || "sarvam-105b",
          reasoning_effort: "none",
          max_tokens: 700,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "Return JSON with only a reply field containing a short greeting.",
            },
            { role: "user", content: "Hello Boss." },
          ],
        }),
      },
    );
    const payload = await response.json().catch(() => ({}));
    const content = payload.choices?.[0]?.message?.content;
    let validReply = false;
    try {
      validReply = typeof JSON.parse(content).reply === "string";
    } catch {
      /* malformed or truncated response */
    }
    report(
      response.ok &&
        validReply &&
        payload.choices?.[0]?.finish_reason !== "length",
      "Sarvam chat",
      `HTTP ${response.status}; structured response validated, value hidden`,
    );
  } catch {
    report(false, "Sarvam chat", "request failed or timed out");
  }
  try {
    const response = await request("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers,
      body: JSON.stringify({
        text: "Hello Boss. Let us review one subscription today.",
        target_language_code: "en-IN",
        model: process.env.SARVAM_TTS_MODEL || "bulbul:v3",
        speaker: process.env.SARVAM_TTS_SPEAKER || "shubh",
      }),
    });
    const payload = await response.json().catch(() => ({}));
    const audio = payload.audios?.[0];
    report(
      response.ok && typeof audio === "string" && audio.length > 0,
      "Sarvam speech output",
      `HTTP ${response.status}`,
    );
    if (typeof audio === "string" && audio.length > 0) {
      const form = new FormData();
      form.set(
        "file",
        new Blob([Buffer.from(audio, "base64")], { type: "audio/wav" }),
        "synthetic-check.wav",
      );
      form.set("model", process.env.SARVAM_STT_MODEL || "saaras:v4");
      form.set("mode", "transcribe");
      const stt = await request("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        headers: { "api-subscription-key": process.env.SARVAM_API_KEY },
        body: form,
      });
      const transcript = await stt.json().catch(() => ({}));
      report(
        stt.ok &&
          typeof transcript.transcript === "string" &&
          transcript.transcript.trim().length > 0,
        "Sarvam speech input",
        `HTTP ${stt.status}; synthetic audio round-trip`,
      );
    }
  } catch {
    report(false, "Sarvam speech", "request failed or timed out");
  }
}
if (live)
  console.log(
    "INFO  Live checks use only a generic synthetic sentence and a minimal chat request; no portfolio data.",
  );
process.exitCode = failures ? 1 : 0;
