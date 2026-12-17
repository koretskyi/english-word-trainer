# Local API Reference

**Base URL:** `http://127.0.0.1:8001`  
**Frontend URL:** `http://localhost:5173`  
**Proxy:** Vite forwards `/api/*` to the local FastAPI service.

The API is intended for the local application. It is not currently an authenticated public API.

## Endpoints

### GET /health

Checks whether the API process is responding.

**Success response (200):**
```json
{
  "status": "ok",
  "whisper": "not_loaded",
  "model": "medium (default)",
  "engine": "faster-whisper medium (default) / CPU INT8"
}
```

The `whisper` field becomes `loaded` after a model has been loaded.

### POST /api/transcribe

Transcribes recorded audio. The request body contains raw audio bytes (commonly browser MediaRecorder WebM/Opus output), not JSON.

**Headers:**

| Header | Meaning |
|---|---|
| `Content-Type` | Browser-recorded audio content type |
| `X-Whisper-Model` | `medium` or `small`; unsupported values fall back to `medium` |
| `X-Transcription-Mode` | `word` or `sentence` |
| `X-Transcription-Language` | `en`, `is`, `de` or `fr`; unsupported values fall back to `en` |
| `X-Expected-Word` | Expected target word; used as a hotword hint in word mode and returned in the response |

**Word-mode response (200):**
```json
{
  "text": "example",
  "expected": "example",
  "is_correct": true,
  "edit_distance": 0,
  "engine": "faster-whisper medium (CPU INT8)"
}
```

**Sentence-mode response (200):**
```json
{
  "text": "recognized sentence",
  "expected": "",
  "is_correct": null,
  "edit_distance": null,
  "engine": "faster-whisper medium (CPU INT8)"
}
```

The response values above are illustrative. Actual transcription depends on the recorded audio.

**Common errors:** 400 empty audio; 422 invalid/too-short audio; 503 FFmpeg or model unavailable; 504 audio decoding timeout; 500 transcription failure.

### POST /api/tts/is

Synthesizes Icelandic text using the local Piper Salka model.

**Request:**
```json
{ "text": "Góðan daginn" }
```

**Success response:** WAV audio stream with content type `audio/wav`.

**Validation/errors:** 400 empty text; 413 text longer than 1000 characters; 503 voice model unavailable; 500 synthesis failure.

### POST /api/youtube-subtitles

Retrieves English subtitles for a YouTube video.

**Request:**
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "startTime": "00:00",
  "endTime": "01:30"
}
```

`startTime` defaults to `00:00`; `endTime` defaults to an empty string (no upper time bound).

**Success response:** JSON containing normalized subtitle cue data. Each cue contains `start`, `end` and `text`. The endpoint implementation is the source of truth for the complete response envelope.

**Common errors:** 400 unsupported URL or invalid time range; 404 subtitles unavailable or no cues in the selected range; 422 subtitle retrieval failure; 504 YouTube request timeout.

### POST /api/word-image

Searches Pixabay for an image, downloads it and stores it locally. A valid cached image is returned without another Pixabay request unless force refresh is requested.

**Request:**
```json
{
  "word": "bicycle",
  "context": "person riding a bicycle",
  "imageKey": "bicycle",
  "force": false
}
```

**Fields:**

| Field | Meaning |
|---|---|
| `word` | Target word or concept |
| `context` | Search context |
| `imageKey` | Optional shared concept key used to reuse images across translated cards |
| `force` | Optional flag to bypass a valid cached image |

**Success response:** an image manifest entry with fields such as `src`, `provider`, `title`, `source`, `creator`, `license`, `tags` and `imageId`.

**Common errors:** 400 missing search text; 404 no suitable image; 503 missing Pixabay API key; 502 upstream download or invalid image response.

## Operational notes

- API calls are routed through Vite during local development.
- Keep the backend terminal running while using backend-dependent features.
- Configure `PIXABAY_API_KEY` only in the backend environment or local `.env.local` file.
- There are currently no PUT, PATCH or DELETE endpoints in `backend/main.py`.
