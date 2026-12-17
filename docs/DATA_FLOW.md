# Data flow

This document describes the main data paths in the current implementation.

## 1. Learning content and progress

```mermaid
flowchart TD
    CourseData["Bundled course data<br/>src/data, src/sentences.js"]
    React["React pages and components"]
    Storage[("Browser localStorage")]
    User["Learner input / actions"]
    React -->|"Initial content"| CourseData
    CourseData -->|"Words, sentences and exercises"| React
    User --> React
    React <-->|"Persist edits, progress,<br/>settings and history"| Storage
```

Bundled course content is loaded by the frontend. User progress and many course-specific records are persisted in the browser. The storage key helper partitions records by study language; English retains legacy key names for compatibility. See [Course state architecture](./COURSE_STATE_ARCHITECTURE.md).

**Implication:** clearing browser storage or using another browser/device can remove or hide locally stored progress. There is no server-side backup or cross-device synchronization in the current branch.

## 2. Speech recognition (Words / Audition)

```mermaid
flowchart TD
    Mic["Browser microphone"]
    Recorder["MediaRecorder"]
    Proxy["Vite /api proxy"]
    API["FastAPI POST /api/transcribe"]
    FFmpeg["FFmpeg decode<br/>mono, 16 kHz, float32"]
    Whisper["faster-whisper<br/>CPU INT8"]
    Result["JSON transcription result"]
    UI["Frontend feedback"]

    Mic --> Recorder
    Recorder -->|"Audio request body"| Proxy
    Proxy --> API
    API --> FFmpeg
    FFmpeg -->|"Audio samples"| Whisper
    Whisper --> Result
    Result --> UI
```

The frontend sends the recorded audio as the raw request body. Optional request headers select the model, mode and language. FFmpeg converts the browser audio format before faster-whisper processes it.

- Word mode returns recognized text, expected word, correctness and edit distance.
- Sentence mode returns the recognized sentence and does not calculate a word correctness result.
- Supported language header values are `en`, `is`, `de` and `fr`.
- The API currently accepts Whisper model selections `medium` and `small`; other values fall back to `medium`.

## 3. Icelandic text-to-speech

```mermaid
flowchart LR
    Text["Icelandic sentence in frontend"]
    Request["POST /api/tts/is"]
    FastAPI["FastAPI"]
    Salka["Piper TTS +<br/>is_IS-salka-medium.onnx"]
    WAV["WAV response"]
    Player["Browser audio player"]
    Text --> Request --> FastAPI --> Salka --> WAV --> Player
```

The backend expects the Salka ONNX model at `backend/models/is_IS-salka-medium.onnx`. If the file is absent or Piper cannot load it, the endpoint returns an error rather than synthesizing audio.

## 4. Word image retrieval

```mermaid
flowchart TD
    Card["User opens a word card"]
    Frontend["Frontend checks local image data"]
    Endpoint["POST /api/word-image"]
    Manifest[("public/images/words/manifest.json")]
    Cache[(".cache/pixabay query cache")]
    Pixabay["Pixabay API"]
    Image["Downloaded JPG<br/>public/images/words"]
    Card --> Frontend
    Frontend -->|"Image missing"| Endpoint
    Endpoint -->|"Check existing entry"| Manifest
    Manifest -->|"Valid local image"| Frontend
    Manifest -->|"No reusable image"| Cache
    Cache -->|"Cache miss / refresh"| Pixabay
    Pixabay -->|"Select best tagged result"| Image
    Image --> Manifest
    Manifest --> Frontend
```

The backend checks the manifest before making a new Pixabay request. A shared `imageKey` can allow translated versions of the same concept to reuse one downloaded image. The API key is read by the local Python process from the environment or root `.env.local`; it is not intended to be sent to the browser.

## 5. YouTube subtitles

```mermaid
flowchart TD
    User["User supplies YouTube URL<br/>and optional time range"]
    Frontend["Video page"]
    API["POST /api/youtube-subtitles"]
    Validate["Validate URL host"]
    YTDLP["yt-dlp downloads English VTT"]
    Parse["Parse VTT and merge rolling captions"]
    Filter["Apply requested time range"]
    Result["JSON: text + cues"]
    User --> Frontend --> API --> Validate --> YTDLP --> Parse --> Filter --> Result
```

Only supported YouTube hostnames are accepted by the endpoint. Subtitle retrieval depends on YouTube availability and may fail if subtitles are disabled or access is restricted.

## 6. External and local data inventory

| Data | Source | Processing | Destination |
|---|---|---|---|
| Bundled words / sentences | Repository files | React course logic | Browser UI |
| Learning progress and preferences | Learner actions | React state and storage helpers | Browser localStorage |
| Recorded speech | Browser microphone | FFmpeg + faster-whisper | Transcription JSON returned to browser |
| Icelandic spoken audio | Frontend sentence text | Piper Salka | WAV returned to browser |
| Word image | Pixabay | Ranking, download, manifest update | Local project image folder |
| Video subtitles | YouTube via yt-dlp | VTT parsing and cue normalization | JSON returned to browser |

