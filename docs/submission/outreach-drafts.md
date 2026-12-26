# Unsent drafts

These drafts are prepared for owner review. Nothing has been posted or submitted.

## Leaderboard update

Project: Bachat Boss

Track: Save More Money

Repository: https://github.com/Vansh-Agrawal-004/Bachat-boss

Live URL: use the verified release status URL.

Products: Sarvam 105B chat, Saaras speech-to-text, Bulbul text-to-speech.

Progress: Built transaction CSV review/import, evidence-backed subscription and takeaway quests, one-time XP, separate user-reported savings, English/Hindi coaching and optional voice. Supabase persistence and live Sarvam integrations passed local authenticated checks. A browser-only synthetic playground lets visitors try the game without sign-in; its coach is explicitly built-in guidance. Production email onboarding remains a separate launch step. Architecture, setup and verification evidence are in the public repository.

Registered email, name, Discord and team: enter privately in the form using the registered identity.

## Social post

Building Bachat Boss 🌱 for #SarvamYearEndHackathon

Import a CSV → understand one spending pattern → take a tiny quest → earn XP for a useful action.

A review can earn XP without claiming money was saved. English/Hindi coaching and voice use Sarvam 105B, Saaras and Bulbul in the configured private app.

Try the synthetic playground: [insert verified public link]
Code: https://github.com/Vansh-Agrawal-004/Bachat-boss

@SarvamAI @SarvamForDevs

## Product feedback draft

We integrated structured chat replies, synthesis and transcription in a TypeScript saving companion. Successful flows include English/Hindi chat and a synthetic TTS-to-STT round-trip. During integration, a small chat token limit with reasoning left insufficient room for the required reply schema; explicitly setting reasoning_effort to "none" and allowing a bounded 700-token reply resolved our case. Sending null did not behave like disabling reasoning in our tests. It would help to document null-versus-none behavior and show a minimal structured-output example with the recommended output budget. This is our observed integration experience, not a claim that every model/account has the same behavior.

Do not include API keys, user questions or financial summaries with feedback. Review against current provider behavior before sending.
