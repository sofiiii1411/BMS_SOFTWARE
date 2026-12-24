# Voice Audio Testing (`tests/voice/`)

To run automated Chromium audio-injection tests against the **existing** Web Speech API implementation (without replacing it with Vosk or mocking `SpeechRecognition`):

1. Place real 16kHz mono PCM `.wav` speech recordings in `tests/voice/fixtures/`:
   - `english.wav` — *"What is the price of a room?"*
   - `tamil.wav` — *"ரூம் விலை என்ன?"*
   - `hindi.wav` — *"कमरे का किराया कितना है?"*
   - `tanglish.wav` — *"room price enna?"*
   - `hinglish.wav` — *"room ka kiraya kitna hai"*
2. Launch Chromium with:
   ```bash
   --use-fake-ui-for-media-stream
   --use-fake-device-for-media-stream
   --use-file-for-fake-audio-capture=tests/voice/fixtures/english.wav
   ```
3. Note: Chrome's built-in `SpeechRecognition` sends captured audio to Google's cloud speech service, so an active internet connection is required.
