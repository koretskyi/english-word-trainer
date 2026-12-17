# Data Flow

This document shows where application data originates, how it is processed and where it is stored in the current implementation.

> **Open the editable diagrams:** [Data Flows — Draw.io](./diagrams/data-flows.drawio). This file contains separate pages for learning progress, speech recognition, Icelandic TTS and word-image lookup. Open it in [diagrams.net](https://app.diagrams.net/).

## 1. Learning content and progress

```mermaid
flowchart LR
    CONTENT["Bundled course data<br/>src/data · src/sentences.js"]
    APP["React pages & components"]
    USER(["Learner actions"])
    STATE[("React state")]
    STORAGE[("Browser localStorage")]

    CONTENT -->|"Words, sentences, exercises"| APP
    USER --> APP
    APP --> STATE
    STATE -->|"Persist progress, edits,<br/>settings and history"| STORAGE
    STORAGE -->|"Restore saved state"| STATE
    STATE --> APP

    classDef source fill:#f3eafa,stroke:#8b65a8,color:#42265a
    classDef app fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef storage fill:#fff4dc,stroke:#b58a35,color:#5b4310
    class CONTENT source
    class APP,USER,STATE app
    class STORAGE storage
```

Course content is bundled with the frontend. Learner progress and many course-specific records are persisted in the browser. Storage keys are partitioned by study language; English retains legacy key names for compatibility. See [Course state architecture](./COURSE_STATE_ARCHITECTURE.md).

**QA impact:** clearing browser storage or using another browser/device can make locally stored progress unavailable. There is no server-side backup or cross-device synchronization in the current branch.

## 2. Speech recognition — Words and Audition

```mermaid
flowchart LR
    MIC["Microphone"]
    REC["Browser MediaRecorder"]
    PROXY["Vite proxy"]
    API["POST /api/transcribe<br/>FastAPI"]
    DECODE["FFmpeg<br/>decode audio"]
    STT["faster-whisper<br/>transcribe"]
    RESULT["JSON result"]
    UI["Frontend feedback"]

    MIC --> REC
    REC -->|"Raw audio + headers"| PROXY
    PROXY --> API
    API --> DECODE
    DECODE -->|"Mono 16 kHz float samples"| STT
    STT -->|"Recognized text"| API
    API -->|"Word comparison in word mode"| RESULT
    RESULT --> UI

    classDef input fill:#fff4dc,stroke:#b58a35,color:#5b4310
    classDef app fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef service fill:#e9f6ef,stroke:#43845b,color:#17452a
    class MIC,REC input
    class PROXY,RESULT,UI app
    class API,DECODE,STT service
```

The frontend sends recorded audio as the raw request body. Optional headers select model, mode and language. FFmpeg converts the browser recording before faster-whisper processes it.

- **Word mode:** returns recognized text, expected word, correctness and edit distance.
- **Sentence mode:** returns the recognized sentence; word correctness fields are null.
- Supported language header values: `en`, `is`, `de`, `fr`.
- Supported model selections: `medium` and `small`; unsupported values fall back to `medium`.

## 3. Icelandic text-to-speech

```mermaid
flowchart LR
    TEXT["Icelandic sentence<br/>in the frontend"]
    REQUEST["POST /api/tts/is<br/>{ text }"]
    API["FastAPI handler"]
    PIPER["Piper TTS engine"]
    SALKA["Salka voice model<br/>is_IS-salka-medium.onnx"]
    WAV["WAV audio response"]
    PLAYER["Browser audio player"]

    TEXT --> REQUEST --> API --> PIPER
    SALKA -.->|"Voice data used by engine"| PIPER
    PIPER --> WAV --> PLAYER

    classDef app fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef service fill:#e9f6ef,stroke:#43845b,color:#17452a
    class TEXT,REQUEST,WAV,PLAYER app
    class API,PIPER,SALKA service
```

**Terminology:** Piper is the text-to-speech engine; Salka is the Icelandic voice model. The backend expects the model at `backend/models/is_IS-salka-medium.onnx`. If the model is missing or cannot be loaded, synthesis fails.

## 4. Word image lookup and local cache

```mermaid
flowchart TB
    CARD["Learner opens a word card"]
    FRONTEND["Frontend checks image reference"]
    REQUEST["POST /api/word-image"]
    API["FastAPI image resolver"]
    MANIFEST[("Local manifest<br/>public/images/words/manifest.json")]
    CACHE[("Pixabay query cache")]
    PIXABAY["Pixabay API"]
    FILE[("Downloaded image<br/>public/images/words/*.jpg")]
    RESPONSE["Image metadata / local src"]
    RENDER["Frontend renders image"]

    CARD --> FRONTEND
    FRONTEND -->|"Image needs resolving"| REQUEST --> API
    API -->|"Check reusable entry"| MANIFEST
    MANIFEST -->|"Valid local file exists"| RESPONSE
    MANIFEST -->|"No reusable file"| CACHE
    CACHE -->|"Cache miss or forced refresh"| PIXABAY
    PIXABAY -->|"Search results"| API
    API -->|"Download selected image"| FILE
    API -->|"Update metadata"| MANIFEST
    RESPONSE --> RENDER
    API --> RESPONSE

    classDef app fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef service fill:#e9f6ef,stroke:#43845b,color:#17452a
    classDef storage fill:#fff4dc,stroke:#b58a35,color:#5b4310
    classDef external fill:#f3eafa,stroke:#8b65a8,color:#42265a
    class CARD,FRONTEND,REQUEST,RESPONSE,RENDER app
    class API service
    class MANIFEST,CACHE,FILE storage
    class PIXABAY external
```

The backend checks the manifest before calling Pixabay. A shared `imageKey` can let translated cards reuse one image. The API key is read by the local Python process from the environment or root `.env.local`; it is not intended to be sent to the browser.

## 5. YouTube subtitle import

```mermaid
flowchart LR
    USER(["Learner"])
    VIDEO["Video page"]
    API["POST /api/youtube-subtitles"]
    VALIDATE["Validate URL and time range"]
    YTDLP["yt-dlp"]
    YOUTUBE["YouTube subtitle tracks"]
    PARSE["Parse and normalize VTT"]
    FILTER["Apply requested time range"]
    JSON["JSON: text + cues"]
    UI["Frontend displays/imports captions"]

    USER --> VIDEO --> API --> VALIDATE --> YTDLP
    YTDLP <-->|"Retrieve English subtitles"| YOUTUBE
    YTDLP -->|"Temporary VTT file"| PARSE
    PARSE --> FILTER --> JSON --> UI

    classDef app fill:#e8f1ff,stroke:#4778b8,color:#17365d
    classDef service fill:#e9f6ef,stroke:#43845b,color:#17452a
    classDef external fill:#f3eafa,stroke:#8b65a8,color:#42265a
    class USER,VIDEO,API,JSON,UI app
    class VALIDATE,YTDLP,PARSE,FILTER service
    class YOUTUBE external
```

Only supported YouTube hostnames are accepted. Retrieval can fail when subtitles are disabled or YouTube restricts access.

## 6. Data inventory

| Data | Source | Processing | Destination |
|---|---|---|---|
| Words and sentences | Repository files | React course logic | Browser UI |
| Learning progress and preferences | Learner actions | React state and storage helpers | Browser `localStorage` |
| Recorded speech | Browser microphone | FFmpeg + faster-whisper | Transcription JSON returned to browser |
| Icelandic speech | Frontend sentence text | Piper + Salka | WAV returned to browser |
| Word image | Pixabay | Ranking, download and manifest update | Local project image folder |
| Video subtitles | YouTube via yt-dlp | VTT parsing and cue normalization | JSON returned to browser |
