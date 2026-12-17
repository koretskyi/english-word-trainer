# Sequence diagrams

## 1. Speech recognition

```mermaid
sequenceDiagram
    actor Learner
    participant Browser as React frontend
    participant Vite as Vite proxy
    participant API as FastAPI
    participant FFmpeg
    participant Whisper as faster-whisper

    Learner->>Browser: Record answer
    Browser->>Browser: MediaRecorder captures audio
    Browser->>Vite: POST /api/transcribe (audio body + headers)
    Vite->>API: Forward request to :8001
    API->>FFmpeg: Decode to mono 16 kHz float32
    FFmpeg-->>API: Audio samples
    API->>Whisper: Transcribe in selected language
    Whisper-->>API: Text segments
    API->>API: Word comparison (word mode)
    API-->>Vite: JSON result
    Vite-->>Browser: JSON result
    Browser-->>Learner: Show recognized text / feedback
```

## 2. Icelandic TTS

```mermaid
sequenceDiagram
    actor Learner
    participant Browser as React frontend
    participant Vite as Vite proxy
    participant API as FastAPI
    participant Piper as Piper Salka

    Learner->>Browser: Play Icelandic sentence
    Browser->>Vite: POST /api/tts/is {text}
    Vite->>API: Forward request
    API->>Piper: Synthesize WAV
    Piper-->>API: Audio samples
    API-->>Vite: audio/wav
    Vite-->>Browser: WAV response
    Browser-->>Learner: Play audio
```

## 3. Load or download a word image

```mermaid
sequenceDiagram
    actor Learner
    participant Browser as React frontend
    participant Vite as Vite proxy
    participant API as FastAPI
    participant Manifest as Local manifest
    participant Pixabay

    Learner->>Browser: Open word card
    Browser->>Browser: Check card image reference
    opt Image needs to be resolved
        Browser->>Vite: POST /api/word-image
        Vite->>API: Forward request
        API->>Manifest: Look up reusable image
        alt Valid cached local image
            Manifest-->>API: Existing image metadata
        else Image not available
            API->>Pixabay: Search up to five photo results
            Pixabay-->>API: Search results
            API->>API: Rank results and select best match
            API->>Manifest: Save downloaded image metadata
        end
        API-->>Vite: Image metadata / local src
        Vite-->>Browser: JSON response
    end
    Browser-->>Learner: Render word card image
```

## 4. Import YouTube subtitles

```mermaid
sequenceDiagram
    actor Learner
    participant Browser as Video page
    participant Vite as Vite proxy
    participant API as FastAPI
    participant YTDLP as yt-dlp
    participant YouTube

    Learner->>Browser: Submit YouTube URL and time range
    Browser->>Vite: POST /api/youtube-subtitles
    Vite->>API: Forward JSON request
    API->>API: Validate scheme and hostname
    API->>YTDLP: Request English subtitles (no video download)
    YTDLP->>YouTube: Retrieve subtitle tracks
    YouTube-->>YTDLP: VTT subtitle file
    YTDLP-->>API: Local temporary VTT file
    API->>API: Parse, normalize and filter cues
    API-->>Vite: {text, cues}
    Vite-->>Browser: Subtitle data
    Browser-->>Learner: Display/import subtitle content
```

## 5. Save learning progress

```mermaid
sequenceDiagram
    actor Learner
    participant Page as React page
    participant State as React state
    participant Storage as Browser localStorage

    Learner->>Page: Answer a card / edit course data
    Page->>State: Update current learning state
    State->>Storage: Persist course-specific record
    Storage-->>State: Stored value
    Learner->>Page: Reopen app or course
    Page->>Storage: Read saved record
    Storage-->>Page: Stored JSON
    Page->>Page: Validate and merge with bundled course data
    Page-->>Learner: Restore course state
```
