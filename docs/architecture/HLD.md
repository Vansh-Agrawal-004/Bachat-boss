# Bachat Boss — High-level design

Status: approved baseline, 26 December 2026.

## Product

Track: Save More Money. Import transactions → understand spending → choose a saving quest → check in → see progress with supporting evidence. Saving outcomes and game rewards are separate concepts. Start with INR, English/Hindi, bounded CSV imports and optional voice. Portfolio holdings and liabilities will be a separate module later.

## System

A modular monolith: Next.js and TypeScript for UI/API, Supabase Auth and PostgreSQL for production persistence, Sarvam for language and speech, OpenTelemetry and structured logs for telemetry. One deployable application, versioned SQL migrations, thin request handlers. A clearly labelled, isolated synthetic demo must run without external credentials. Demo data is ephemeral and must not be represented as durable storage.

```mermaid
flowchart TD
  Browser --> API[Next.js API / authenticated context]
  API --> Imports
  API --> Money[Money and insights]
  API --> Quests
  API --> Coach
  Imports --> DB[(PostgreSQL + RLS)]
  Money --> DB
  Quests --> DB
  Coach --> Adapter[Sarvam adapter]
  Adapter --> Sarvam
  API -.-> Telemetry[Structured logs / OpenTelemetry]
```

## Modules and rules

- Imports: mapping, normalization, validation, duplicate review, preview and atomic commit.
- Money: integer-paise calculations, coverage, categories, transfers/refunds, summaries.
- Insights: deterministic evidence-backed discoveries; versioned rules.
- Quests: versioned templates, explicit transitions, check-ins and separate XP/savings ledgers.
- Coach: minimal structured context, validated responses, deterministic fallback; never owns financial calculations.
- Platform: authentication, repositories, configuration, errors and telemetry.

Each feature separates domain, application, infrastructure and UI responsibilities. Domain code does not depend on Next.js or external SDKs. Cross-module access uses explicit application contracts. Interfaces belong at external/persistence boundaries.

## Delivery and operations

1. Foundation: tooling, schema, identity, telemetry, CI.
2. Import and accurate dated overview.
3. Insight → quest → check-in → one-time reward.
4. Sarvam explanation and voice.
5. Isolation, deployment/runbooks, README and synthetic demo.

Synchronous requests are bounded. No work is assumed to continue after a response. Durable jobs are a later extension for larger imports/reminders. AI failures cannot undo imported data or block deterministic financial views.

## Security and observability

User-scoped repositories plus PostgreSQL row policies; production requests use user JWTs, not service-role credentials. Enforce ownership across relationships. No sensitive values in operational logs. Rate/size limits for uploads and model requests. Explicit consent before summaries reach AI. Mutations require same origin. Export and deletion belong to the account lifecycle.

Trace lineage: import row → transaction → insight → quest → check-in → savings/reward entry. Track request/trace IDs, rule/template/prompt versions and model outcomes. Monitor latency, import failures, provider failures/fallbacks, usage and reward conflicts. Store audit history separately from debug telemetry, subject to deletion/retention.

## Acceptance

Exact arithmetic; retry-safe imports; one XP award per action; cross-user access rejected; honest saving labels; usable provider fallback; a synthetic end-to-end journey. Testing: domain unit tests, database isolation/atomicity integration tests and Playwright journeys. CI: lint, typecheck, tests and production build. Document any checks requiring a provisioned database.
