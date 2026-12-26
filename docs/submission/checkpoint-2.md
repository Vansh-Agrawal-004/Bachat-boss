# Checkpoint 2 — December 26, 11:59 PM IST

This matches the Checkpoint 2 instructions supplied by the participant. It is a separate form from the public leaderboard update. The requirement is a working Sarvam integration and a 15-second recording; a public app deployment is not listed as a requirement.

## Full name

Vansh Agrawal — use the exact spelling associated with your registration.

## Email

Enter your original hackathon registration email privately in the form. Do not use a development-service email unless it is also your registered address.

## Project name

Bachat Boss

## Which track are you building for?

Save More Money

## What problem are you solving, and for whom?

Young working Indians can see their expenses but often struggle to turn that information into a small, achievable saving habit. Spending charts alone rarely explain what to try next, especially in a language they feel comfortable using.

## What are you building to solve it?

Bachat Boss is a playful saving companion that turns transaction CSVs into explainable spending discoveries and tiny quests. Users earn XP for useful actions and can ask an English/Hindi coach for their next step, while reported savings remain separate from game rewards.

## Which Sarvam product or model are you using?

Sarvam 105B (`sarvam-105b`) for the coach, demonstrated in the recording. We also integrated Saaras v4 for speech-to-text and Bulbul v3 for text-to-speech.

## What does it do in your project?

Sarvam 105B answers spending questions and suggests a manageable saving action in English or Hindi. Saaras converts a recorded question into a reviewable transcript, and Bulbul can read a coach response aloud.

## How have you connected it?

Our Next.js backend sends the user's question and a minimal spending summary to Sarvam's chat API, with the API key kept on the server. It validates the structured reply and displays it in the Money coach chat. Financial calculations and quest rewards run in application code; the model cannot change records or execute actions.

## Link to your 15-second recording of it working

https://raw.githubusercontent.com/Vansh-Agrawal-004/Bachat-boss/main/docs/demo/checkpoint-2-sarvam-demo-v2.mp4

A 15-second edited screen recording of real Sarvam 105B chat and Bulbul playback in the local Bachat Boss UI, followed by a quest review. It uses synthetic transactions, closer views and editorial step captions. The displayed provider output is genuine. No screenshots are substituted. This is distinct from `bachat-boss-playground.mp4`, which demonstrates built-in guidance.

## Extra links, only if requested

Repository: https://github.com/Vansh-Agrawal-004/Bachat-boss

There is no verified public app URL yet. No checkpoint form has been submitted by the developer.
