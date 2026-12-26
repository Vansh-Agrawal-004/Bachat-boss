# Authenticated end-to-end verification — 26 December 2026

## Environment and scope

Real signed-in browser session at http://127.0.0.1:3000, APP_MODE=supabase, actual migrated Supabase project and actual Sarvam endpoints. The initial workspace had zero transactions and zero XP. All records added in this test are synthetic. No real portfolios were uploaded, no credentials were logged/exported, no authentication emails were requested, and no existing records were deleted.

## CSV import

- Built-in synthetic CSV: previewed 20 rows, confirmed import through the production API and Supabase repository, verified all 20 after a browser reload.
- Retrying the same CSV: rejected as already imported; transaction count remained 20.
- A second custom CSV had four rows: one duplicate payment, one invalid calendar date, a ₹125.50 debit and a ₹25.50 refund. Duplicate started unchecked; invalid row was disabled. Only the two valid rows were selected and committed.
- After reload, 22 rows persisted. Spending increased by exactly ₹100, from ₹42,715 to ₹42,815.
- Embedded-browser file-chooser automation stalled before selection. Added a paste-CSV fallback using the same parser and mapping path; the custom live import used that fallback. Independently, standard Chromium file-input and paste-input tests both passed against the isolated synthetic backend. The embedded native file-picker itself is not claimed as verified.

## Database persistence

After all writes, the local Node/Next.js process was stopped and restarted. The same authenticated browser could reload the workspace without another sign-in. A fresh account-export response from the production API confirmed:

| Record                              | Observed                                |
| ----------------------------------- | --------------------------------------- |
| Workspace revision                  | 11                                      |
| Transactions                        | 22                                      |
| Committed imports                   | 2                                       |
| Retained committed preview rows     | 0                                       |
| Completed quests                    | 2                                       |
| Reward entries / unique reward keys | 2 / 2                                   |
| Total XP                            | 60                                      |
| Savings entries                     | 1, user_reported, monthly, 49,900 paise |
| Successful AI runs                  | 3: two coach.v2, one coach.v3           |
| Audit events                        | 11                                      |

Post-restart money view: income ₹1,30,000; spending after refunds ₹42,815; net cash flow ₹87,185. Own-account transfer excluded from income/spending. This confirms hosted database persistence beyond browser state and process memory.

## Quests

- Spotify discovery showed its two source transactions and recurring.v1 rule.
- Reviewed Spotify without a saving claim: one completed quest, 30 XP, zero saving entries.
- Accepted the Netflix discovery, recorded a synthetic cancellation report for ₹499/month, and completed it: total 60 XP with exactly two unique reward entries.
- Reload and server restart preserved the completed state. ₹499/month was displayed as user-reported expected reduction, never annualized or described as realized savings.
- Production retry/concurrency behavior is covered by domain/PostgreSQL tests; this browser test checks no duplication after reload, not a simultaneous hosted replay attack.

## Sarvam coach

- English and Hindi prompts sent through the authenticated application with explicit consent and synthetic summaries.
- Both replies displayed Sarvam 105B (not Built-in guidance); persisted ai_runs recorded success.
- Quality issue found: a Hindi reply echoed implementation wording about UI confirmation. Removed that prompt phrasing, made coaching more concrete, and versioned the revised prompt as coach.v3.
- A follow-up authenticated English prompt using coach.v3 produced a specific suggestion to cook one meal at home instead of delivery; its success record survived server restart.
- Three opt-in live adapter tests pass for English, Hindi and Bulbul → Saaras synthetic audio. Browser microphone permission/recording was not exercised, and no device microphone was enabled.

## Regression checks and remaining limits

37 ordinary tests pass; three live Sarvam adapter tests pass separately; six isolated Chromium journeys pass, including file input, paste input, duplicate-safe quest flow, sign-in cooldowns and mobile navigation. Type checking and lint pass. The final production build and formatting check also pass.

Hosted cross-user isolation still requires a second authenticated user; the real migration's row policies, ownership relationships and rollback behavior are covered by embedded PostgreSQL tests. This report does not claim that a two-user hosted test was executed. Test records were left in the workspace for review, not silently removed.
