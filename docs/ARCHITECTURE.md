# Application architecture

## 1. System overview

English Word Trainer is a browser-based React learning application with a local FastAPI service. The frontend is served by Vite during development. Vite forwards requests under `/api` to the Python service at `http://127.0.0.1:8001`.

The current implementation is local-first:
- Learning content and user progress are stored in the browser's `localStorage`.
- Word images downloaded from Pixabay are stored on the local filesystem under `public/images/words`.
- Speech recognition runs locally through faster-whisper.
- Icelandic speech synthesis uses the local Piper voice model `is_IS-salka-medium` when that model file is installed.
- YouTube subtitle retrieval and Pixabay image search require outbound internet access.

There is no application database, user authentication or multi-device synchronization in the inspected branch.

## 2. C4 — Level 1: System context

```mermaid
flowchart LR
    Learner["Learner"]
    Admin["Local content editor"]
    App["English Word Trainer"]
    Pixabay["Pixabay API"]
    YouTube["YouTube subtitle service"]
    HF["Hugging Face model download"]

    Learner -->|"Studies words, sentences, grammar and videos"| App
    Admin -->|"Edits local learning content"| App
    App -->|"Searches and downloads images"| Pixabay
    App -->|"Requests English subtitles via yt-dlp"| YouTube
    App -->|"Downloads Whisper model on first use, if absent"| HF
```

The local Piper voice is a file dependency rather than a hosted external service.

## 3. C4 — Level 2: Containers

```mermaid
flowchart TB
    Browser["Web browser<br/>React 19 UI"]
    Vite["Vite dev server<br/>localhost:5173"]
    API["FastAPI application<br/>127.0.0.1:8001"]
    BrowserStore[("Browser localStorage")]
    Files[("Local project files<br/>images, manifest, caches, voice model")]
    Whisper["faster-whisper<br/>CPU INT8"]
    Piper["Piper TTS<br/>Salka Icelandic voice"]
    FFmpeg["FFmpeg"]
    Pixabay["Pixabay API"]
    YTDLP["yt-dlp / YouTube"]

    Browser -->|"HTTP page/assets"| Vite
    Browser <-->|"HTTP /api/* via Vite proxy"| API
    Browser <-->|"Read/write learning state"| BrowserStore
    API -->|"Decode recorded audio"| FFmpeg
    API -->|"Transcribe audio"| Whisper
    API -->|"Synthesize Icelandic speech"| Piper
    API -->|"Search and download image"| Pixabay
    API -->|"Download subtitles"| YTDLP
    API <-->|"Read/write"| Files
```

### Container responsibilities

| Container | Technology | Responsibility |
|---|---|---|
| Frontend | React 19, Vite 6 | Learning UI, course selection, cards, tests, video and admin screens |
| Local API | FastAPI, Uvicorn | Speech, TTS, subtitle and image endpoints |
| Browser persistence | localStorage | Per-language learning state, card edits and other client-side preferences |
| Local file storage | Filesystem | Downloaded images, image manifest, query cache and optional Piper voice model |
| Speech recognition | faster-whisper | Converts recorded speech to text and checks a target word |
| Audio decoder | FFmpeg | Converts browser-recorded audio into mono 16 kHz float audio |
| Speech synthesis | Piper TTS | Generates Icelandic WAV audio using Salka voice |

## 4. C4 — Level 3: Main components

```mermaid
flowchart TB
    subgraph Frontend["React frontend (src/)"]
      App["App.jsx<br/>Application shell and shared state"]
      Pages["Page components<br/>Study, Audition, Grammar,<br/>Tests, Video, Admin"]
      UI["Reusable UI components<br/>LanguageSettings, LetterGap,<br/>WordGap, CorrectFeedback"]
      Data["Course and grammar data<br/>src/data, src/sentences.js"]
      I18n["Interface translations<br/>src/i18n"]
      App --> Pages
      Pages --> UI
      Pages --> Data
      App --> I18n
    end

    subgraph Backend["FastAPI backend (backend/main.py)"]
      Routes["HTTP route handlers"]
      STT["Transcription pipeline"]
      TTS["Icelandic TTS handler"]
      Subs["YouTube subtitle handler"]
      Images["Pixabay image handler"]
      Routes --> STT
      Routes --> TTS
      Routes --> Subs
      Routes --> Images
    end

    Pages -->|"fetch /api/transcribe"| Routes
    Pages -->|"fetch /api/tts/is"| Routes
    Pages -->|"fetch /api/youtube-subtitles"| Routes
    Pages -->|"fetch /api/word-image"| Routes
```

The frontend is organized around the application shell, page-level components, reusable UI components, language/content data and interface translations. The backend currently keeps its API routes and service logic in `backend/main.py`.

## 5. Important implementation boundaries

- The browser owns learning progress and most user-created learning data.
- The Python API does not currently expose CRUD endpoints for user accounts or learning progress.
- The backend is a local helper service, not a deployed multi-user API in this branch.
- The Vite proxy is configured for development. A production reverse-proxy/deployment topology is not specified here.
- The admin page is not password-protected according to the project README.
- The API has no authentication layer in the inspected code.

## 6. Current vs. future architecture

| Capability | Current state |
|---|---|
| React + Vite frontend | Implemented |
| FastAPI local backend | Implemented |
| Browser localStorage | Implemented |
| Local Whisper transcription | Implemented |
| Piper Salka Icelandic TTS | Implemented in code; requires voice model file |
| Pixabay image retrieval and local cache | Implemented |
| YouTube subtitle retrieval | Implemented |
| Supabase Auth / PostgreSQL | Future proposal |
| RabbitMQ / background workers | Future proposal |
| Docker-based deployment | Future proposal |
| CI pipeline | Not identified in inspected branch |

Do not use the future items as assumptions when testing the current application.
