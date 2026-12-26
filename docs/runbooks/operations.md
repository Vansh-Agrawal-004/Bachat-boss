# Operations and deployment

See the [Vercel release runbook](vercel-release.md) for the public playground and full-app deployment paths, and [release status](../verification/public-release.md) for actual verification.

## Environments

Local/synthetic: `APP_MODE=demo`, one Node process. Real accounts/deployment: `APP_MODE=supabase`, configured Auth, applied SQL migration and publishable credentials. Never configure a service-role key in the web application. Use Node 24+; install with `npm ci`; run `npm run build` then `npm start`. A managed Next.js host can use the same commands. Serverless/multiple-instance demo storage is unsupported. App-level rate limits are per process; add a shared gateway limit before public scaling. Requests contain financial data: preserve HTTPS and do not enable request-body logging at the host.

## Release

Run CI checks, apply backward-compatible migrations before dependent app code, configure exact `APP_ORIGIN`, Supabase callback URLs and secrets in the hosting dashboard. Verify login, a synthetic/private import, quest completion, export and deletion. Verify Sarvam with an account key only after explicit UI consent. Do not equate a successful build with a verified hosted deployment. No deployment has been provisioned by this repository alone.

## Telemetry

JSON request logs include event, code, duration, request ID and active trace ID; no financial amounts/descriptions. Enable OTEL_EXPORTER_OTLP_ENDPOINT for a collector. Provider runs persist model/prompt version, input workspace revision, duration and fallback outcome. Audit records link mutations to request IDs and affected records. Never add raw prompts/audio/CSV content to logs. Review provider usage/cost in the Sarvam dashboard; application-level token/cost accounting is follow-up work.

## Import failure

Find the request ID in logs; inspect error code, not upload contents. Validation errors are shown per row before commit. A commit retry returns its prior result; a conflict requires refresh. Failed SQL saves roll back the full replacement. Do not manually insert missing transactions unless reconciling the source import. Temporary uncommitted rows expire logically after an hour and are removed on the next import preview; a scheduled cleanup is required for physical deletion of abandoned previews in inactive hosted accounts.

## Provider outage

Coach falls back to built-in guidance and records the reason. Voice returns a safe error; use text. Check credentials, account model availability and provider dashboard without printing credentials. No financial transaction depends on provider availability.

## Incorrect reward or saving report

Award uniqueness prevents duplicate completion XP. Current release does not expose reversals; export the workspace and reproduce in a synthetic fixture before any administrative repair. Preserve the audit trail and use an explicit migration for repairs. Do not silently modify reported outcomes. A public launch needs the reversal workflow completed.

## Database and recovery

Migration source: supabase/migrations. Arrange managed database backups and validate recovery according to the hosting plan. Before a destructive migration export/back up data. Roll back app code only when compatible with the schema; prefer additive follow-up migrations to editing applied SQL. Account workspace deletion cascades user-owned rows; authentication-identity deletion currently requires a separate administrative process.
