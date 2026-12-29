# Requirement traceability

| Requirement                               | Implementation                        | Evidence                                       |
| ----------------------------------------- | ------------------------------------- | ---------------------------------------------- |
| Exact money, transfers, refunds           | money/domain/money.ts                 | financial-flow.test.ts                         |
| CSV mapping and invalid-row preview       | imports/application                   | financial-flow.test.ts; browser journey        |
| Duplicate review, idempotent commit       | import-service.ts                     | financial-flow.test.ts                         |
| Evidence-backed discoveries               | insights/domain/discover.ts           | source IDs, rule version; evidence dialog      |
| Quest completion, separate XP and savings | quests/application                    | financial-flow.test.ts; browser journey        |
| User isolation and atomicity              | PostgreSQL migration; demo repository | database.test.ts; financial-flow.test.ts       |
| Minimal AI context and fallback           | coach-service.ts; Sarvam adapter      | coach.test.ts                                  |
| Same-origin and bounded streaming         | platform/auth/origin.ts; read-body.ts | http-boundaries.test.ts                        |
| Responsive accessible interactions        | feature panels; native dialog         | mobile browser journey; screenshots            |
| Request lineage                           | audit_events; safe logs               | stored request IDs; tests exercise persistence |

Judge access is implemented by `platform/auth/judge-sign-in.ts`, the existing session context, and the isolated `JudgeLoginPanel`. Evidence: `judge-sign-in.test.ts`, `judge-workspace-http.test.ts`, `sign-in-http.test.ts`, and `e2e/judge-sign-in.spec.ts`. Real-account hosted checks are opt-in in `scripts/verify-hosted.mjs`; mocks do not establish hosted authentication or SMTP delivery.

Approved design is in HLD.md/LLD.md. Implementation refinements and unfinished extensions are recorded in ADR 0002 and README. Screenshots use synthetic data only. Database tests run PostgreSQL through PGlite with a minimal auth.uid() fixture; hosted Supabase Auth/email and live Sarvam remain environment-dependent smoke checks.
