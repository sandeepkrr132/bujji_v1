# బుజ్జి (Bujji) — Telugu-First Voice Companion Prototype

> **"Technology should adapt to people, not force people to adapt to technology."**

**Bujji (బుజ్జి)** is a Round 2 hackathon prototype of a Telugu-first voice companion designed for elderly and less tech-savvy smartphone users. It focuses strictly on two high-impact daily tasks on a single, large-text, high-contrast screen:

1. **Calling saved contacts** using Telugu or English voice commands (with explicit confirmation before dialing via `tel:`).
2. **Reading messages aloud** from clearly labeled demonstration messages or text pasted/shared by the user.

Bujji runs completely locally in the browser using standard Web Speech APIs (`SpeechRecognition` and `SpeechSynthesis`), requires **no `.env` file**, **no API keys**, and **no external cloud or AI Studio runtime services**.

---

## Project Structure

```text
.
├── Dockerfile                  # Multi-stage production container (builds Vite app & serves on 0.0.0.0:3000)
├── docker-compose.yml          # One-command container build and port 3000 mapping
├── .dockerignore               # Excludes node_modules, dist, and local env files
├── .env.example                # Documents optional PORT/HOST variables (no secrets required)
├── server.mjs                  # Lightweight Express static server for production builds
├── index.html                  # HTML entry with Telugu metadata and Google Fonts (with system fallback)
├── package.json                # Scripts and dependencies
├── vite.config.ts              # Vite configuration (0.0.0.0:3000)
└── src/
    ├── App.tsx                 # Main single-screen application orchestrator
    ├── index.css               # Tailwind CSS v4 styles, high-contrast focus rings, reduced-motion support
    ├── types/
    │   └── bujji.ts            # TypeScript interfaces for contacts, messages, intents, and errors
    ├── data/
    │   └── demoData.ts         # Fictional demo contacts and sample messages (clearly labeled)
    ├── utils/
    │   ├── commandParser.ts    # Telugu, Tenglish, and English voice command parser
    │   ├── contactMatcher.ts   # Name, relationship, alias, duplicate, and tel: URI utilities
    │   ├── contactStorage.ts   # localStorage persistence, phone validation & Contact Picker wrapper
    │   ├── errorMessages.ts    # Friendly Telugu + English error catalog for all edge cases
    │   ├── phraseAudio.ts      # Pre-recorded /public/audio phrase key catalog & loader
    │   ├── speechRecognition.ts# Browser SpeechRecognition (te-IN / en-IN) wrapper
    │   ├── speechSynthesis.ts  # Browser SpeechSynthesis wrapper with Telugu voice fallback
    │   └── teluguPhonetics.ts  # Telugu-to-Devanagari / Latin fallback pronunciation
    └── components/
        ├── HeaderGreeting.tsx       # Telugu greeting and demo-mode header
        ├── VoiceConsole.tsx         # Large microphone button, transcript, spoken response, fallback input
        ├── CallingPanel.tsx         # Contact search, duplicate/multi-number handling, confirmation & tel: link
        ├── ContactEditorScreen.tsx  # Caregiver contact setup, validation & phone import
        ├── MessageReaderPanel.tsx   # Demo messages, user pasted/shared text, Read/Stop/Repeat controls
        ├── BigConfirmationOverlay.tsx # Full-screen fallback buttons when auto-mic is blocked
        └── ErrorBanner.tsx          # Accessible Telugu error and retry alert banner
```

---

## Requirements

### Option A — Docker Compose (Recommended for Evaluation)
- Docker Engine & Docker Compose v2

### Option B — Local Node.js Development
- Node.js 20+ (tested on Node 22)
- npm 10+

---

## How to Run Using Docker Compose

Start the entire application with one command (no `.env` file or API keys needed):

```bash
docker compose up --build
```

Then open your browser to:

```text
http://localhost:3000
```

To run in detached mode or stop the container:

```bash
docker compose up --build -d
docker compose down
```

---

## How to Run Locally (Without Docker)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run in development mode on `http://localhost:3000`:
   ```bash
   npm run dev
   ```
3. Or build and run the production server on `http://localhost:3000`:
   ```bash
   npm run build
   npm start
   ```

---

## How to Test Voice Interaction & Features

1. **Browser support**:
   - Best experienced in **Google Chrome** or **Microsoft Edge** (desktop or Android) where the Web Speech API (`SpeechRecognition` + `SpeechSynthesis`) is available.
   - Voice listening only starts after tapping the large **మాట్లాడండి (Tap to Speak)** microphone button.
   - If your browser does not support voice recognition (e.g., Firefox or restricted webviews), Bujji explicitly informs you in Telugu and provides **typed command fallback**, **quick example buttons**, and full **manual Call / Read Messages controls**.

2. **Voice commands to try** (spoken or typed into the fallback box):
   - `"బుజ్జి, అమ్మకి ఫోన్ చేయి"` or `"Call Amma"` → Asks confirmation (`అమ్మ, లక్ష్మి గారికి ఫోన్ చేయాలా?`) with **అవును** / **వద్దు** buttons before opening `tel:`.
   - `"Call Nanna"` → Demonstrates **multiple phone numbers** (Mobile vs Home) selection before confirmation.
   - `"Call Suresh"` → Demonstrates **duplicate contact** disambiguation (`Dr. Suresh` vs `Suresh Neighbor`).
   - `"Call Gopal"` → Demonstrates **missing phone number** error handling in Telugu.
   - `"Call Raju"` → Demonstrates **unknown contact** handling in Telugu.
   - `"బుజ్జి, మెసేజ్ ఉందా"` or `"Any messages"` → Speaks the total message count and sender names.
   - `"బుజ్జి, మెసేజ్ చదువు"` or `"Read my latest message"` → Opens the Message Inbox, reads the current message aloud, and asks `"తర్వాతది చదవనా?"` (`yes` reads next, `no` stops).
   - `"తర్వాతది"` / `"Next"`, `"ముందుది"` / `"Previous"`, `"మళ్ళీ"` / `"Repeat"`, `"అన్నీ చదువు"` / `"Read all"`, `"అమ్మ మెసేజ్ చదువు"` → Navigate, repeat, read all, or read from a specific sender.
   - `"ఆపు"` / `"Stop"` → Immediately stops listening or speaking.

3. **Testing user-provided / shared messages**:
   - Switch to the **మీ మెసేజ్ · Paste Text** tab in the Messages panel to paste or type any message and listen to it aloud.
   - You can also pass shared text via URL query parameters, e.g.:
     `http://localhost:3000/?sender=Doctor&text=రండి+మందులు+తీసుకోండి`

---

## Caregiver Contact Setup & Local Storage

- A small **కాంటాక్టులు మార్చండి · Edit contacts** link at the bottom of the main screen opens the **Caregiver Contact Setup** screen (`src/components/ContactEditorScreen.tsx`) with a **Back** button.
- Caregivers can **add, edit, and delete** contacts (name, relationship, Telugu name, comma-separated aliases, and one or more validated phone numbers), **reset to demo contacts**, or **delete all custom/imported contacts** (each with confirmation).
- All contact changes are stored **strictly locally in browser `localStorage`** (`bujji_caregiver_contacts_v1`) and are **never uploaded** to any server.
- Contacts are labeled **`Demo`**, **`Mine`**, or **`From your phone`** so demonstration entries stay clearly separated from caregiver-added or imported contacts.
- **Phone Contact Picker (`Import contact from phone`)**: Uses the browser's `navigator.contacts.select(['name', 'tel'], { multiple: true })` API and is shown only when supported. **It requires Android Chrome served over HTTPS** (it will not appear on desktop browsers, iOS Safari, or plain HTTP). Imported contacts open in the editor so a caregiver can add relationships and voice aliases.

---

## Demo Data vs. Real Device Features

### Features Using Demonstration Data (Fictional)
- **Contacts (`src/data/demoData.ts`)**: Preloaded sample entries (`Amma`, `Nanna`, `Wife`, `Brother`, `Dr. Suresh`, `Suresh Neighbor`, `Sita`, `Ramesh`, `Gopal`) are clearly labeled **`Demo`**. Caregivers can edit or add real family numbers locally via **Edit contacts**.
- **Sample Messages (`src/data/demoData.ts`)**: The five preloaded messages (including a long doctor-advice message and an empty-body edge case) are demonstration samples only. Bujji does **not** access your real SMS inbox.
- **User-Provided Messages**: Pasted or URL-shared messages stay strictly inside browser memory and are never uploaded to any external server.

---

## Pre-Recorded Telugu Audio (`/public/audio`) & Gemini TTS Guide

Bujji checks `/public/audio/<phrase_key>.mp3` (served at `/audio/<phrase_key>.mp3`) before speaking. If a pre-recorded `.mp3` exists for a phrase key, Bujji plays that audio file directly; otherwise, it falls back seamlessly to browser `speechSynthesis` (`te-IN` at `0.8` rate, preferring `Google`, `Natural`, or `Online` voices).

### Phrase Key List

Place generated `.mp3` files inside `public/audio/` using these exact filenames:

| Phrase Key | File Path | Telugu Text |
| :--- | :--- | :--- |
| `greeting_intro` | `public/audio/greeting_intro.mp3` | నమస్కారం! మీరు "అమ్మకి ఫోన్ చేయి" లేదా "మెసేజ్ చదువు" అని చెప్పవచ్చు. |
| `welcome_prompt` | `public/audio/welcome_prompt.mp3` | నమస్కారం, నేను బుజ్జిని. ఫోన్ చేయాలా, మెసేజ్ చదవాలా? బీప్ వచ్చిన తర్వాత మాట్లాడండి. |
| `anything_else` | `public/audio/anything_else.mp3` | ఇంకేమైనా కావాలా? |
| `tap_again_if_needed` | `public/audio/tap_again_if_needed.mp3` | అవసరమైతే మళ్ళీ నొక్కండి |
| `ask_who_to_call` | `public/audio/ask_who_to_call.mp3` | ఎవరికి ఫోన్ చేయాలి? |
| `ask_yes_or_no` | `public/audio/ask_yes_or_no.mp3` | అవునా, వద్దా? |
| `ask_first_or_second` | `public/audio/ask_first_or_second.mp3` | మొదటిది లేదా రెండోది? |
| `confirm_yes_calling` | `public/audio/confirm_yes_calling.mp3` | సరే, ఫోన్ చేస్తున్నాను |
| `confirm_no_cancelled` | `public/audio/confirm_no_cancelled.mp3` | సరే, ఫోన్ చేయలేదు |
| `unclear_cancelled` | `public/audio/unclear_cancelled.mp3` | స్పష్టంగా వినిపించలేదు. సరే, ఫోన్ చేయలేదు. |
| `tap_big_button` | `public/audio/tap_big_button.mp3` | స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి |
| `unknown_command` | `public/audio/unknown_command.mp3` | క్షమించండి, నాకు అర్థం కాలేదు. "అమ్మకి ఫోన్ చేయి" లేదా "మెసేజ్ చదువు" అని చెప్పండి. |
| `unknown_contact` | `public/audio/unknown_contact.mp3` | ఆ పేరుతో కాంటాక్ట్ దొరకలేదు. దయచేసి కింద ఉన్న జాబితా నుండి ఎంచుకోండి. |
| `missing_phone` | `public/audio/missing_phone.mp3` | ఈ కాంటాక్ట్‌కు ఫోన్ నంబర్ సేవ్ చేయబడలేదు. వేరే కాంటాక్ట్ ఎంచుకోండి. |
| `empty_transcript` | `public/audio/empty_transcript.mp3` | మీ మాట సరిగ్గా వినిపించలేదు. దయచేసి మైక్ నొక్కి మళ్ళీ చెప్పండి. |
| `no_messages` | `public/audio/no_messages.mp3` | చదవడానికి మెసేజ్‌లు ఏవీ లేవు. దయచేసి మీ మెసేజ్‌ను ఇక్కడ పేస్ట్ చేయండి. |
| `empty_message_content` | `public/audio/empty_message_content.mp3` | దయచేసి చదవడానికి ముందు మెసేజ్ టెక్స్ట్ రాయండి లేదా పేస్ట్ చేయండి. |
| `ask_read_next` | `public/audio/ask_read_next.mp3` | తర్వాతది చదవనా? |
| `no_more_messages` | `public/audio/no_more_messages.mp3` | ఇంక మెసేజ్లు లేవు |
| `first_message_reached` | `public/audio/first_message_reached.mp3` | ఇదే మొదటి మెసేజ్. ముందువి ఏవీ లేవు. |
| `stopped_reading` | `public/audio/stopped_reading.mp3` | సరే, చదవడం ఆపేశాను. |
| `no_phone_on_device` | `public/audio/no_phone_on_device.mp3` | ఈ పరికరంలో ఫోన్ లేదు, ఫోన్లో ప్రయత్నించండి |
| `confirm_call_contact-amma` | `public/audio/confirm_call_contact-amma.mp3` | అమ్మ, లక్ష్మి గారికి ఫోన్ చేయాలా? |
| `confirm_call_contact-nanna` | `public/audio/confirm_call_contact-nanna.mp3` | నాన్న, వెంకటేశ్వర రావు గారికి ఫోన్ చేయాలా? |
| `confirm_call_contact-wife` | `public/audio/confirm_call_contact-wife.mp3` | భార్య, పద్మ గారికి ఫోన్ చేయాలా? |
| `confirm_call_contact-brother` | `public/audio/confirm_call_contact-brother.mp3` | అన్న, రవి గారికి ఫోన్ చేయాలా? |
| `confirm_call_contact-suresh-doctor` | `public/audio/confirm_call_contact-suresh-doctor.mp3` | కుటుంబ డాక్టర్, డా. సురేష్ గారికి ఫోన్ చేయాలా? |
| `confirm_call_contact-suresh-neighbor` | `public/audio/confirm_call_contact-suresh-neighbor.mp3` | పక్కింటి వారు, సురేష్ (పక్కింటి) గారికి ఫోన్ చేయాలా? |
| `confirm_call_contact-sita` | `public/audio/confirm_call_contact-sita.mp3` | అక్క, సీత గారికి ఫోన్ చేయాలా? |
| `confirm_call_contact-ramesh` | `public/audio/confirm_call_contact-ramesh.mp3` | పాల వ్యాపారి, రమేష్ గారికి ఫోన్ చేయాలా? |

*(The full programmatic list is also exported as `PHRASE_CATALOG` in `src/utils/phraseAudio.ts`.)*

### How to Generate the MP3 Files Separately with Gemini TTS

1. Install `@google/genai` and `ffmpeg` (to convert Gemini's 24kHz PCM output into `.mp3`) in your local asset-generation environment, and set `GEMINI_API_KEY` in your terminal (never commit your key into the Bujji app).
2. Run a one-time script iterating over `PHRASE_CATALOG` using Gemini TTS (`gemini-2.5-flash-preview-tts` or `gemini-2.5-pro-preview-tts` with `responseModalities: ["AUDIO"]`):
   ```ts
   import { GoogleGenAI } from '@google/genai';
   import { execFileSync } from 'node:child_process';
   import fs from 'node:fs';
   import { PHRASE_CATALOG } from './src/utils/phraseAudio.ts';

   const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
   fs.mkdirSync('public/audio', { recursive: true });

   for (const entry of PHRASE_CATALOG) {
     const res = await ai.models.generateContent({
       model: 'gemini-2.5-flash-preview-tts',
       contents: [{ parts: [{ text: `Speak warmly and clearly in natural Telugu for an elderly listener: ${entry.teluguText}` }] }],
       config: {
         responseModalities: ['AUDIO'],
         speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
       },
     });

     const inlineAudio = res.candidates?.[0]?.content?.parts?.[0]?.inlineData;
     if (!inlineAudio?.data) continue;

     const pcmPath = `/tmp/${entry.key}.pcm`;
     fs.writeFileSync(pcmPath, Buffer.from(inlineAudio.data, 'base64'));
     execFileSync('ffmpeg', [
       '-y', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', pcmPath,
       entry.filePath,
     ]);
   }
   ```
3. Rebuild (`npm run build` or `docker compose up --build`). Bujji will automatically detect and play the generated `.mp3` files with zero code changes.

### Current Limitations
- Web browsers cannot silently place phone calls; after confirmation, Bujji opens the device's native phone dialer via a `tel:` link (on desktop without a dialer, Bujji notifies the user `"ఈ పరికరంలో ఫోన్ లేదు, ఫోన్లో ప్రయత్నించండి"`).
- Web browsers cannot read the full device phonebook by voice or read incoming SMS messages/notifications automatically due to browser security sandboxes.
- The Contact Picker API requires **Android Chrome over HTTPS**; caregivers on other browsers can add contacts manually in **Edit contacts**, saved locally in `localStorage`.
- Telugu `te-IN` Speech Recognition and Text-to-Speech quality depend on the browser and OS voice packs installed on the user's device (when unavailable, Bujji displays full Telugu text and uses a fallback voice).

### What Requires a Native Android Application in the Future
Full phonebook and SMS access by voice (without caregiver pre-setup or pasting text) requires a **native Android application** (Kotlin) using OS permissions that web browsers cannot access:
1. **Contacts Provider (`READ_CONTACTS`)**: Full phonebook search and calling by voice without manual caregiver entry or HTTPS Contact Picker prompts.
2. **Direct Calling (`CALL_PHONE` / TelecomManager)**: Initiate confirmed calls directly or via speakerphone without an extra dialer tap.
3. **Notification Listener / SMS Reader (`NotificationListenerService` / `READ_SMS`)**: Safely read incoming SMS and messaging notifications aloud by voice.
4. **Offline Wake-Word & On-Device Telugu ASR/TTS**: Always-ready `"బుజ్జి"` wake-word detection and reliable offline Telugu speech models even on low-bandwidth rural connections.
