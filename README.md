# Pashto  Urdu Live Translator

A small browser app for live Pashto speech recognition and Urdu captions.

## What it does

- Uses the browser microphone and Speech Recognition API with the `ps-AF` Pashto locale.
- Shows interim speech as the person is speaking.
- Sends each finalized phrase to the server and displays the Urdu translation.
- Uses OpenAI when `OPENAI_API_KEY` is configured; otherwise it falls back to LibreTranslate.
- Keeps API keys on the server, not in browser JavaScript.

## Run locally

```bash
npm install
copy .env.example .env
notepad .env
npm run dev
```

Open `http://localhost:3000` in the latest Chrome or Edge and allow microphone access.

For best-quality Urdu, set `OPENAI_API_KEY` in `.env`. The public LibreTranslate endpoint is only a fallback and can be rate-limited.

## Important limitation

Browser speech recognition support for Pashto varies by browser and operating system. If `ps-AF` is not available in a particular browser, the next production step is a server-side speech-to-text provider such as Whisper, Google Cloud Speech-to-Text, or Azure Speech.

