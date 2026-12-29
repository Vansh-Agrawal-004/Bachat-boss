# Public release status — December 29, 2026

**Not deployed yet. No verified public URL is available.**

The credential-free public playground is implemented and its automated browser journey passed locally. An accountless Vercel deployment was attempted from a clean directory without environment files; Vercel returned HTTP 403 / `login_required`. An authenticated owner Vercel account is required to continue. No hosting project or public URL was returned.

The separate attempt to configure service credentials through CLI arguments was rejected by automatic approval review before execution. No credentials were transferred by that attempted action. Use the authenticated dashboard secret flow described in the runbook instead.

## Judge login release

The full-app code now includes a dedicated Supabase password login restricted by `JUDGE_LOGIN_EMAIL`, server-enforced synthetic imports for the shared account, and browser-local logout. Follow [the full launch instructions](../runbooks/full-app-launch.md). Local tests cover these boundaries; real-account hosted verification and owner SMTP inbox confirmation are still pending. No production URL or private judge test file has been provided to the developer yet.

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

1. Owner signs in to Vercel; deploy and record the production URL here.
2. Verify the public URL without host authentication, including sample import/quest/reload/reset and mobile layout.
3. For private accounts on the public link, configure hosting secrets, exact origin/callback and custom Supabase SMTP. The sample playground needs none of these credentials.
4. The separate Checkpoint 2 live Sarvam recording is now in `docs/demo/checkpoint-2-sarvam-demo-v2.mp4`, with its verification report. A longer final demo and viewer-friendly video hosting remain separate tasks.
5. Owner supplies registered identity privately and checks Discord for the actual final form. No organizer form or social post has been sent.

Deployment steps: [Vercel runbook](../runbooks/vercel-release.md).
