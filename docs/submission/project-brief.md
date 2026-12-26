# Copy-ready project answers

## Project name and tagline

Bachat Boss — Small wins. Real progress.

## One sentence

A playful saving companion that turns transaction CSVs into explainable money discoveries, tiny quests and an English/Hindi Sarvam coach.

## Problem statement

People can see their expenses yet still struggle to change a habit. Charts seldom explain one manageable next action, and a recurring payment may be useful rather than wasteful. Bachat Boss connects spending evidence to a small, optional action, then keeps motivation separate from claims about money saved.

## Main track

Save More Money. The primary workflow is reducing avoidable spending through small, informed actions. The project has a direct fit with this track; Open Initiative is unnecessary.

## Solution (short)

Import an INR transaction CSV, review mapped columns and duplicate candidates, and confirm the rows. Boss finds recurring subscription charges and food-spending opportunities using versioned rules. Inspect the source transactions, accept a quest, and check in after taking an action. A review earns 30 XP even if you keep a useful subscription. Only a separately confirmed amount becomes a user-reported saving. Ask the Sarvam coach in English or Hindi, dictate a message, or listen to a response.

## What makes it playful

A plant companion, levels, a quest board, small achievable challenges and one-time XP make progress visible. The game rewards a useful review instead of pressuring the user to cancel everything. Repeated completion requests cannot farm XP. A monthly expected reduction and a one-off saving remain separate; XP is never converted into rupees.

## How it can help

Evidence makes a recurring charge easy to review. A tiny takeaway challenge lowers the effort needed to try one change. The coach helps turn a vague intention into one concrete next step. Users report the result after acting. This is a plausible behavior loop, not a measured claim of increased savings; no user study has been run.

## Sarvam products

| Product/model                | Implemented role                                                          | Boundary                                                                   |
| ---------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `sarvam-105b`                | English/Hindi coaching from a minimal financial summary and user question | Schema-validated reply; explicit consent; never executes financial actions |
| `saaras:v4`                  | Recorded speech to a reviewable transcript                                | Up to 20 seconds / 2 MB; user reviews before sending                       |
| `bulbul:v3`, speaker `shubh` | Read a coach response aloud                                               | Server-side key; consent required                                          |

Configured versions are overridable. Provider failures produce labelled built-in guidance. The public browser playground uses built-in guidance only; live Sarvam runs in the configured signed-in app. The repository includes opt-in live provider tests and an authenticated verification report.

## Technical implementation

Next.js/React/TypeScript modular monolith; Supabase email auth and PostgreSQL with ownership policies; atomic revision-checked workspace persistence; framework-independent money, import, discovery and quest modules; server-only Sarvam adapter. Integer paise avoid floating-point money errors. Request IDs, audit events, model/prompt versions and optional OpenTelemetry support debugging without logging raw financial data. The bounded aggregate currently supports 10,000 transactions per workspace.

## Validation evidence

The authenticated local verification imported 22 synthetic rows into Supabase, retained them after restarting the app process, completed two quests with exactly 60 XP, recorded a separately labelled user-reported monthly reduction, and received live English/Hindi coach responses. Speech synthesis/transcription passed a separate synthetic adapter round-trip. The microphone journey was not recorded in the embedded browser. Automated tests exercise money rules, retries, RLS/atomicity, UI imports and the public playground. See the verification reports for dates and limits.

## Limits and next steps

Single account, INR CSVs; no bank sync, portfolio aggregation, automatic cancellation, investment advice or scheduled reminders. Public playground progress is synthetic and browser-local. Full public onboarding requires SMTP and hosted callback configuration. Shared rate limiting and correction/reversal UX are next steps before broad personal-finance rollout. Savings entries are self-reports, not independently verified bank outcomes.

## Links

Repository: https://github.com/Vansh-Agrawal-004/Bachat-boss

Live URL: use the verified URL in `docs/verification/public-release.md`.

Demo video: attach the uploaded recording link after publishing it. Do not submit a local filesystem path as a video URL.
