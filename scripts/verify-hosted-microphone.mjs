/** Real browser MediaRecorder/STT journey with generated speech in place of hardware input. */
import { chromium, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
let browser;
let diagnosticPage;
let voiceStatus;
let voiceErrorCode;
let phase = "configuration";
try {
  const origin = new URL(process.env.BACHAT_E2E_URL).origin;
  if (
    origin !== "https://bachat-boss-theta.vercel.app" &&
    !["http://127.0.0.1:3000", "http://localhost:3000"].includes(origin)
  )
    throw new Error("Unexpected test destination.");
  if (!process.env.JUDGE_TEST_EMAIL || !process.env.JUDGE_TEST_PASSWORD)
    throw new Error("Missing private test credentials.");
  const fixture = fileURLToPath(
    new URL("../tests/fixtures/synthetic-voice.wav", import.meta.url),
  );
  browser = await chromium.launch({
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${fixture}`,
    ],
  });
  const context = await browser.newContext({
    permissions: ["microphone"],
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  diagnosticPage = page;
  page.setDefaultTimeout(60_000);
  phase = "judge sign-in";
  await page.goto(origin);
  await page.getByText("Judge sign-in", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Judge email", exact: true })
    .fill(process.env.JUDGE_TEST_EMAIL);
  await page
    .getByLabel("Judge password", { exact: true })
    .fill(process.env.JUDGE_TEST_PASSWORD);
  await page
    .getByRole("button", { name: "Sign in as judge", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Small wins. Real progress." })
    .waitFor();
  const beforeResponse = await context.request.get(`${origin}/api/overview`);
  const before = await beforeResponse.json();
  if (!beforeResponse.ok() || before.mode !== "judge")
    throw new Error("Not a judge session.");
  let coachCalls = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/coach/messages")) coachCalls++;
  });
  phase = "microphone recording and transcription";
  await page
    .getByRole("button", { name: "Money coach", exact: false })
    .first()
    .click();
  await page.getByRole("checkbox").check();
  phase = "microphone start";
  await page
    .getByRole("button", { name: "Record voice message", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Stop recording", exact: true })
    .waitFor();
  phase = "microphone stop and upload";
  await page.waitForTimeout(5000);
  const pending = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/voice/transcribe") &&
      response.request().method() === "POST",
  );
  await page
    .getByRole("button", { name: "Stop recording", exact: true })
    .click();
  phase = "microphone transcription response";
  const response = await pending;
  const data = await response.json();
  voiceStatus = response.status();
  voiceErrorCode = data.error?.code;
  if (!response.ok() || !data.transcript?.trim())
    throw new Error("Transcription failed.");
  phase = "microphone transcript review UI";
  await expect(
    page.getByRole("textbox", { name: "Message to Boss", exact: true }),
  ).toHaveValue(data.transcript);
  await page
    .getByText("Transcript ready. Review it before sending.", { exact: true })
    .waitFor();
  if (coachCalls !== 0) throw new Error("Transcript was sent without review.");
  phase = "workspace preservation and logout";
  const after = await (
    await context.request.get(`${origin}/api/overview`)
  ).json();
  if (
    after.xp !== before.xp ||
    after.transactions
      .map((row) => row.id)
      .sort()
      .join() !==
      before.transactions
        .map((row) => row.id)
        .sort()
        .join()
  )
    throw new Error("Workspace changed during voice-only test.");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page
    .getByRole("heading", { name: "Welcome to Bachat Boss." })
    .waitFor();
  if (
    (await context.request.get(`${origin}/api/account/export`)).status() !== 401
  )
    throw new Error("Session still has access.");
  const result = {
    verifiedAt: new Date().toISOString(),
    origin,
    mediaSource: "synthetic Bulbul speech fixture, no hardware microphone",
    recordingStarted: true,
    stopTriggeredTranscription: true,
    transcriptionStatus: response.status(),
    transcriptShownForReview: true,
    automaticallySentToCoach: false,
    workspaceUnchanged: true,
    logoutDeniedExport: true,
  };
  await mkdir(".deployment", { recursive: true });
  await writeFile(
    ".deployment/hosted-microphone-results.json",
    JSON.stringify(result, null, 2),
    { mode: 0o600 },
  );
  console.log(JSON.stringify(result));
} catch {
  if (phase.startsWith("microphone") && diagnosticPage) {
    const alerts = await diagnosticPage
      .getByRole("alert")
      .allTextContents()
      .catch(() => []);
    console.log(
      JSON.stringify({
        phase,
        voiceStatus,
        voiceErrorCode,
        applicationAlerts: alerts.map((text) => text.slice(0, 300)),
      }),
    );
  }
  console.error(
    `FAIL ${phase}; raw browser errors and credentials suppressed.`,
  );
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
