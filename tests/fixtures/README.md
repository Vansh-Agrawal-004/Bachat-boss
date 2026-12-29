# Synthetic test fixtures

The CSVs contain invented transactions only.

`synthetic-voice.wav` is generated English speech from the project's Bulbul v3 demonstration: a short sentence about reviewing a subscription. It is mono, 48 kHz, 16-bit PCM. `scripts/verify-hosted-microphone.mjs` supplies it to Chromium's fake audio device to test the real MediaRecorder/upload/transcript UI without opening a hardware microphone. It contains no user recording, personal financial information or music.
