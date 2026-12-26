# Live service setup verification — 26 December 2026

**Later update:** authenticated testing is now complete for CSV import, restart persistence, quests and coach on the configured account. See [the authenticated end-to-end report](2026-12-26-authenticated-e2e.md). The pending notes below record earlier setup stages.

## Supabase connection

Passed: project authentication settings endpoint (HTTP 200), email provider enabled, migrated workspace RPC exists and denies unsigned-in execution. App is running in Supabase mode with Sarvam configured. Keys were read from gitignored `.env.local`; no key values are included in output or this report.

Pending: first user sign-in, authenticated CSV import, persistence through reload/restart, production-RPC quest completion, export, and a second authenticated account for hosted row-isolation checks. Embedded PostgreSQL isolation checks passing locally are not evidence of a completed hosted sign-in flow. The user must authenticate in the browser before these checks can continue.

## Sarvam live adapters

Passed: real coach application service in English; real coach application service in Hindi with Devanagari output; Bulbul audio → Saaras transcription through the production adapters. The tests assert `source=sarvam` so fallback guidance cannot produce a false pass. Test inputs were the bundled synthetic financial summary and a generic spoken sentence.

Found and fixed: tiny diagnostic budgets were exhausted before visible output; JSON object mode also allowed the model to echo input fields instead of returning a reply. V2 now uses explicit `reasoning_effort=none`, a strict JSON Schema requiring only `reply`, local Zod validation, bounded output, and a versioned coach.v2 prompt. No reasoning text is logged.

## Regression checks

28 ordinary tests pass. Three live tests run separately with explicit opt-in and all pass. Two isolated synthetic browser journeys pass (CSV → evidence → quest completion; mobile navigation). Standard tests never reuse the signed-in app server or call paid models.

## Repeat safely

- `npm run setup:check -- --live`: safe connection report, generic inputs only.
- `npm run test:live:sarvam`: live English/Hindi coach and voice adapter assertions; consumes small provider credits.
- `npm test`: no live provider calls; opt-in cases are skipped.
- `npm run test:e2e`: isolated synthetic server at port 3100.

No claim is made here that authenticated hosted end-to-end verification is complete. Update this report after browser sign-in and actual persistence checks.

## First sign-in retry

The first browser attempt returned Supabase `otp_expired`. The user confirmed they clicked the email verification link before copying it into the in-app browser. This reuses the single-use verification link; it is not evidence of invalid API keys or a migration failure. Request a fresh link once and copy it without opening it first, preserving the original browser’s PKCE verifier cookie. Authenticated persistence remains pending until a successful sign-in.

## Sign-in rate-limit UX correction

The user-reported “Take a short pause and try again” message originates from the application's local limiter. Its sign-in window was three requests per 10 minutes, but the response did not disclose the remaining wait and the UI allowed more resends. Preserve that abuse limit, add a 60-second resend guard, structured Retry-After metadata, distinct Supabase-limit errors, and a refresh-persistent countdown. When the provider does not supply a reset, a one-hour backoff is conservative, not a measured provider deadline. Failed sends no longer display an old success message.

Verification uses fake clocks, mocked Supabase responses and isolated browser routes; no additional real sign-in emails were requested during this fix. These tests do not prove a live email was delivered or the user has signed in. Authenticated persistence verification remains pending.
