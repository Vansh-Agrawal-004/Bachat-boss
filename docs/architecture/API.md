# API reference

All endpoints are under `/api`. Workspace GET responses are private/no-store; the public synthetic sample preview may be cached. Mutations require a matching Origin/Host and configured APP_ORIGIN when present. Identity comes from the session, not the body. Error response: `{ "error": { "code": "CONFLICT", "message": "...", "requestId": "uuid" } }`. Amounts are integer paise.

| Method/path                     | Input / behavior                                                                                                                                            |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET config                      | Public mode, AI-connection presence and `judgeLoginEnabled`; never keys, judge email or password                                                            |
| GET demo-sample                 | Public read-only preview of the shipped synthetic sample                                                                                                    |
| GET overview                    | Dated summary, transactions, derived insights, quests, XP, separately labelled savings                                                                      |
| POST imports/preview            | `{csv, mapping:{date,description,amount,direction,category?,dateFormat}}`; returns preview with row errors/duplicate flags                                  |
| POST imports/:id/commit         | `{includedRows:number[]}`; selected valid CSV row numbers; retry-safe                                                                                       |
| POST quests                     | `{insightId}`; accepts an eligible discovery; returns existing quest on retry                                                                               |
| POST quests/:id/check-ins       | `{version,action,confirmed:true,amountPaise?,period?}`; action reviewed/cancelled/skipped; version prevents stale writes                                    |
| PATCH transactions/:id/category | `{category,revision}`; updates category and writes an audit event                                                                                           |
| POST coach/messages             | `{message,language:'en'                                                                                                                                     | 'hi',consent:true}`; returns `{reply,source,model}`; no financial mutation |
| POST voice/transcribe           | multipart file + consent=true, under 2 MB; returns transcript for review                                                                                    |
| POST voice/speak                | `{text,language,consent:true}`; returns base64 audio                                                                                                        |
| GET account/export              | Export current workspace as JSON                                                                                                                            |
| DELETE account/data             | Remove financial/game data, preserve sign-in identity                                                                                                       |
| POST auth/login                 | `{email}`; request a Supabase email sign-in link                                                                                                            |
| POST auth/judge                 | `{email,password}`; normal Supabase password session for the configured judge account only; same-origin, rate-limited, generic invalid-credentials response |
| POST auth/logout                | End the current browser’s Supabase session (`scope: local`)                                                                                                 |

Preview expiry is one hour. The synthetic demo and shared judge account reject arbitrary uploads. Judge mode remains a real Supabase session with ordinary ownership policies. Production limits: 1 MB / 1,000 rows per import and 10,000 transactions per workspace. Successful data mutations perform a revision compare-and-swap. On 409, refresh before another action. Database writes and AI calls are separated. Voice errors never block manual check-ins.
