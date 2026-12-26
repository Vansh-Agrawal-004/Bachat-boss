# Checkpoint 2 recording verification

Recorded: 2026-12-26T16:55:28.361Z (UTC).

Artifact: [15-second live Sarvam clip](../demo/checkpoint-2-sarvam-live.mp4).

An isolated local production instance ran the existing server-backed app with a synthetic-only demo repository. It imported the shipped 20-row CSV through the UI, opened Money coach, confirmed consent and sent a spending question to the real Sarvam API. No signed-in owner data or browser credentials were used. The displayed response source and server return were both checked before accepting the recording.

- Response source: `sarvam`.
- Model: `sarvam-105b`.
- Prompt version: `coach.v3`.
- Persisted AI-run outcome: `success`.
- Provider/application coach duration: 410 ms (this single observed run).
- Viewport: 1440 × 1000; synthetic data only.
- Output: 15-second silent MP4, continuous UI capture trimmed to the relevant interval. The request and actual reply are shown. No response text or source label was inserted into the recording.

This clip demonstrates live chat integration, not hosted Supabase persistence or live speech. It satisfies the participant-supplied recording format; organizers determine checkpoint acceptance. The public app deployment is still pending Vercel owner authentication. Nothing has been submitted to the organizer by the developer.
