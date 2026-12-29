# Judge-login release verification — December 29, 2026

## Implemented

A dedicated judge email is configured by `JUDGE_LOGIN_EMAIL`. The password endpoint delegates to Supabase `signInWithPassword` using the existing SSR client; no hardcoded password, token, service-role key or privileged database path is introduced. Missing configuration disables the endpoint and hides the form. Invalid identities and passwords receive the same safe error. Password attempts have a separate supplemental process-local rate limit, and do not consume the email resend cooldown.

The authenticated context classifies the dedicated identity as a judge. Both UI and server restrict imports to the included synthetic CSV. The dashboard labels progress as shared. Existing Supabase ownership policies continue to isolate that account. The form clears passwords after attempts and does not store them in browser storage. Logout uses local session scope so another judge's session is not globally signed out.

## Checks passed locally

- 49 unit/integration tests; 3 live tests skipped in the ordinary run.
- 9 isolated Chromium journeys, including judge password failure/success, independence from email cooldown, password clearing, synthetic import controls and logout UI.
- 3 opt-in live Sarvam tests using synthetic material: chat, synthesis and transcription all passed with the existing configuration.
- Typecheck, ESLint, production build, formatting and diff checks passed.
- No matches for configured credential values in current source or reachable Git history. This is a scan for the current known values, not a guarantee about unknown or previously rotated credentials.

## Hosted check preparation

`scripts/verify-hosted.mjs` signs in through the actual deployed UI with credentials supplied in gitignored `.env.judge.local`. It requires an explicit `--reset-judge` flag, verifies judge mode and checks existing records against the canonical sample before any reset. It then covers sample import, custom import denial, check-in retry/XP uniqueness, export, persistence in a second fresh session, English/Hindi Sarvam chat, Bulbul playback, a Saaras round-trip, mobile layout and logout. It leaves 20 imported sample rows with fresh quests.

No password-bearing traces, screenshots or raw Playwright errors are recorded. Hosted result summaries are written under ignored `.deployment/`. No owner workspace or administrator credential is used.

## Not yet verified

The Production URL is now https://bachat-boss-theta.vercel.app. Public preflight passed for the synthetic playground, but the deployed configuration still reports demo mode with Sarvam and judge login disabled. The private judge-test email and password have not been supplied. The real judge account password session, deployed database behavior, deployed Sarvam routes and SMTP delivery have therefore **not** passed hosted checks yet. Local judge browser tests mock only the auth boundary and cannot establish a real Supabase login.

Vercel import is complete; Production environment configuration remains pending. SMTP inbox receipt and opening of one ordinary sign-in link must be confirmed after the canonical production origin and callback are configured. No automatic email requests were sent during this release work.

Owner instructions: [Full app launch](../runbooks/full-app-launch.md).
