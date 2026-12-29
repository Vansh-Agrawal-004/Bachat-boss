# Final submission — Bachat Boss

Copy the answers below into the organizer's **final submission form**. Use the private local handoff for team emails and judge credentials. The public leaderboard update form is a separate form. No final form has been submitted by the developer.

## Project name

Bachat Boss

## Tagline / one-line description

Turn everyday spending into small saving quests, with an English/Hindi Sarvam coach.

## Track

Save More Money

## Problem statement

Young working Indians can see their expenses but often struggle to turn them into a manageable saving habit. Expense charts rarely explain one useful next action, and financial guidance is less approachable when it is not in a language the user is comfortable with.

## What we built

Bachat Boss turns an INR transaction CSV into explainable spending discoveries and tiny saving quests. Users inspect the source transactions, review a subscription or try a takeaway timeout, then check in and earn XP. An English/Hindi coach, dictation and read-aloud make the next step easier to understand and act on.

## Short project description

Bachat Boss is a playful saving companion built around small, achievable actions. Import a CSV, review mapped columns and duplicate candidates, and confirm which rows enter the workspace. Versioned rules identify recurring subscription payments and food-spending opportunities. Each discovery links to its source transactions, so the user can decide whether an action makes sense.

A quest board, plant companion, levels and one-time XP make useful actions visible. Reviewing a subscription earns XP even if the user keeps it. Savings are recorded only after a separate confirmation and remain labelled as user-reported; expected monthly reductions and one-off savings are kept separate.

Sarvam 105B powers English/Hindi coaching, Saaras v4 turns recorded questions into reviewable transcripts, and Bulbul v3 reads replies aloud. The model cannot change records or execute financial actions. Supabase provides authentication, ownership policies and durable workspace storage. A separate judge login provides a synthetic sample with live Sarvam, while a public no-sign-in playground uses clearly labelled built-in guidance.

## Sarvam products used

| Product     | Model / configuration        | Implemented use                                                                      |
| ----------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| Sarvam 105B | `sarvam-105b`                | English/Hindi spending-habit coaching from the user's question and a minimal summary |
| Saaras      | `saaras:v4`                  | Browser-recorded speech to a transcript the user reviews before sending              |
| Bulbul      | `bulbul:v3`, speaker `shubh` | Read coach responses aloud                                                           |

Select **Sarvam 105B**, **Saaras**, and **Bulbul** if the form uses product checkboxes. Bulbul v3 is the tested version; do not describe it as Sarvam's latest TTS model. This project is in Save More Money, not Beta Testers.

## How Sarvam is integrated

The Next.js backend calls Sarvam with a server-side key after explicit consent. Chat receives a question plus a minimal financial summary and returns a schema-validated reply to the Money coach. Voice recording is sent for transcription; the transcript remains editable until the user chooses to send it. Read-aloud calls speech synthesis for the selected response. Provider failures are labelled as built-in guidance rather than being presented as live model output.

## What makes it different

The app connects evidence to one small action, rather than stopping at a chart. Its game rewards a useful review without inventing money saved or pressuring the user to cancel a useful service. Deterministic calculations and versioned quest rules control financial records and XP; the model makes the experience conversational.

## Live app

https://bachat-boss-theta.vercel.app/

## Public GitHub repository

https://github.com/Vansh-Agrawal-004/Bachat-boss

## Final demo video

https://drive.google.com/file/d/1Jb5_WNH5nFh_aSzQXUsmdwN7EbswPJUj/view

The existing walkthrough is 3 minutes 29 seconds. Signed-out playback and English/Hindi coach segments were checked. The supplied guidelines say about two minutes with no hard limit. This is the full walkthrough, not the 15-second checkpoint clip. It demonstrates an earlier synthetic workspace; the current public deployment is independently verified below.

## Test account / judge access

Use the dedicated judge email and password from the **private local handoff**, and paste them only in the organizer's private test-account fields.

1. Open the live app and expand **Judge sign-in**.
2. Enter the supplied judge email and password; choose **Sign in as judge**.
3. The shared workspace starts with 20 synthetic transactions and fresh quests. No inbox access or personal CSV is needed.
4. Inspect a discovery's evidence, accept a quest, and check in. A review earns 30 XP without claiming savings.
5. Open Money coach, confirm consent, and try English/Hindi chat, Listen, or Record → Stop → review transcript → Send.

Public evaluation instructions: [judge guide](judge-guide.md).

## Validation

43 hosted checks passed for judge authentication, synthetic imports, custom-upload denial, check-in retries, XP uniqueness, export, persistence across fresh sessions, English/Hindi live coaching, speech synthesis/transcription, mobile layout and logout. A separate browser microphone journey passed after a MIME metadata compatibility fix. Local validation passed 52 unit/integration tests and 9 browser journeys. The owner confirmed ordinary email-link sign-in works after correcting Supabase URLs.

Verification: https://github.com/Vansh-Agrawal-004/Bachat-boss/blob/main/docs/verification/2026-12-29-hosted-e2e.md

## Technology and architecture

Next.js, React, TypeScript, Supabase Auth/PostgreSQL, Sarvam APIs and OpenTelemetry. Financial values use integer paise. Framework-independent modules contain money, import, discovery and quest rules. Ownership policies and revision-checked atomic saves protect account data. Audit events, request IDs and model/prompt versions provide traceability. Architecture and setup instructions are in the README and `docs/architecture`.

## Scope and limitations

One account and INR CSVs, up to 1,000 rows per import and 10,000 transactions per workspace. No bank sync, portfolio aggregation, automatic cancellation, investment execution or scheduled reminders. Savings are user reports, not verified bank outcomes or measured user-study results. The browser playground has local sample progress and built-in guidance; live Sarvam is in signed-in accounts. Broad public scaling needs shared rate limiting and a fuller correction/reversal workflow.

## Team

Enter both human members' registered names and emails from the private handoff. The owner will complete their own fields. Team contact details and credentials are intentionally absent from this public document.
