# Connect Supabase and Sarvam

Use **http://127.0.0.1:3000** consistently while setting up. Localhost and 127.0.0.1 have different cookies.

## 1. Supabase project and keys

1. Open https://supabase.com/dashboard and sign in.
2. Create a new project named `bachat-boss`, or choose a dedicated empty project. Keep the database password in your password manager; the app does not need it. Wait for the project to finish provisioning.
3. Open **Connect** in the project dashboard and copy **Project URL** into `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`.
4. Open **Settings → API Keys**. Copy the **publishable** key beginning `sb_publishable_` into `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Do not use a secret or service-role key.
5. Open **SQL Editor → New query**, paste the entire contents of `supabase/migrations/202612260001_workspace.sql`, and run it once in this dedicated project. It creates the tables, ownership policies and persistence functions. On an existing project where it has already been applied, do not rerun it; tell the developer instead.
6. Open **Authentication → URL Configuration**. Set **Site URL** to `http://127.0.0.1:3000`. Add `http://127.0.0.1:3000/auth/callback` to **Redirect URLs**, then save.
7. Under **Authentication → Sign In / Providers → Email**, confirm email sign-in is enabled. **Keep the default email templates.** If the dashboard says “Set up custom SMTP to edit templates”, skip template editing; custom SMTP is not required just to test with default emails. The default confirmation link works with the SDK’s PKCE flow and the app’s `?code=...` callback, provided it is opened in the same browser that requested it.
8. Start with the email associated with your Supabase account. Built-in email delivery restricts recipients and rate; if delivery is blocked, report that error so we can determine whether custom SMTP is needed for your intended recipient. Keep authentication checks enabled.

Optional later: with custom SMTP, templates can use a token-hash link to `/auth/callback?token_hash={{ .TokenHash }}&type=email`. The app supports that form too, but it is not a prerequisite for this local setup.

Sources: https://supabase.com/docs/guides/getting-started/api-keys and https://supabase.com/docs/guides/auth/redirect-urls; default-link PKCE support: https://supabase.com/docs/reference/javascript/auth-signinwithotp and https://supabase.com/docs/guides/auth/sessions/pkce-flow

## 2. Sarvam key

1. Open https://indus.sarvam.ai/ and sign in with the account associated with your hackathon registration.
2. Open **API Keys / Key Management** in the selected workspace.
3. Create a key named `bachat-boss-local`. Copy its value immediately into `SARVAM_API_KEY` in `.env.local`; the dashboard may show it only once.
4. Confirm the workspace has credits. Do not add a paid plan just to complete setup; investigate hackathon credits first if none are visible.

Source: https://docs.sarvam.ai/api-reference/authentication

## 3. Local configuration

The file `.env.local` already exists, is ignored by Git, and has owner-only read/write permissions. Add the real values on your computer, not in chat:

```dotenv
APP_MODE=supabase
APP_ORIGIN=http://127.0.0.1:3000
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_VALUE
SARVAM_API_KEY=YOUR_VALUE
SARVAM_CHAT_MODEL=sarvam-105b
SARVAM_STT_MODEL=saaras:v4
SARVAM_TTS_MODEL=bulbul:v3
SARVAM_TTS_SPEAKER=shubh
```

Set APP_MODE=supabase after applying the SQL. Keep model/speaker defaults unless your account reports that a version is unavailable.

## 4. Verification

```sh
npm run setup:check
npm run setup:check -- --live
npm run dev
```

The checker hides key values and upstream response bodies. `--live` calls Supabase public auth/settings and an unsigned-in workspace RPC, plus Sarvam chat, text-to-speech and speech-to-text using one synthetic sentence. These provider calls consume a small amount of credit. A successful unsigned-in permission denial only establishes that the RPC exists and denies anonymous execution; it does not prove signed-in persistence or full RLS isolation.

Restart the main server after editing environment values. Sign in at http://127.0.0.1:3000 with your email. Open the fresh email link in the **same browser** that requested it. If your email normally opens links in another browser, **right-click the unopened link → Copy link address**, then paste it into the original sign-in browser. Do not click it first: Supabase links are single-use, and reopening a consumed verification link returns `otp_expired`. If you already clicked it elsewhere, request one fresh link and use only that latest email. The developer can continue authenticated tests once you are signed in; no database password or elevated Supabase key is required by the application.

Live application checklist:

- Sign-in and callback preserve the host and authenticated cookies.
- Sample CSV imports into the real workspace once; reload preserves it.
- Discovery evidence matches the source records.
- Quest check-in creates exactly one XP award and the correctly labelled saving entry.
- Coach reports `source=sarvam`, not the offline fallback.
- English/Hindi coach, Bulbul audio and Saaras transcript work; transcript is reviewed before sending.
- Export and per-user isolation are verified with synthetic test data.
- Any destructive cleanup is limited to agreed disposable test data.

The standard `npm run test:e2e` suite uses its own synthetic server at port 3100 with live Sarvam disabled, and never reuses the signed-in server on port 3000. Hosted sign-in delivery and provider calls must be reported separately from those synthetic checks.

### Repeatable live Sarvam adapter checks

`npm run test:live:sarvam` loads the local keys and explicitly opts into three live adapter tests: English coach, Hindi coach and synthetic speech round-trip. Each coach test requires `source=sarvam`, so fallback responses cannot count as success. The regular suite skips these cases. This command consumes a small amount of credit and does not touch Supabase workspace records.

The chat adapter uses the V2 `reasoning_effort=none` setting and strict JSON Schema; JSON object mode alone does not enforce a reply field. The setup checker validates a structured response and uses a sufficient output budget.

### Sign-in cooldowns and retry errors

The app allows three sign-in requests per normalized email per 10-minute window and at least 60 seconds between sends. A rejected request does not extend its existing window or consume a different quota. HTTP 429 responses include `Retry-After` and a JSON `retryAfterSeconds` value.

- `SIGN_IN_APP_LIMIT`: the app's three-per-ten-minute limit; countdown is the remaining local window.
- `SIGN_IN_COOLDOWN`: a recent request; check the latest email and wait at least 60 seconds.
- `SIGN_IN_PROVIDER_LIMIT`: Supabase refused another email or a provider cooldown is still active. If Supabase supplies a delay, the app uses it. If it supplies no reset time, this release conservatively pauses for up to one hour because the default sender permits two emails per hour. That conservative pause is not a claim to know Supabase's exact quota reset.

The login button shows a countdown, retains the deadline across refreshes/tabs on the same origin, and never automatically sends an email when it expires. A failed resend clears stale success text. Cooldowns restrict requesting new emails; they do not prevent using the latest still-valid, unused link. Repeated clicks, changing browser origins or restarting the server are not a fix for Supabase's provider quota. For ongoing multi-user use, configure a proper SMTP sender.
