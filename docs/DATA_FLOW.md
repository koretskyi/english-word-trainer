# Data Flow

This document describes the main data paths in the current application.

The editable diagrams are in [data-flows.drawio](./diagrams/data-flows.drawio).

## 1. Learning progress

1. The learner opens a course in the React application.
2. The frontend loads course content bundled in the application.
3. The frontend reads the selected language's progress from browser localStorage.
4. The learner answers cards or completes learning actions.
5. React updates the current UI state.
6. The progress helper writes the updated course state to localStorage.
7. On a later visit, the browser loads the saved state again.

**Persistence destination:** the current browser profile. There is no remote database or automatic device synchronization.

## 2. Spoken answer / transcription

1. The browser captures microphone input using the browser's media APIs.
2. The frontend sends the recorded audio to `POST /api/transcribe`.
3. Vite proxies the request to FastAPI on port 8001.
4. FFmpeg decodes the browser audio into mono 16 kHz float audio.
5. faster-whisper transcribes the audio locally.
6. For word mode, the backend compares the recognized token with the expected word and returns a correctness result.
7. For sentence mode, the backend returns the recognized sentence without a backend correctness decision.
8. The frontend displays the result and feedback.

The audio is processed by the local backend; this flow does not require a cloud speech-recognition API.

## 3. Icelandic text-to-speech

1. The frontend sends text to `POST /api/tts/is`.
2. FastAPI loads the local Piper voice model if it has not already been loaded.
3. Piper synthesizes a WAV stream.
4. FastAPI returns `audio/wav`.
5. The browser plays the returned audio.

## 4. YouTube subtitles

1. The learner provides a YouTube URL and optional start/end times.
2. The frontend sends the data to `POST /api/youtube-subtitles`.
3. FastAPI validates the URL host and invokes yt-dlp.
4. yt-dlp contacts YouTube and retrieves available English subtitles.
5. The backend parses VTT, normalizes rolling captions and filters the requested time range.
6. The API returns subtitle cues to the frontend.
7. The browser plays the video from YouTube; the frontend uses the returned cues for the learning experience.

The backend retrieves subtitles; it does not download the video itself.

## 5. Learning-card images

1. The frontend checks whether the card already has a usable local image.
2. If it does, the browser loads the local image and no Pixabay request is needed.
3. If no local image is available, the frontend requests `POST /api/word-image`.
4. FastAPI checks the local manifest and image file first.
5. If there is no valid cached image, FastAPI searches Pixabay using the server-side API key.
6. FastAPI downloads the selected image and saves it under `public/images/words`.
7. The manifest is updated and the API returns the local image path and metadata.
8. Subsequent card views reuse the local image.

A shared concept/image key is used so translated versions of the same concept can reuse one image.

## 6. Whisper model download

When the requested Whisper model is not available in the local model cache, faster-whisper may download it from its model repository (commonly Hugging Face). After the initial download, the local cache is used. This is a setup/model-loading dependency, not a per-transcription upload of learner audio.
