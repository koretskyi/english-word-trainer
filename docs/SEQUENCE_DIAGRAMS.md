# Sequence Diagrams

These sequences describe the current runtime behavior. They are written as compact step lists to remain readable; editable flow diagrams are maintained separately in Draw.io.

## 1. Application startup

**Participants:** Learner, Browser, Vite, React, FastAPI.

1. Learner starts the local application.
2. Browser requests the frontend from Vite at port 5173.
3. Vite serves the React application.
4. React initializes the interface and language context.
5. React reads saved preferences and progress from localStorage.
6. When a feature needs the backend, the frontend sends an `/api` request through Vite's proxy to FastAPI at port 8001.

## 2. Save and restore learning progress

**Participants:** Learner, React application, localStorage.

1. React loads the selected study language.
2. The progress helper reads the versioned progress record.
3. If the selected language has no record, the feature initializes its default state.
4. Learner completes a card or changes progress.
5. React updates the displayed state.
6. The progress helper writes the updated record to localStorage.
7. On reload, the saved record is read and restored.

## 3. Speech recognition

**Participants:** Learner, Browser, Vite, FastAPI, FFmpeg, faster-whisper.

1. Learner starts microphone recording.
2. Browser records audio.
3. Frontend posts the audio bytes to `/api/transcribe`.
4. Vite forwards the request to FastAPI.
5. FastAPI validates that the body is not empty.
6. FFmpeg decodes the audio to mono 16 kHz float samples.
7. faster-whisper transcribes the samples.
8. In word mode, the backend calculates the edit distance against the expected word and returns `is_correct`.
9. In sentence mode, the backend returns the recognized text; the frontend handles the learning feedback.
10. The browser displays the transcription result.

## 4. Image lookup

**Participants:** Browser, Vite, FastAPI, local manifest/files, Pixabay.

1. Browser requests an image for a card.
2. FastAPI checks the manifest and verifies that the referenced local file exists.
3. If a valid cached entry exists and force refresh is not requested, FastAPI returns it.
4. Otherwise FastAPI searches Pixabay.
5. FastAPI downloads and validates the image.
6. The image is saved locally and the manifest is updated.
7. The local image path and metadata are returned to the browser.

## 5. YouTube subtitle retrieval

**Participants:** Learner, Browser, Vite, FastAPI, yt-dlp, YouTube.

1. Learner enters a YouTube URL and optional time range.
2. Browser posts the request to `/api/youtube-subtitles`.
3. FastAPI validates that the URL belongs to an allowed YouTube host.
4. yt-dlp requests available English subtitles.
5. FastAPI parses and normalizes the subtitle file.
6. FastAPI applies the requested time range.
7. The API returns subtitle cues to the browser.
8. Browser plays the video from YouTube and displays the learning interface.

## 6. Icelandic TTS

**Participants:** Browser, Vite, FastAPI, Piper.

1. Browser posts text to `/api/tts/is`.
2. FastAPI validates the text.
3. Piper Salka is loaded locally if required.
4. Piper synthesizes WAV audio.
5. FastAPI streams the WAV response.
6. Browser plays the audio.
