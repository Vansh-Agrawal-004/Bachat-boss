# Public release status — December 29, 2026

Public URL: https://bachat-boss-theta.vercel.app

**Public deployment is reachable; full-app configuration is pending.** The deployed API currently reports `mode: demo`, `aiConnected: false` and `judgeLoginEnabled: false`. This is not yet a verified release of the Supabase/live-Sarvam app.

## Public preflight passed

An isolated, signed-out Chromium session verified HTTP 200 at the public root, the `/demo` sample import, quest completion, 30 XP after reload, and mobile width. Requests for `.env.local` returned 404. The anonymous root-mode export returned an empty synthetic demo workspace (zero transactions), consistent with the configured demo mode; it was not a Supabase account export. In the full production configuration, unauthenticated workspace exports must return 401.

The public browser playground stores synthetic progress in the visitor's tab. The root's process-memory demo is not appropriate for Vercel serverless persistence; set `APP_MODE=supabase` before evaluating real accounts.

The earlier accountless deployment attempt failed with 403/login required. The owner has since deployed through Vercel. No service credentials were transferred through the previously rejected CLI-argument action.

## Judge login release

The full-app code now includes a dedicated Supabase password login restricted by `JUDGE_LOGIN_EMAIL`, server-enforced synthetic imports for the shared account, and browser-local logout. Follow [the full launch instructions](../runbooks/full-app-launch.md). Local tests cover these boundaries; real-account hosted verification and owner SMTP inbox confirmation are still pending. The Production URL has been supplied and added to the gitignored private test file. Its judge email and password fields are still blank.

## Ready

- Responsive `/demo` sample playground, shared financial/game rules, tab-local persistence, reset and built-in English/Hindi guidance.
- Private Supabase and Sarvam app already verified locally; see the authenticated report.
- Vercel framework/region/function configuration, Node 24 engine, secret-file exclusions.
- Project brief, submission answers, model table, demo narration and unsent outreach drafts.
- Unit tests: 49 passed; opt-in live cases skipped during ordinary runs.
- Browser tests: 9 passed, including the new playground journey.
- Typecheck, lint and formatting passed.
- Optimized credential-free production build passed. Its isolated Chromium smoke verified root redirect, reload persistence, private API denial (503), synthetic endpoint (200), environment-file denial (404), new-tab isolation and mobile width, with no page errors.
- GitHub repository returned HTTP 200 without authentication.
- Silent synthetic walkthrough recorded at `docs/demo/bachat-boss-playground.mp4`; it demonstrates the game and built-in guidance, not live Sarvam.

## Must finish

1. In Vercel Production settings, configure `APP_MODE=supabase`, `PUBLIC_PLAYGROUND_ONLY=0`, the existing Supabase publishable configuration, `SARVAM_API_KEY`, `JUDGE_LOGIN_EMAIL`, and `APP_ORIGIN=https://bachat-boss-theta.vercel.app`.
2. Set the matching Supabase Site URL and exact `https://bachat-boss-theta.vercel.app/auth/callback`, and complete custom SMTP setup. Redeploy after changing environment variables.
3. Supply the dedicated judge credentials in local `.env.judge.local` (never in chat or GitHub), then run the opt-in hosted checks. Real hosted password authentication, Supabase persistence and live Sarvam have not been tested yet.
4. Confirm one ordinary email link arrives and opens correctly after SMTP/callback setup.
5. Update the final submission with verified app access and a final video. The existing Checkpoint 2 live recording is `docs/demo/checkpoint-2-sarvam-demo-v2.mp4`.

Deployment steps: [Full app launch](../runbooks/full-app-launch.md).
