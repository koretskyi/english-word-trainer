# Sequence Diagrams

These diagrams show the order of interactions between the learner, browser, local API and external dependencies.

## 1. Speech recognition

```mermaid
sequenceDiagram
    autonumber
    actor Learner
    participant Browser as React app
    participant Vite as Vite proxy
    participant API as FastAPI
    participant FFmpeg
    participant Whisper as faster-whisper

    Learner->>Browser: Record an answer
    Browser->>Browser: MediaRecorder captures audio
    Browser->>Vite: POST /api/transcribe<br/>audio body + headers
    Vite->>API: Forward request to :8001
    API->>FFmpeg: Decode browser audio
    FFmpeg-->>API: Mono 16 kHz float samples
    API->>Whisper: Transcribe in selected language
    Whisper-->>API: Recognized text segments
    opt Word mode
        API->>API: Compare recognized text with expected word
    end
    API-->>Vite: JSON transcription result
    Vite-->>Browser: JSON response
    Browser-->>Learner: Show transcript and feedback
```

**QA checkpoints:** empty body, unsupported audio, short audio, language/model headers, word-vs-sentence mode, decoder/model failures and response shape.

## 2. Icelandic text-to-speech

```mermaid
sequenceDiagram
    autonumber
    actor Learner
    participant Browser as React app
    participant Vite as Vite proxy
    participant API as FastAPI
    participant Piper as Piper TTS
    participant Salka as Salka voice model

    Learner->>Browser: Play Icelandic sentence
    Browser->>Vite: POST /api/tts/is { text }
    Vite->>API: Forward request
    API->>Piper: Synthesize text
    Piper->>Salka: Use Icelandic voice model
    Salka-->>Piper: Voice data
    Piper-->>API: Generated WAV
    API-->>Vite: audio/wav response
    Vite-->>Browser: WAV bytes
    Browser-->>Learner: Play audio
```

**QA checkpoints:** empty text, maximum text length, missing model, engine error and response content type.

## 3. Resolve a word image

```mermaid
sequenceDiagram
    autonumber
    actor Learner
    participant Browser as React app
    participant Vite as Vite proxy
    participant API as FastAPI
    participant Manifest as Local image manifest
    participant Cache as Query cache
    participant Pixabay

    Learner->>Browser: Open a word card
    Browser->>Browser: Check whether image is already available
    opt Image needs resolving
        Browser->>Vite: POST /api/word-image
        Vite->>API: Forward request
        API->>Manifest: Look up reusable image entry
        alt Manifest entry points to a valid local file
            Manifest-->>API: Existing image metadata
        else No valid reusable image
            API->>Cache: Check cached Pixabay response
            alt Cached search response is available
                Cache-->>API: Cached search results
            else Cache miss or forced refresh
                API->>Pixabay: Search for image candidates
                Pixabay-->>API: Search results
                API->>Cache: Save search response
            end
            API->>API: Rank candidates and select one
            API->>Pixabay: Download selected image
            Pixabay-->>API: Image bytes
            API->>Manifest: Save image metadata
        end
        API-->>Vite: Image metadata / local src
        Vite-->>Browser: JSON response
    end
    Browser-->>Learner: Render the local image
```

**QA checkpoints:** manifest hit, cache hit, cache miss, missing API key, no results, download failure, shared `imageKey` and forced refresh.

## 4. Import YouTube subtitles

```mermaid
sequenceDiagram
    autonumber
    actor Learner
    participant Browser as Video page
    participant Vite as Vite proxy
    participant API as FastAPI
    participant YTDLP as yt-dlp
    participant YouTube

    Learner->>Browser: Submit video URL and time range
    Browser->>Vite: POST /api/youtube-subtitles
    Vite->>API: Forward JSON request
    API->>API: Validate URL scheme, host and time range
    API->>YTDLP: Request English subtitles (skip video)
    YTDLP->>YouTube: Retrieve subtitle track
    YouTube-->>YTDLP: VTT subtitle data
    YTDLP-->>API: Temporary VTT file
    API->>API: Parse and normalize cues
    API->>API: Filter cues by requested time range
    API-->>Vite: JSON { text, cues }
    Vite-->>Browser: Subtitle data
    Browser-->>Learner: Display/import captions
```

**QA checkpoints:** accepted and rejected hosts, unsupported URL schemes, invalid time range, no subtitles, empty selected range, timeout and restricted access.

## 5. Restore learning progress

```mermaid
sequenceDiagram
    autonumber
    actor Learner
    participant Page as React page
    participant State as React state
    participant Storage as Browser localStorage

    Learner->>Page: Open the app or a course
    Page->>Storage: Read course-specific records
    Storage-->>Page: Stored JSON (or no record)
    Page->>Page: Validate and merge with bundled course data
    Page->>State: Initialize current learning state
    State-->>Page: Render restored course state

    Learner->>Page: Complete a card or edit course data
    Page->>State: Update learning state
    State->>Storage: Persist updated record
    Storage-->>State: Write completes
    Page-->>Learner: Show updated progress
```

**QA checkpoints:** first launch, reload, browser restart, separate study languages, legacy English keys and malformed stored data.
