# Full app deployment with a judge account

Owner setup and engineering verification are separate. No new database or migration is needed. Keep the existing Supabase project. The app uses a normal Supabase password session for one allowlisted judge email; personal users retain email-link sign-in. Both paths use the existing ownership policies. Judge imports are restricted to the shipped synthetic sample on the server.

## 1. Supabase: use your existing SMTP credentials

Open your project in https://supabase.com/dashboard. Under **Authentication → Email → SMTP Settings**, or **Authentication → Settings → SMTP** in dashboard variants, enable custom SMTP. Use the values issued by your provider:

| Supabase field | Value                                          |
| -------------- | ---------------------------------------------- |
| Sender email   | Your provider-verified From address            |
| Sender name    | `Bachat Boss`                                  |
| Host           | Your SMTP server hostname                      |
| Port           | The exact port from your provider              |
| Username       | Your SMTP username                             |
| Password       | Your SMTP password or provider-issued SMTP key |

Save. Keep default sign-in templates and email confirmation enabled. Verify that your sender is approved for external recipients and is outside any provider sandbox restriction. SMTP credentials belong here, not in Vercel, GitHub or chat. Do not request a test login until the final URLs below are set.

Official guide: https://supabase.com/docs/guides/auth/auth-smtp

## 2. Supabase: create a separate judge account

In **Authentication → Users → Add user → Create new user**, use a dedicated email/alias you control and a new strong password. Select **Auto Confirm User** for this one account. This creates a normal confirmed Auth user without needing a judge inbox. Do not turn off email confirmation globally, add the judge as an organization member, reuse your personal account, or use an administrator/service-role key in the app.

Keep the judge email and password for the final submission's private test-account fields. They do not belong in the public README. The judge account is shared: everyone with those credentials sees its synthetic progress. Do not enable personal financial data in it.

If the dashboard offers Invite and Create separately, use **Create**, which allows a password, rather than sending an invite. Ensure the Email provider is enabled under Authentication's sign-in/provider settings.

## 3. Vercel: import the repository

1. Sign in at https://vercel.com/new with your own account.
2. Import `Vansh-Agrawal-004/Bachat-boss` from GitHub. If asked to install/authorize the GitHub integration, grant this repository only. Review and approve that permission yourself.
   If Vercel says “install the GitHub integration first,” click Install/Connect GitHub and install the official Vercel GitHub App for the account owning the repo. Choose **Only select repositories → Bachat-boss** and approve the access yourself. Return to Vercel, refresh the repository list, and import it. If the app is already installed, adjust its repository access in GitHub Settings → Applications → Installed GitHub Apps → Vercel → Configure. Do not grant access to all repositories just to resolve this message.

3. Project name: `bachat-boss` (or an available variant). Root directory: repository root (`./`). Framework: **Next.js**. Production branch: **main**. Node: **24.x**. Keep install/build defaults (`npm ci` / `npm run build`).
4. Add the environment variables below to **Production**. The source has Vercel configuration already. Use the latest commit containing judge sign-in.

| Name                                   | Value                                            |
| -------------------------------------- | ------------------------------------------------ |
| `APP_MODE`                             | `supabase`                                       |
| `PUBLIC_PLAYGROUND_ONLY`               | `0`                                              |
| `NEXT_PUBLIC_SUPABASE_URL`             | Copy from local `.env.local`                     |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Copy from local `.env.local`; never service-role |
| `SARVAM_API_KEY`                       | Copy from local `.env.local`, as a secret        |
| `SARVAM_CHAT_MODEL`                    | `sarvam-105b`                                    |
| `SARVAM_STT_MODEL`                     | `saaras:v4`                                      |
| `SARVAM_TTS_MODEL`                     | `bulbul:v3`                                      |
| `SARVAM_TTS_SPEAKER`                   | `shubh`                                          |
| `JUDGE_LOGIN_EMAIL`                    | Exact dedicated judge email from step 2          |

The judge password is stored by Supabase Auth. Do **not** add it to Vercel. Do not upload `.env.local`. The TTS version above matches the tested integration; it is not a claim to use the latest model.

5. Deploy. Copy the canonical **Production** URL, e.g. `https://your-project.vercel.app`, rather than a one-off preview URL. First deploy may omit `APP_ORIGIN`; set it immediately in the next step before testing email login.

Vercel environment guide: https://vercel.com/docs/environment-variables/managing-environment-variables

## 4. Set the exact origin and callbacks

In Vercel **Project Settings → Environment Variables**, add `APP_ORIGIN` in Production with that exact HTTPS origin, **without a trailing slash**.

In Supabase **Authentication → URL Configuration**:

- Site URL: `https://your-project.vercel.app`
- Additional Redirect URLs: `https://your-project.vercel.app/auth/callback`
- Keep `http://127.0.0.1:3000/auth/callback` for development.

In Vercel **Deployments**, redeploy the latest Production deployment so environment changes apply. Check that the Production URL opens without a Vercel login. Keep preview protection; only make the intended production app publicly accessible. Do not disable your Supabase ownership policies.

## 5. Give the developer test access without pasting passwords into chat

Send the public Production URL in chat. Create a file **`.env.judge.local`** at the repository root, containing:

```dotenv
BACHAT_E2E_URL=https://your-project.vercel.app
JUDGE_TEST_EMAIL=YOUR_DEDICATED_JUDGE_EMAIL
JUDGE_TEST_PASSWORD="YOUR_JUDGE_PASSWORD"
```

This filename is gitignored. Restrict its file permissions to the owner (`chmod 600 .env.judge.local`). Do not commit it. For local real-account testing, also set `JUDGE_LOGIN_EMAIL` in `.env.local` to the same judge email and use the local URL in this test file.

The automated command `npm run test:hosted -- --reset-judge` signs in through the UI, verifies the configured shared-judge mode before clearing anything, resets **that synthetic judge workspace only**, tests imports/quests/persistence/chat/voice/logout, and leaves a clean imported sample for judges. It records no browser trace, password screenshot or credential-bearing output. It never uses an administrator key or your personal workspace. Test results stay under ignored `.deployment/` until reviewed.

Do not provide your personal credentials in this file. The tool refuses workspace mutation if the authenticated account is not reported as a judge account.

## 6. Hosted verification

The developer will check:

- Public root/login/playground and unauthenticated export denial.
- Judge password session, sample import, rejected custom import, check-in retry/XP uniqueness, export and persistence in a second fresh sign-in session.
- Actual Sarvam English/Hindi chat, Bulbul response audio and a synthetic speech-to-text round-trip, with consent.
- Logout and loss of data access, mobile layout, no environment file served.
- Judge account reseeded with 20 synthetic transactions and zero completed quests for evaluation.

Separately, request **one** ordinary email-link login using an external address after SMTP and callbacks are correct. Open the newest unused link once in the same browser. Owner confirmation of delivery and the opened callback is required to mark the entire email journey passed. A password test alone does not prove SMTP delivery.

The old owner workspace remains untouched. Existing embedded PostgreSQL tests verify RLS; hosted testing with only one judge identity is not a second real-user isolation test. A shared gateway limiter is needed beyond the app's supplemental process-local limits for broad public AI traffic.

The optional `npm run test:hosted:microphone` journey uses `tests/fixtures/synthetic-voice.wav` with Chromium's fake audio device to exercise Record → Stop → reviewable transcript on the hosted app. It opens no hardware microphone and does not change financial/game records.

## Completion

Only after successful hosted checks: update the release status, README and final submission with the verified URL and private judge credentials. Do not call the deployment verified merely because Vercel reports a successful build.
