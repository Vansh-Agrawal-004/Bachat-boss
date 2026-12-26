# Bachat Boss — Low-level design

Status: approved baseline, 26 December 2026. See HLD.md for boundaries.

## Source layout

`src/app` contains pages and thin route handlers. `src/modules/{imports,money,insights,quests,coach}` contains domain/application code. `src/platform` contains identity, database, errors, telemetry, configuration. `src/integrations/sarvam` owns provider contracts. `supabase/migrations` is the schema source of truth. `docs/decisions` records consequential choices; `docs/runbooks` describes operation/recovery.

## Persistence

All owned rows carry `user_id`. Composite ownership foreign keys prevent referencing another user's entities. Amounts are integer paise, validated as safe integers at application boundaries and stored as bigint. MVP currency is INR. Dates representing statement activity are calendar dates; event timestamps are UTC.

Entities: profiles; accounts; imports; import_rows; transactions; category_overrides; insights; goals; quests; quest_check_ins; savings_entries; reward_entries; ai_runs; audit_events. Index owner/date and owner/status queries. Unique keys enforce idempotency and one-time awards. Corrections use explicit histories/reversals.

## Imports

Limit: 1 MB and 1,000 rows. Upload → mapping → normalization → preview → confirm → commit. Require an explicit format for ambiguous dates. Validate debit/credit direction, precision, dates and required columns. Store temporary normalized rows with an expiry, not permanent raw files. Same-file fingerprints prevent repeated ingestion; row matches are review candidates, never silently discarded. Commit inserts selected transactions and completes the import atomically. Retried commits return the original outcome. Failed commits leave no partial financial records. Duplicate review can preserve identical legitimate payments.

## Financial semantics

Transfers are excluded from income/spending; refunds reduce spending rather than inflate income. Investment gains are not saving outcomes. Unknown categories remain reviewable. Summaries always include account/date coverage. Evidence references source transactions and algorithm versions. Recurring charges are candidates, never assumed unwanted subscriptions.

## Quests and savings

Templates: `subscription-review.v1`, `spending-pause.v1`, `goal-step.v1`. Lifecycle available → active → completed/abandoned/expired. Version checks reject stale concurrent updates. Completion/check-in, one-time XP, saving entry and audit record commit together. Award uniqueness prevents double clicks/retries awarding twice.

Savings basis: estimated, user_reported, observed_reduction. These are never combined into an unlabeled total. Monthly recurring reductions are distinct from one-off savings. A ₹199 cancellation is a user-reported expected ₹199/month reduction, not ₹2,388 already saved. XP can be earned by review without claiming savings. Corrections append reversals, preserving lineage.

## API

`POST /api/imports/preview`, `POST /api/imports/:id/commit`, `GET /api/overview`, `GET /api/insights`, `PATCH /api/transactions/:id/category`, `POST /api/quests`, `POST /api/quests/:id/check-ins`, `POST /api/coach/messages`, `POST /api/voice/transcribe`. All responses use validated contracts; errors carry stable codes and request IDs. User identity comes from the server, never request bodies. Mutations use origin checks. Use per-entity versions and import idempotency.

## Sarvam

105B explains structured facts and phrases eligible quests. Saaras transcribes short voice input; Bulbul speaks replies. Mayura/Document AI are optional extensions. Only send minimal consented summaries, excluding transaction descriptions and account identifiers. Version prompts; record model, latency/outcome and input version/reference, not raw sensitive prompts. Validate output; use deterministic fallback on missing key/timeouts/invalid content. Voice suggestions require confirmation before mutation.

## Transactions and deployment

Use narrowly scoped SQL RPCs for multi-row atomic operations, executed with authenticated user identity and RLS. No network/model calls inside database transactions. Demo adapter must implement the same atomic/retry semantics within a single process and advertise ephemeral storage. Production adapters must fail closed if configuration is incomplete. Bounded calls, no fire-and-forget work. SQL migrations and environment examples are committed; credentials are not.

## Verification

Test arithmetic, transfers/refunds, date formats, duplicate review and commit retries; test stale quest writes and duplicate rewards; test two-user row and relationship isolation; test malformed AI responses and outages; test a full synthetic import-to-completion journey. Database checks require a configured test instance and must never be claimed as executed without evidence.
