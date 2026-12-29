# Bachat Boss 🌱

**Small wins. Real progress.** A playful saving companion built for the Sarvam Year-End Hackathon, **Save More Money** track.

Import transactions, understand spending, choose a small quest, and collect XP for useful actions. Money outcomes stay separate from game rewards.

![Bachat Boss synthetic dashboard](docs/screenshots/desktop.png)

**Live app:** https://bachat-boss-theta.vercel.app · [Try the synthetic playground](https://bachat-boss-theta.vercel.app/demo)

Ordinary email-link sign-in is owner-confirmed. The dedicated judge login, cloud persistence, quests, English/Hindi coach and browser voice flow passed [hosted verification](docs/verification/2026-12-29-hosted-e2e.md). Judge credentials are supplied privately with the submission.

## Public demo and submission

A no-sign-in synthetic playground is available at `/demo`. Its progress stays in the visitor's browser tab, and its coach is explicitly built-in guidance. Signed-in accounts use Supabase and live Sarvam. See [release status](docs/verification/public-release.md) for the verified public URL and [submission kit](docs/submission/README.md) for the brief and walkthrough.

[Final submission answers and judge guide](docs/submission/README.md)

### Video walkthrough

[Watch the Bachat Boss walkthrough](https://drive.google.com/file/d/1Jb5_WNH5nFh_aSzQXUsmdwN7EbswPJUj/view?usp=drivesdk) — sample transaction import, a subscription review quest, and the Sarvam Money Coach in English and Hindi.

## Run locally

Requires Node.js 24.x and npm. No external credentials are needed for the synthetic demo.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open http://127.0.0.1:3000. Choose **Explore with sample data → Confirm import → Why this? → Accept quest → Check in**.

Demo mode accepts the included synthetic CSV only. Sessions are isolated by an HTTP-only cookie, stored in memory, and expire after 24 hours or a server restart. Demo mode requires a single long-lived server instance; serverless/multiple-instance deployments require Supabase mode.

## What works

- Responsive dashboard, transaction table and category correction.
- CSV column mapping, explicit date format, validation, duplicate review and retry-safe commit.
- Exact integer-paise calculations; transfers excluded, refunds reduce spending.
- Subscription review and takeaway quests with source evidence and versioned rules.
- Check-ins, one-time XP and separately labelled user-reported one-off/monthly outcomes.
- Optional Sarvam 105B coach, Saaras transcription and Bulbul speech.
- Supabase Auth integration, normalized PostgreSQL tables, owner policies and atomic persistence RPCs.
- Workspace data export/deletion, request IDs, safe structured logs and optional OpenTelemetry.

## Deploy the full app and judge login

Follow [Full app launch: Vercel, SMTP and judge account](docs/runbooks/full-app-launch.md). The judge account is a separate, ordinary Supabase email/password user configured by `JUDGE_LOGIN_EMAIL`. Its shared workspace accepts only the included synthetic sample; live Sarvam and game features remain available. Personal accounts retain email-link sign-in and private CSV imports. Logout ends the current browser session.

The judge password belongs in Supabase Auth and the submission's private credentials field, never in the repository or Vercel environment. Hosted verification is opt-in through `npm run test:hosted -- --reset-judge`, with private credentials in gitignored `.env.judge.local`. It resets only an authenticated workspace explicitly identified as a judge account and leaves a fresh sample for evaluation. A deployed build is not a verified release until those checks pass.

## Connect real accounts

1. Create a Supabase project and apply `supabase/migrations/202612260001_workspace.sql` in its SQL editor (or through your migration tooling).
2. Set `APP_MODE=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` or the deployment environment.
3. In Supabase Auth, configure the site URL and allow the exact `/auth/callback` URL for local and deployed origins. Enable email sign-in and configure email delivery for production.
4. Set `APP_ORIGIN` to the exact deployed origin, with no trailing slash.
5. Restart the server, sign in using the emailed link and import a supported CSV.

Never put a Supabase service-role key in the app. The configured Supabase project passed authenticated import, quest and restart-persistence checks; repeat smoke tests for each new deployment. Embedded PostgreSQL tests separately exercise migration/RLS/RPC semantics.

### CSV contract

CSV UTF-8, header row, at most 1 MB / 1,000 rows per import; 10,000 transactions per workspace. One account and INR in this release. Required mapped fields: date, description, positive amount and direction (`debit`/`credit`, `DR`/`CR`). Optional category must match one offered in the UI. Choose YYYY-MM-DD, DD/MM/YYYY or MM/DD/YYYY explicitly. Own-account transfers and refunds can be corrected in the category selector.

```csv
date,description,amount,direction,category
2026-12-01,Salary,65000,credit,Income
2026-12-05,Spotify,119,debit,Subscriptions
```

## Connect Sarvam

Set `SARVAM_API_KEY` on the server. Models are configured in `.env.example`; adjust to the versions/speakers available to your Sarvam account. The coach uses `sarvam-105b`; voice input uses `saaras:v4`; speech defaults to stable `bulbul:v3`/`shubh`, with model and speaker overridable together. [Provider docs](https://docs.sarvam.ai/api/getting-started/models).

The coach requires explicit consent to send the message and a minimal summary. Merchant descriptions and account IDs are excluded from the summary. Voice recording is limited to 20 seconds / 2 MB and requires confirmation before sending a transcript. Missing credentials, invalid provider replies and upstream failures produce clearly labelled built-in guidance. No model response directly changes financial records. Live coach calls in English and Hindi and a synthetic speech round-trip passed with the configured account key; see the verification report.

## Architecture and maintenance

- [Approved HLD](docs/architecture/HLD.md)
- [Approved LLD](docs/architecture/LLD.md)
- [Implementation decisions](docs/decisions/0002-bounded-workspace-transactions.md)
- [Operations and deployment](docs/runbooks/operations.md)
- [Requirements and test traceability](docs/architecture/traceability.md)
- [API reference](docs/architecture/API.md)
- [Public playground design](docs/decisions/0003-public-playground.md)

`src/modules` holds framework-independent financial/game rules. `src/platform` holds authentication, repositories and telemetry. `src/integrations/sarvam` owns provider calls. Thin Next.js handlers delegate to `src/server/http`. Feature UI components share a typed controller; UI contains no financial calculations beyond formatting and parsing user-entered amounts.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run format:check
```

Unit tests cover money, imports, quests, provider failures and HTTP boundaries. Embedded PostgreSQL tests execute the actual migration and test atomicity, ownership, direct-write denial and cleanup. Playwright checks import → evidence → quest completion, reload persistence and mobile navigation.

## Current scope and limits

This first release is a spending-and-quests application. Portfolio aggregation, bank sync, goals, notifications, detailed correction/reversal workflows and deleting the authentication identity are follow-up work. Workspace deletion removes financial/game data, not the sign-in account. The current rate limiter is process-local; use a shared gateway limiter before scaling publicly. PostgreSQL saves use a bounded atomic aggregate replacement; move to incremental RPCs before increasing limits. See the implementation ADR for details.

**Savings labels:** reviewing a charge earns XP without claiming savings. A cancellation amount is a user-reported expected monthly reduction; it is not multiplied into annual realised savings. Cash flow is not account balance or net worth.

## Guided service setup

For exact dashboard clicks and local variable names, follow [Connect Supabase and Sarvam](docs/runbooks/service-setup.md). `npm run setup:check` checks local configuration without revealing keys; add `-- --live` to run synthetic provider connection checks. Live credentials and a signed-in session are required before hosted end-to-end tests can pass. Synthetic browser tests run separately on port 3100.

CSV import also supports **Paste CSV instead**, useful in mobile/embedded browsers where file selection is unavailable. File and paste paths share column mapping and validation. See the [authenticated end-to-end verification report](docs/verification/2026-12-26-authenticated-e2e.md) for live Supabase persistence, quest and Sarvam results and explicit test limits.
