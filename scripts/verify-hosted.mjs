/** Opt-in real-account verification. No traces, screenshots, keys or passwords are logged. */
import { chromium } from "@playwright/test";
import { mkdir, stat, writeFile } from "node:fs/promises";
let phase = "configuration";
let browser;
let verifiedOrigin;
const checks = [];
const check = (condition, label) => {
  if (!condition) throw new Error(label);
  checks.push(label);
  console.log(`PASS  ${label}`);
};
try {
  const target = new URL(process.env.BACHAT_E2E_URL ?? "");
  const loopback = ["127.0.0.1", "localhost"].includes(target.hostname);
  if (
    (!loopback && target.protocol !== "https:") ||
    target.username ||
    target.password ||
    target.search ||
    target.hash ||
    target.pathname !== "/"
  )
    throw new Error(
      "Use an exact HTTPS production origin or loopback HTTP origin.",
    );
  if (!process.argv.includes("--reset-judge"))
    throw new Error(
      "This full test requires --reset-judge and a dedicated synthetic judge account.",
    );
  const email = process.env.JUDGE_TEST_EMAIL;
  const password = process.env.JUDGE_TEST_PASSWORD;
  if (!email || !password)
    throw new Error("Missing private judge test configuration.");
  try {
    const permissions = await stat(".env.judge.local");
    if (process.platform !== "win32" && permissions.mode & 0o077)
      throw new Error("Use chmod 600 .env.judge.local.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const origin = target.origin;
  verifiedOrigin = origin;
  browser = await chromium.launch();
  const makeContext = () =>
    browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const publicContext = await makeContext();
  const get = (context, path) =>
    context.request.get(`${origin}/api/${path}`, { timeout: 60_000 });
  const mutate = (context, path, data, method = "POST") =>
    context.request.fetch(`${origin}/api/${path}`, {
      method,
      headers: { Origin: origin },
      data,
      timeout: 60_000,
    });
  const read = async (context, path) => {
    const response = await get(context, path);
    check(response.ok(), `${path} is readable in the authenticated session`);
    return response.json();
  };
  phase = "public configuration and unauthenticated boundaries";
  const configResponse = await get(publicContext, "config");
  check(configResponse.ok(), "Public configuration endpoint is available");
  const config = await configResponse.json();
  check(
    config.mode === "supabase" &&
      config.judgeLoginEnabled &&
      config.aiConnected,
    "Full Supabase app, judge login and Sarvam are enabled",
  );
  check(
    (await get(publicContext, "account/export")).status() === 401,
    "Signed-out clients cannot export workspace data",
  );
  check(
    (await publicContext.request.get(`${origin}/.env.local`)).status() === 404,
    "Environment files are not served",
  );
  phase = "same-origin production configuration";
  const originProbe = await mutate(publicContext, "auth/judge", {});
  const originResult = await originProbe.json();
  check(
    originProbe.status() === 400 && originResult.error?.code === "VALIDATION",
    "Judge endpoint accepts the canonical production origin before credential entry",
  );
  const crossOriginProbe = await publicContext.request.post(
    `${origin}/api/auth/judge`,
    {
      headers: { Origin: "https://unrelated.example" },
      data: {},
      timeout: 60_000,
    },
  );
  check(
    crossOriginProbe.status() === 403,
    "Judge endpoint rejects unrelated browser origins",
  );
  const publicPage = await publicContext.newPage();
  await publicPage.goto(`${origin}/demo`);
  await publicPage
    .getByRole("button", { name: "Explore with sample data" })
    .waitFor();
  check(true, "Public sample playground opens without sign-in");
  await publicPage.close();
  const signIn = async (context) => {
    const page = await context.newPage();
    page.setDefaultTimeout(60_000);
    await page.goto(origin);
    await page.getByText("Judge sign-in", { exact: true }).click();
    await page
      .getByRole("textbox", { name: "Judge email", exact: true })
      .fill(email);
    await page.getByLabel("Judge password", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Sign in as judge", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Small wins. Real progress." })
      .waitFor();
    const overview = await read(context, "overview");
    check(
      overview.mode === "judge",
      "Authenticated identity is explicitly a synthetic judge account",
    );
    return page;
  };
  const importSample = async (page) => {
    await page
      .getByRole("button", { name: "Explore with sample data" })
      .click();
    await page
      .getByRole("button", { name: "Confirm import", exact: true })
      .click();
    await page
      .getByText("Your money picture is ready.", { exact: false })
      .waitFor();
  };
  const context = await makeContext();
  phase = "judge UI sign-in";
  const page = await signIn(context);
  const assertSyntheticWorkspace = async (currentContext) => {
    const existing = await read(currentContext, "account/export");
    const sampleResponse = await get(publicContext, "demo-sample");
    check(sampleResponse.ok(), "Canonical synthetic sample is available");
    const sample = await sampleResponse.json();
    const allowed = new Set(
      sample.rows
        .filter((row) => row.transaction)
        .map((row) => row.transaction.fingerprint),
    );
    check(
      existing.transactions.length <= 20 &&
        existing.transactions.every((row) => allowed.has(row.fingerprint)),
      "Workspace contains only shipped sample transactions before reset",
    );
    check(
      existing.imports.every((batch) =>
        batch.rows.every(
          (row) => !row.transaction || allowed.has(row.transaction.fingerprint),
        ),
      ),
      "Workspace has no private pending import previews",
    );
  };
  await assertSyntheticWorkspace(context);
  phase = "reset and import dedicated synthetic workspace";
  check(
    (await mutate(context, "account/data", undefined, "DELETE")).ok(),
    "Dedicated judge workspace reset succeeds",
  );
  await page.reload();
  await importSample(page);
  let overview = await read(context, "overview");
  check(
    overview.transactions.length === 20 &&
      overview.summary.spendingPaise === 4_271_500,
    "UI sample import persists all 20 rows with correct spending",
  );
  const denied = await mutate(context, "imports/preview", {
    csv: "date,description,amount,direction\n2026-12-25,Custom synthetic row,1,debit",
    mapping: {
      date: "date",
      description: "description",
      amount: "amount",
      direction: "direction",
      dateFormat: "YYYY-MM-DD",
    },
  });
  check(
    denied.status() === 400 &&
      (await denied.json()).error?.code === "SYNTHETIC_ONLY",
    "Judge server rejects custom CSV imports",
  );
  phase = "quest completion and idempotency";
  await page
    .getByRole("button", { name: "Accept quest", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Check in", exact: true })
    .first()
    .click();
  await page
    .getByRole("checkbox", { name: "I confirm this action.", exact: false })
    .check();
  await page
    .getByRole("button", { name: "Complete quest", exact: false })
    .click();
  await page.getByText("30 XP earned").waitFor();
  overview = await read(context, "overview");
  const quest = overview.quests.find((item) => item.status === "completed");
  check(
    Boolean(quest) && overview.xp === 30 && overview.savings.length === 0,
    "Review earns 30 XP without creating a saving",
  );
  const retry = await mutate(context, `quests/${quest.id}/check-ins`, {
    version: 1,
    action: "reviewed",
    confirmed: true,
  });
  check(retry.ok(), "Completed check-in accepts a safe retry");
  let state = await read(context, "account/export");
  check(
    state.rewards.length === 1 && state.rewards[0].xp === 30,
    "Retry does not duplicate XP",
  );
  check(
    !JSON.stringify(state).includes(password) &&
      !JSON.stringify(state).includes('"access_token"'),
    "Workspace export contains no sign-in credentials",
  );
  phase = "fresh authenticated session and persistence";
  const secondContext = await makeContext();
  const secondPage = await signIn(secondContext);
  const persisted = await read(secondContext, "overview");
  check(
    persisted.xp === 30 &&
      persisted.transactions
        .map((row) => row.id)
        .sort()
        .join() ===
        overview.transactions
          .map((row) => row.id)
          .sort()
          .join(),
    "Database progress survives a fresh browser sign-in",
  );
  phase = "live Sarvam chat and speech";
  await page
    .getByRole("button", { name: "Money coach", exact: false })
    .first()
    .click();
  await page.getByRole("checkbox").check();
  const chat = async (language, message) => {
    await page
      .getByRole("combobox", { name: "Coach language" })
      .selectOption(language);
    await page.getByRole("textbox", { name: "Message to Boss" }).fill(message);
    const pending = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/coach/messages") &&
        response.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    const response = await pending;
    const result = await response.json();
    check(
      response.ok() && result.source === "sarvam" && Boolean(result.reply),
      `Live Sarvam coach succeeds in ${language}`,
    );
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .waitFor({ state: "visible" });
    return result;
  };
  await chat("en", "Suggest one small saving step in one short sentence.");
  const speechPending = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/voice/speak") &&
      response.request().method() === "POST",
  );
  await page
    .getByRole("button", { name: "Listen", exact: false })
    .last()
    .click();
  const speechResponse = await speechPending;
  const speech = await speechResponse.json();
  const audio = Buffer.from(speech.audio ?? "", "base64");
  check(
    speechResponse.ok() &&
      audio.length > 1000 &&
      audio.length < 2_000_000 &&
      audio.toString("ascii", 0, 4) === "RIFF",
    "Live Bulbul returns playable WAV audio",
  );
  const transcriptResponse = await context.request.post(
    `${origin}/api/voice/transcribe`,
    {
      headers: { Origin: origin },
      multipart: {
        consent: "true",
        file: {
          name: "synthetic-coach.wav",
          mimeType: "audio/wav",
          buffer: audio,
        },
      },
      timeout: 60_000,
    },
  );
  const transcript = await transcriptResponse.json();
  check(
    transcriptResponse.ok() && Boolean(transcript.transcript?.trim()),
    "Live Saaras transcribes synthetic Bulbul speech",
  );
  await chat("hi", "बचत की एक छोटी आदत एक वाक्य में सुझाइए।");
  state = await read(context, "account/export");
  check(
    state.aiRuns.length === 2 &&
      state.aiRuns.every((run) => run.outcome === "success"),
    "Both live coach calls persist successful AI-run evidence",
  );
  phase = "mobile layout";
  await secondPage.setViewportSize({ width: 390, height: 844 });
  check(
    await secondPage.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    "Authenticated mobile layout fits the viewport",
  );
  phase = "leave clean sample state for judging";
  await assertSyntheticWorkspace(secondContext);
  check(
    (await mutate(secondContext, "account/data", undefined, "DELETE")).ok(),
    "Test-only judge progress is cleared",
  );
  await secondPage.setViewportSize({ width: 1440, height: 1000 });
  await secondPage.reload();
  await importSample(secondPage);
  const finalState = await read(secondContext, "overview");
  check(
    finalState.transactions.length === 20 &&
      finalState.xp === 0 &&
      finalState.quests.length === 0,
    "Judge workspace is ready with 20 sample rows and fresh quests",
  );
  phase = "logout";
  check(
    (await mutate(context, "auth/logout", {})).ok(),
    "First browser session signs out",
  );
  await secondPage
    .getByRole("button", { name: "Settings", exact: true })
    .click();
  await secondPage
    .getByRole("button", { name: "Sign out", exact: true })
    .click();
  await secondPage
    .getByRole("heading", { name: "Welcome to Bachat Boss." })
    .waitFor();
  check(
    (await get(secondContext, "account/export")).status() === 401,
    "Signed-out judge session loses workspace access",
  );
  await mkdir(".deployment", { recursive: true });
  await writeFile(
    ".deployment/hosted-results.json",
    JSON.stringify(
      {
        verifiedAt: new Date().toISOString(),
        origin,
        checks,
        smtp: "Owner must verify receipt and opening of one ordinary email link separately.",
      },
      null,
      2,
    ),
    { mode: 0o600 },
  );
  console.log(
    `PASS  ${checks.length} hosted checks; clean sample left for judging. SMTP inbox confirmation remains a separate check.`,
  );
} catch {
  try {
    await mkdir(".deployment", { recursive: true });
    await writeFile(
      ".deployment/hosted-results.json",
      JSON.stringify(
        {
          status: "failed",
          verifiedAt: new Date().toISOString(),
          origin: verifiedOrigin,
          phase,
          checksCompleted: checks,
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
  } catch {
    /* Do not risk exposing a credential-bearing raw error while writing diagnostics. */
  }
  // Playwright errors can echo fill() arguments. Never print the raw error or stack.
  console.error(
    `FAIL  ${phase}. Credentials and raw browser errors were withheld. Check the launch runbook and deployed logs.`,
  );
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
