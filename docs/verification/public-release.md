# Public release status — December 29, 2026

Public app: https://bachat-boss-theta.vercel.app

**The full app is deployed, and judge-access end-to-end verification passed.** Production reports Supabase mode with judge login and Sarvam enabled. The dedicated account's credentials are kept outside the public repository.

## Verified on the public deployment

- 43 hosted checks: real judge authentication, sample import, server rejection of custom judge imports, quest completion and retry-safe XP, export, persistence across two fresh sessions of the same account, English/Hindi live Sarvam chat, Bulbul WAV playback, Saaras transcription, mobile layout and logout.
- Separate real-browser Record/Stop/transcript journey using synthetic microphone input; transcript stays reviewable before sending. This uncovered a multipart MIME issue, fixed and verified after deployment.
- Signed-out exports return 401, unrelated origins are rejected and `.env.local` is not served.
- The judge workspace is ready with 20 synthetic transactions and fresh quests, zero XP and no saving claims.

Full evidence and limits: [Hosted verification report](2026-12-29-hosted-e2e.md).

## Final submission readiness

The owner confirmed ordinary email-link sign-in works after correcting Supabase URLs. Signed-out access to the public repository and the full 3:29 Drive walkthrough was checked; the video plays without a Google login. The supplied final guidelines specify no hard video limit.

Copy-ready final answers: [Final submission](../submission/final-submission.md). Test-account instructions: [Judge guide](../submission/judge-guide.md). Team emails and judge credentials are kept in a gitignored local handoff; the owner will fill their own registered details and make the final submission.

## Nonblocking integration warning

The main CI check and Vercel deployment succeeded. A separate Supabase Preview check reports an existing `workspaces` table when attempting to replay the migration that was applied manually. Production flows passed independently. An authenticated project owner should reconcile the migration history using [the supported repair procedure](../runbooks/migration-history-repair.md). No remote schema or migration metadata was modified during packaging.

Deployment settings and reproduction: [Full app launch](../runbooks/full-app-launch.md).
