# System Architecture

> **Scope:** Current implementation on `feature/audition-mode`. This document describes what exists in the code today. Proposed services are explicitly marked as future work.
>
> **Open the editable diagrams:** [System Architecture — Draw.io](./diagrams/system-architecture.drawio). This file contains separate pages for runtime architecture and C4 system context. Open it in [diagrams.net](https://app.diagrams.net/).

## 1. System at a glance

English Word Trainer is a local-first web application. The React frontend runs in the browser, Vite serves the frontend during development, and a local FastAPI process provides speech, subtitle and image endpoints.

### Runtime topology

```mermaid
flowchart TB
    subgraph MACHINE["Developer's computer"]
        direction TB
        subgraph BROWSER["Web browser"]
            UI["React application"]
            LS[("localStorage<br/>learning progress & settings")]
        end

        subgraph DEV["Local development services"]
            VITE["Vite dev server<br/>localhost:5173"]
            API["FastAPI<br/>127.0.0.1:8001"]
        end

        subgraph LOCAL["Local processing & files"]
            FFMPEG["FFmpeg"]
            WHISPER["faster-whisper"]
            PIPER["Piper TTS<br/>Salka voice model"]
            DISK[("Project files<br/>images, manifest, caches, models")]
        end
    end

    subgraph INTERNET["External services"]
        PIXABAY["Pixabay API"]
        YOUTUBE["YouTube"]
        HF["Hugging Face<br/>model download, when needed"]
    end

    UI -->|"Page and asset requests"| VITE
    UI <-->|"/api/* requests (proxied)"| API
    UI <-->|"Read / write"| LS
    API --> FFMPEG
    FFMPEG --> WHISPER
    API --> PIPER
    API <-->|"Read / write"| DISK
    API <-->|"Image search / download"| PIXABAY
    API -->|"yt-dlp subtitle retrieval"| YOUTUBE
    WHISPER -.->|"Model download if not cached"| HF

    classDef client fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef service fill:#e9f6ef,stroke:#43845b,color:#17452a
    classDef storage fill:#fff4dc,stroke:#b58a35,color:#5b4310
    classDef external fill:#f3eafa,stroke:#8b65a8,color:#42265a
    class UI,VITE client
    class API,FFMPEG,WHISPER,PIPER service
    class LS,DISK storage
    class PIXABAY,YOUTUBE,HF external
```

**How to read this:** the browser owns the user interface and learning state. API calls go to the local FastAPI process. Heavy speech processing is performed locally; Pixabay and YouTube are external dependencies.

## 2. C4 — Level 1: System context

```mermaid
flowchart LR
    LEARNER(["Learner"])
    EDITOR(["Local content editor"])
    APP["English Word Trainer"]
    PIXABAY["Pixabay"]
    YOUTUBE["YouTube"]

    LEARNER -->|"Studies vocabulary, listens and takes tests"| APP
    EDITOR -->|"Maintains local learning content"| APP
    APP -->|"Searches for word images"| PIXABAY
    APP -->|"Retrieves English subtitles"| YOUTUBE

    classDef person fill:#fff4dc,stroke:#b58a35,color:#5b4310
    classDef system fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef external fill:#f3eafa,stroke:#8b65a8,color:#42265a
    class LEARNER,EDITOR person
    class APP system
    class PIXABAY,YOUTUBE external
```

The local Piper voice and Whisper model are local runtime dependencies, not hosted application services.

## 3. C4 — Level 2: Containers

| Container | Technology | Responsibility |
|---|---|---|
| Web application | React 19 | Study screens, Audition, grammar, tests, video and admin UI |
| Development web server | Vite 6 | Serves the frontend and proxies `/api/*` to FastAPI |
| Local API | FastAPI + Uvicorn | Speech transcription, Icelandic TTS, YouTube subtitles and word-image resolution |
| Browser storage | `localStorage` | Learning progress, course state and client-side preferences |
| Local filesystem | Project files | Downloaded images, image manifest, query cache and optional voice/model files |
| Speech recognition | faster-whisper | Converts recorded speech to text |
| Audio decoding | FFmpeg | Converts browser audio into mono 16 kHz float samples |
| Speech synthesis | Piper TTS + Salka | Produces Icelandic WAV audio |

### Request boundary

```mermaid
flowchart LR
    BROWSER["Browser<br/>React UI"]
    VITE["Vite<br/>:5173"]
    FASTAPI["FastAPI<br/>:8001"]
    BROWSERSTORE[("localStorage")]

    BROWSER -->|"GET / and frontend assets"| VITE
    BROWSER <-->|"HTTP /api/*"| VITE
    VITE <-->|"Proxy /api/*"| FASTAPI
    BROWSER <-->|"Course state"| BROWSERSTORE

    classDef client fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef service fill:#e9f6ef,stroke:#43845b,color:#17452a
    classDef storage fill:#fff4dc,stroke:#b58a35,color:#5b4310
    class BROWSER,VITE client
    class FASTAPI service
    class BROWSERSTORE storage
```

## 4. C4 — Level 3: Main code areas

This is a logical view of the code areas and responsibilities, not a claim that each area is a separately deployed service.

```mermaid
flowchart TB
    subgraph FRONTEND["Frontend — src/"]
        APP["App.jsx<br/>Application shell & shared state"]
        PAGES["Page-level UI<br/>Study · Audition · Grammar<br/>Tests · Video · Admin"]
        COMPONENTS["Reusable components<br/>Cards · Inputs · Feedback · Settings"]
        CONTENT["Course content<br/>src/data · sentences"]
        I18N["Interface translations<br/>src/i18n"]

        APP --> PAGES
        PAGES --> COMPONENTS
        PAGES --> CONTENT
        APP --> I18N
    end

    subgraph BACKEND["Backend — backend/main.py"]
        ROUTES["FastAPI route handlers"]
        TRANSCRIBE["Transcription<br/>FFmpeg + faster-whisper"]
        TTS["Icelandic speech<br/>Piper + Salka"]
        SUBTITLES["Subtitle retrieval<br/>yt-dlp + VTT parsing"]
        IMAGES["Image resolver<br/>manifest + cache + Pixabay"]

        ROUTES --> TRANSCRIBE
        ROUTES --> TTS
        ROUTES --> SUBTITLES
        ROUTES --> IMAGES
    end

    PAGES -->|"/api/transcribe"| ROUTES
    PAGES -->|"/api/tts/is"| ROUTES
    PAGES -->|"/api/youtube-subtitles"| ROUTES
    PAGES -->|"/api/word-image"| ROUTES

    classDef frontend fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef backend fill:#e9f6ef,stroke:#43845b,color:#17452a
    class APP,PAGES,COMPONENTS,CONTENT,I18N frontend
    class ROUTES,TRANSCRIBE,TTS,SUBTITLES,IMAGES backend
```

The backend routes and service logic currently live together in `backend/main.py`; the diagram groups them by responsibility for readability.

## 5. Data ownership and boundaries

- Learning progress and most learner-specific state are stored in the browser's `localStorage`.
- The FastAPI service does not provide user accounts or server-side learning-progress CRUD endpoints in the inspected branch.
- Word images and their manifest are stored in the local project filesystem.
- The Pixabay API key is read by the local backend from the process environment or root `.env.local`; it should not be exposed to the browser or committed.
- The Vite proxy describes the local development setup. A production hosting topology is not defined here.
- The admin screen is not password-protected according to the project README.
- No authentication layer was identified in the inspected API code.

## 6. Implemented vs. proposed

| Capability | Status |
|---|---|
| React + Vite frontend | Implemented |
| Local FastAPI backend | Implemented |
| Browser `localStorage` persistence | Implemented |
| faster-whisper transcription | Implemented |
| Piper TTS with Salka voice | Implemented in code; requires the model file |
| Pixabay image lookup and local cache | Implemented |
| YouTube subtitle retrieval | Implemented |
| Supabase Auth / PostgreSQL | Future proposal |
| RabbitMQ / background workers | Future proposal |
| Docker deployment | Future proposal |
| CI pipeline | Not identified in the inspected branch |

Do not write tests that assume proposed components already exist.
