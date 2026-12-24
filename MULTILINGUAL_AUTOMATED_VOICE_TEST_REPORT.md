# BMS SENTINELAI-X — Multilingual Automated Voice Test Report

**Date:** 2026-12-24  
**App URL:** `http://localhost:4173`  
**Build Status:** **PASS** (`dist/assets/index-B9ebtAVE.js`, 0 errors)  
**Regression Text Suite:** **PASS** (`20/20` in `tests/multilingual/run-multilingual.mjs`)

## Audio-Injection Method Prepared
- Dedicated directory created: `tests/voice/` ([README.md](file:///d:/BMS_SOFTWARE/tests/voice/README.md)) using Chromium's `--use-file-for-fake-audio-capture` approach (same pattern as `playwright-microphone-demo` / `playwright-audio-mocking`).
- Existing Web Speech API implementation in `FrontPageVoiceAssistant.tsx` and `SentinelAiChatbotModal.tsx` was **not** replaced.

## Test Results

| Language | Audio Fixture | Actual Transcript | Expected Transcript | Detected Lang | Chatbot Response | TTS Result | Status |
|---|---|---|---|---|---|---|---|
| English | `fixtures/english.wav` (not present) | — | What is the price of a room? | — | — | — | **BLOCKED** |
| Tamil | `fixtures/tamil.wav` (not present) | — | ரூம் விலை என்ன? | — | — | — | **BLOCKED** |
| Hindi | `fixtures/hindi.wav` (not present) | — | कमरे का किराया कितना है? | — | — | — | **BLOCKED** |
| Tanglish | `fixtures/tanglish.wav` (not present) | — | room price enna? | — | — | — | **BLOCKED** |
| Hinglish | `fixtures/hinglish.wav` (not present) | — | room ka kiraya kitna hai | — | — | — | **BLOCKED** |

*Limitation:* No fake transcripts were generated, and no mocked `SpeechRecognition` results are counted as real transcription tests. Once genuine `.wav` fixtures are placed in `tests/voice/fixtures/`, Chromium can inject them into the real microphone stream via `--use-file-for-fake-audio-capture`.
