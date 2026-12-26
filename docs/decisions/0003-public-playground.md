# ADR 0003: Browser-only public sample playground

Status: accepted for the hackathon release, 2026-12-26.

## Context

The signed-in product uses Supabase. Its current default mail service restricts recipients to project members. The older local demo repository holds state in one Node process and cannot provide reliable serverless sessions. Judges need a working sample without mail setup or access to the developer's private account.

## Decision

`/demo` is a synthetic sandbox. A transport adapter in `src/platform/playground/client.ts` stores sample progress in `sessionStorage`, separate from Supabase and the HTTP-only demo session. The adapter runs the shared financial summaries, discovery, import commit and quest application services. It fetches only a server-validated sample preview from the public, read-only `/api/demo-sample` endpoint. That endpoint accepts no custom input and reads no workspace. The sample preview's IDs and expiry are renewed per browser session.

Extracting `commit-import.ts` makes the commit rules browser-compatible without bundling the Node CSV hashing dependency. Server imports continue through the original service export. The real CSV parser and Supabase ownership boundary are unchanged.

The playground permits only the shipped sample. Its coach is explicitly built-in English/Hindi guidance, with no Sarvam calls or microphone access. Progress is intentionally editable, temporary and unsuitable for financial records. It survives reloads, remains per-tab, and can be cleared in Settings. Signed-in workspace export/deletion are separate operations.

`PUBLIC_PLAYGROUND_ONLY=1` redirects `/` to `/demo` and disables private APIs before authentication. It is for a credential-free public release. Full deployments use `APP_MODE=supabase`, omit this flag, and configure verified hosting secrets, SMTP and callbacks. `APP_MODE=demo` remains local/single-process only.

## Consequences

A public playground is available before production email setup. It does not demonstrate live Sarvam or cloud persistence; those claims require the signed-in verification report and a live recording. No sample messages or financial state are uploaded. No serverless storage adapter or anonymous AI spending endpoint is introduced. Browser storage failures surface as errors; closing the tab resets its sample. This is an additional presentation adapter, not a second game implementation.

## Verification

Playwright exercises sample review and commit, quest completion, persistence after reload, isolation in a new tab, built-in guidance and reset. It asserts that the playground makes no API request except `/api/demo-sample`.
