# Checkpoint 2 recording verification

Current artifact: [15-second revised demo](../demo/checkpoint-2-sarvam-demo-v2.mp4). The original `checkpoint-2-sarvam-live.mp4` is retained as an earlier cut; use the revised link for submission.

Recorded: 2026-12-26T17:04:31.937Z (UTC).

An isolated local production instance ran Bachat Boss's existing UI and server routes with a synthetic-only demo repository. It imported the shipped 20-row CSV, inspected recurring-charge evidence, obtained a real coach reply, requested its real Bulbul read-aloud through the Listen button, and completed a review quest. No signed-in owner data or browser credentials were used.

## Verified integrations and outcome

- Chat source: `sarvam`; model `sarvam-105b`; persisted outcome `success`.
- Coach application duration for this observed call: 261 ms.
- Voice: actual `/api/voice/speak` response returned HTTP 200, using configured `bulbul:v3`. Its returned WAV was saved and used as the video's audio, starting at 6.5 seconds. No invented narration or music was added.
- Final synthetic state: 20 transactions, one completed review, 30 XP and zero savings entries.
- Both video and audio streams are exactly 15 seconds; output 1280 × 800, H.264/AAC MP4.

## Editorial timeline

| Interval  | Actual app scene                                  |
| --------- | ------------------------------------------------- |
| 0–2 s     | Spending dashboard                                |
| 2–3.5 s   | Source transactions for recurring-charge evidence |
| 3.5–6.5 s | Ask Boss and receive the real response            |
| 6.5–10 s  | Live Sarvam response with actual Bulbul speech    |
| 10–12.5 s | Confirm a review-only quest check-in              |
| 12.5–15 s | Earned 30 XP                                      |

This is an edited screen recording: setup and waiting time were cut; scene crops and chapter captions were added for readability. No response text, model-source label or XP outcome was inserted or altered. Sample data is labelled. The final clip was checked through representative frames, duration/codec inspection, and source HTTP/model/state assertions.

The clip demonstrates live chat and speech with a local synthetic workspace, not public hosting or cloud persistence. Organizers determine checkpoint acceptance. Vercel owner authentication is still pending; no organizer form has been submitted by the developer.
