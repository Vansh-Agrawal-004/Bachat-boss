# Vercel release

For the current full-app release and dedicated judge account, follow [the complete launch instructions](full-app-launch.md).

## Release modes

- Public playground: `PUBLIC_PLAYGROUND_ONLY=1`, `APP_MODE=supabase`, **no service credentials**. `/` redirects to `/demo`; private endpoints return 503. Only a read-only synthetic preview is exposed. Browser storage survives reloads and is independent of serverless instance lifetimes.
- Full private app: omit `PUBLIC_PLAYGROUND_ONLY` (or set `0`), `APP_MODE=supabase`, configured Supabase/Sarvam variables. `/demo` remains public; `/` provides email sign-in. Configure production SMTP before inviting arbitrary email addresses.

Do not deploy `APP_MODE=demo` to Vercel. Its in-memory repository is only for a single local server.

## Authenticated deployment

1. Sign in to the official Vercel dashboard/CLI using the owner's account. Vercel's available accountless deployment path returned `login_required`/403 for this workspace, so there is no live URL from that attempt.
2. Import the public GitHub repository. Framework Next.js, root directory repository root, Node 24.x, default install/build commands. `vercel.json` chooses Mumbai and allows the bounded API routes 60 seconds.
3. For a playground-only launch, add only `APP_MODE=supabase` and `PUBLIC_PLAYGROUND_ONLY=1` in Production, then deploy. For the full app, use the secret setup below.
4. Open the Production URL without Vercel authentication. Turn off deployment protection for this intentionally public app if the plan/project enables it.
5. Record the real URL in `docs/verification/public-release.md` and the README. Run the hosted smoke below before marking ready.

## Full app secrets and auth

Use Vercel Project → Settings → Environment Variables, scoped to Production. Add values from local `.env.local` directly to the authenticated dashboard or approved secret-input tooling. Do not paste credentials into chat, command-line arguments, committed configuration, screenshots or documentation.

| Variable                               | Value                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| `APP_MODE`                             | `supabase`                                                                            |
| `APP_ORIGIN`                           | Exact public production origin, e.g. `https://your-project.vercel.app`, without slash |
| `PUBLIC_PLAYGROUND_ONLY`               | `0`                                                                                   |
| `NEXT_PUBLIC_SUPABASE_URL`             | The configured Supabase project URL                                                   |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Its publishable/anon key; never service-role                                          |
| `SARVAM_API_KEY`                       | Server-side Sarvam secret                                                             |
| `SARVAM_CHAT_MODEL`                    | `sarvam-105b`                                                                         |
| `SARVAM_STT_MODEL`                     | `saaras:v4`                                                                           |
| `SARVAM_TTS_MODEL`                     | `bulbul:v3`                                                                           |
| `SARVAM_TTS_SPEAKER`                   | `shubh`                                                                               |

In Supabase Authentication → URL Configuration set Site URL to the public origin, and add the exact `https://your-project.vercel.app/auth/callback` to Redirect URLs. Retain the localhost callback for development. Avoid wildcard callbacks. Use a stable production alias instead of disposable preview URLs for login.

Configure Supabase custom SMTP (Authentication → Email/SMTP, wording varies) with an owner-controlled sender/provider before opening private accounts to the general public. The default service only permits project-team recipients and has a very low send quota. Do not request repeated emails while diagnosing delivery. Keep the default Supabase email templates unless custom SMTP needs a change. Redeploy after changing Vercel variables.

## Hosted smoke

In a clean signed-out browser: root loads or redirects to the public playground; sample import shows 20 rows; review source evidence; accept and complete one review; confirm 30 XP and no invented saving; reload; verify progress; reset via Settings. Check mobile width and that no Vercel login blocks the URL. In playground-only mode `/api/overview` must return 503, `/api/demo-sample` must return only the synthetic preview, and environment files must never be served.

For the full app additionally test sign-in from a non-project-team email after SMTP is enabled, private import, persistence in a fresh authenticated session, quest check-in, export, deletion in a disposable test account, English/Hindi live Sarvam and voice with consent. Never run destructive cleanup against the owner's review workspace. Verify an unauthenticated client cannot export it. Review cost controls before expanding traffic; current API limits are process-local, so a shared gateway limiter is needed for broad live AI usage.

## Rollback

Promote the last verified Vercel deployment in the dashboard. Keep schema migrations additive. Do not remove or rotate credentials as a substitute for rollback. A playground-only release can remain available while private email/provider setup is being completed.
