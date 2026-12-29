# Public release status — December 29, 2026

Public app: https://bachat-boss-theta.vercel.app

**The full app is deployed, and judge-access end-to-end verification passed.** Production reports Supabase mode with judge login and Sarvam enabled. The dedicated account's credentials are kept outside the public repository.

## Verified on the public deployment

- 43 hosted checks: real judge authentication, sample import, server rejection of custom judge imports, quest completion and retry-safe XP, export, persistence across two fresh sessions of the same account, English/Hindi live Sarvam chat, Bulbul WAV playback, Saaras transcription, mobile layout and logout.
- Separate real-browser Record/Stop/transcript journey using synthetic microphone input; transcript stays reviewable before sending. This uncovered a multipart MIME issue, fixed and verified after deployment.
- Signed-out exports return 401, unrelated origins are rejected and `.env.local` is not served.
- The judge workspace is ready with 20 synthetic transactions and fresh quests, zero XP and no saving claims.

Full evidence and limits: [Hosted verification report](2026-12-29-hosted-e2e.md).

## Remaining

1. Owner confirmation that ordinary personal email-link sign-in arrives and opens the deployed dashboard. Judge password access is verified and does not depend on SMTP.
2. Final submission review: use the live URL, private judge credentials, the final demo recording and every human teammate's registered details. Nothing has been submitted by the developer.

Deployment settings and reproduction: [Full app launch](../runbooks/full-app-launch.md).
