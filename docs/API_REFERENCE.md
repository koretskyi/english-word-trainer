# API Reference

Local FastAPI service | Endpoint contracts, payloads, responses and failure modes

## Document purpose and source of truth

This reference describes the local HTTP interface implemented in backend/main.py and the development proxy in vite.config.js. It is an implementation reference, not a promise of a hosted or production API. Contracts below are based on the repository snapshot on branch feature/audition-mode.

## System topology

| Layer | Implementation | Responsibility |
|---|---|---|
| Browser app | React 19 + Vite 6.3.5; dev URL http://localhost:5173 | UI, learning flows, browser speech/microphone, local persistence |
| API service | FastAPI; local target http://127.0.0.1:8001 | Speech transcription, Icelandic TTS, YouTube subtitle extraction, word-image lookup |
| Development proxy | Vite /api → http://127.0.0.1:8001 | Allows browser requests to use relative /api paths |
| Local persistence | Browser localStorage + files under public/images/words | Course progress, content overrides, video data, preferences, downloaded image assets |

### Request conventions

- All endpoints are local-development integrations in the current MVP. Do not assume CORS, authentication, rate limiting or remote deployment behavior.
- JSON is used by the TTS, subtitles and word-image endpoints. The transcription endpoint accepts the raw audio request body, not a JSON wrapper.
- The frontend should call relative paths such as /api/word-image so Vite can apply the proxy configuration.

## Endpoint: GET /health

Purpose: report whether the local service is running and whether the Whisper runtime is loaded. No request body is required.

| Response | Fields / meaning |
|---|---|
| 200 OK | status: service status; whisper: loaded or not_loaded; model: selected model or medium default; engine: runtime description (faster-whisper, CPU INT8). |

## Endpoint: POST /api/transcribe

Purpose: transcribe recorded audio for word pronunciation or full-sentence Audition practice. Request body is the raw audio byte stream produced by the browser recording flow. FFmpeg converts the input to mono, 16 kHz float audio before inference.

| Header | Accepted values / behavior |
|---|---|
| x-whisper-model | small or medium; unsupported values fall back to medium. Default: medium. |
| x-transcription-mode | sentence selects full-sentence transcription; otherwise word mode is used. Default: word. |
| x-transcription-language | en, is, de, fr; unsupported values fall back to en. Default: en. |
| x-expected-word | Optional. In word mode it is used as a hotword hint. In sentence mode the frontend sends the whole sentence; the backend does not use it as a hint. **Known issue:** characters outside ISO-8859-1 (for example ’ in French) make the browser request fail. |

200 response fields: text (recognized text), expected (target hint), is_correct (boolean for word mode; null for sentence mode), edit_distance (integer for word mode; null for sentence mode), engine (model/runtime description). Word mode limits recognized output to at most two words. Sentence mode returns the full recognized sentence.

| Status | Meaning |
|---|---|
| 400 | Empty audio body. |
| 422 | Audio could not be decoded or is too short (fewer than 1,600 decoded samples). |
| 503 | FFmpeg or Whisper model/runtime is unavailable. |
| 504 | FFmpeg decoding timed out. |
| 500 | Transcription/inference failed. |

## Endpoint: POST /api/tts/is

Purpose: synthesize Icelandic text using the local Piper Salka voice. Request JSON: {"text":"..."}. The text is trimmed; empty text is rejected and the maximum accepted length is 1,000 characters. The model is loaded lazily from backend/models/is_IS-salka-medium.onnx.

| Status | Meaning |
|---|---|
| 200 | WAV audio stream (audio/wav), Cache-Control: no-store. |
| 400 | Text is empty after trimming. |
| 413 | Text exceeds 1,000 characters. |
| 503 | Piper package or local voice model is unavailable. |
| 500 | Synthesis failed. |

## Endpoint: POST /api/youtube-subtitles

Purpose: retrieve English YouTube captions and return normalized sentence-level cues. Request JSON fields: url (required), startTime (optional, default 00:00), endTime (optional, default empty). Accepted hosts are youtube.com, www.youtube.com, m.youtube.com, music.youtube.com and youtu.be; only HTTP(S) schemes are accepted.

200 response: {text: string, cues: [{start: number, end: number, text: string}]}. Cues are normalized from VTT rolling captions; the time filter includes cues overlapping the requested interval. Retrieval uses yt-dlp and the available Node runtime for supported challenge handling.

| Status | Meaning |
|---|---|
| 400 | Unsupported URL scheme/host or end time is not after start time. |
| 404 | No subtitles, empty subtitle result, or no cues in the selected interval. |
| 422 | Subtitle retrieval failed. |
| 504 | Subtitle retrieval timed out. |

## Endpoint: POST /api/word-image

Purpose: find and cache an illustrative image for a vocabulary item using Pixabay. Request JSON fields: word (optional), context (required search context), imageKey (optional reuse key), force (optional refresh flag). A Pixabay API key must be configured in the environment or root .env.local.

200 response metadata: src, provider, title, source, creator, license, tags, imageId, searchVersion and searchQuery. Downloaded assets are stored under public/images/words; a manifest enables reuse across translated cards. Query results are cached for 24 hours. A transient connection failure while querying Pixabay is retried once after a short delay.

| Status | Meaning |
|---|---|
| 400 | Search context is empty. |
| 404 | No suitable result or image URL was returned. |
| 502 | Pixabay returned an HTTP error, the connection failed after the retry, the response was invalid, or the image download failed. |
| 503 | Pixabay API key is missing. |

## Operational notes and test boundaries

- The API is not independently versioned. A code change to backend/main.py is the source of truth and should trigger an API reference review.
- External dependencies should be mocked in automated API tests: Whisper, FFmpeg process execution, Piper, yt-dlp and Pixabay HTTP/download operations.
- Real microphone capture, real speech recognition accuracy, local Piper voice availability and live YouTube/Pixabay access are environment-dependent exploratory checks.
- Never send JSON to /api/transcribe: its contract is a raw audio body with optional request headers.
