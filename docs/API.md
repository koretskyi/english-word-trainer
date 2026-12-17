# Local API reference

## 1. Overview

The backend is a FastAPI application in `backend/main.py`. During local development, Vite on port `5173` proxies every `/api/*` request to `http://127.0.0.1:8001`.

Base URLs:
- Through frontend proxy: `http://localhost:5173/api`
- Direct local API: `http://127.0.0.1:8001`

Interactive FastAPI documentation is normally available at `http://127.0.0.1:8001/docs` while the backend is running.

All endpoints are local helper endpoints. There is no authentication or user account API in the inspected branch.

## 2. Endpoint summary

| Method | Path | Purpose | Request |
|---|---|---|---|
| GET | `/health` | Backend and Whisper status | None |
| POST | `/api/transcribe` | Speech-to-text and optional word check | Raw audio body + optional headers |
| POST | `/api/tts/is` | Icelandic text-to-speech | JSON |
| POST | `/api/youtube-subtitles` | Retrieve and normalize English YouTube subtitles | JSON |
| POST | `/api/word-image` | Find/download or reuse a word image | JSON |

## 3. GET /health

Returns service status and the currently loaded Whisper model.

Example response:

```json
{
  "status": "ok",
  "whisper": "not_loaded",
  "model": "medium (default)",
  "engine": "faster-whisper medium (CPU INT8)"
}
```

The `whisper` value is `loaded` or `not_loaded`. This endpoint does not force the model to load.

## 4. POST /api/transcribe

Accepts raw audio bytes in the request body. The browser normally supplies audio recorded by MediaRecorder.

### Optional headers

| Header | Values / default | Meaning |
|---|---|---|
| `x-whisper-model` | `medium` (default), `small` | Model size; unsupported values fall back to medium |
| `x-transcription-mode` | `word` (default), `sentence` | Word checking or full sentence transcription |
| `x-transcription-language` | `en` (default), `is`, `de`, `fr` | Recognition language |
| `x-expected-word` | Empty by default | Target word used for hotword hint and word comparison |

### Word mode response

```json
{
  "text": "example",
  "expected": "example",
  "is_correct": true,
  "edit_distance": 0,
  "engine": "faster-whisper medium (CPU INT8)"
}
```

The correctness threshold depends on target word length. Words up to five characters require an exact match; longer words allow a limited Levenshtein distance.

### Sentence mode response

```json
{
  "text": "This is a sample sentence",
  "expected": "",
  "is_correct": null,
  "edit_distance": null,
  "engine": "faster-whisper medium (CPU INT8)"
}
```

### Important error responses

| Status | Condition |
|---|---|
| 400 | Empty audio body |
| 422 | Audio cannot be decoded or is too short |
| 503 | FFmpeg is unavailable or Whisper model cannot load |
| 504 | FFmpeg decoding times out |
| 500 | Unexpected transcription failure |

Audio is decoded by FFmpeg to mono 16 kHz float32 samples before faster-whisper receives it.

## 5. POST /api/tts/is

Synthesizes Icelandic text using Piper TTS and the Salka voice model.

### Request

```json
{
  "text": "Góðan daginn"
}
```

### Response

- Content type: `audio/wav`
- Body: WAV audio bytes
- Cache-Control: `no-store`

The request text must not be empty and must not exceed 1000 characters. The backend expects:

`backend/models/is_IS-salka-medium.onnx`

If the voice model is missing or cannot be loaded, the endpoint returns 503.

## 6. POST /api/youtube-subtitles

Downloads English subtitles (author-created or automatic) using yt-dlp. It does not download the video.

### Request

```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "startTime": "00:00",
  "endTime": "02:30"
}
```

- `url` is required.
- `startTime` defaults to `00:00`.
- `endTime` defaults to an empty string, meaning no end limit.
- Accepted hosts: `youtube.com`, `www.youtube.com`, `m.youtube.com`, `music.youtube.com`, `youtu.be`.
- Time range is applied to normalized subtitle cues.

### Response

```json
{
  "text": "Combined subtitle text.",
  "cues": [
    {
      "start": 0.0,
      "end": 2.5,
      "text": "First sentence."
    }
  ]
}
```

### Important errors

| Status | Condition |
|---|---|
| 400 | Unsupported URL or invalid end time |
| 404 | No subtitles or no cues in selected range |
| 422 | Subtitle retrieval failed / YouTube access restricted |
| 504 | yt-dlp timed out |

## 7. POST /api/word-image

Resolves a word image using the local manifest/cache or Pixabay. The endpoint may write image and metadata files to the local project.

### Request

```json
{
  "word": "dog",
  "context": "A dog running in a park",
  "imageKey": "dog-running",
  "force": false
}
```

Fields:
- `word`: optional word/concept.
- `context`: descriptive search context.
- `imageKey`: optional shared concept key for reuse across translated cards.
- `force`: optional boolean; requests a refresh instead of reusing an existing entry.

### Successful response

```json
{
  "src": "/images/words/concept-example.jpg",
  "provider": "Pixabay",
  "title": "dog, park, animal",
  "source": "https://pixabay.com/",
  "creator": "creator",
  "license": "Pixabay Content License",
  "tags": "dog, park, animal",
  "imageId": 123,
  "searchVersion": 13,
  "searchQuery": "dog A dog running in a park"
}
```

The values above illustrate the response shape; actual values are returned by the service. The API key is read from `PIXABAY_API_KEY` in the backend process environment or from root `.env.local`.

### Important errors

| Status | Condition |
|---|---|
| 400 | No usable word/context search text |
| 404 | Pixabay has no suitable results |
| 502 | Pixabay request or image download failed |
| 503 | Pixabay API key is missing |

## 8. API testing notes

- Start the backend and verify `GET /health` before testing other routes.
- Use a short, known-good audio sample for transcription tests.
- Test both `word` and `sentence` modes, and all supported language headers.
- Test TTS only when the local Salka model file is present.
- Use a valid YouTube test video with English subtitles; external availability can change.
- Test image lookup with a configured Pixabay key and a temporary/test image directory where possible. Avoid repeated forced refreshes because they make external API calls and write files.
- Do not run high-volume load tests against Pixabay or YouTube.
