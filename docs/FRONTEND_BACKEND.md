# Frontend and Backend Description

## Frontend

**Location:** `src/`  
**Stack:** React 19, JavaScript, Vite 6.

The frontend is a single-page React application. The main application entry is `src/main.jsx`; the main composition and shared application state are in `src/App.jsx`.

### Main feature areas

| Area | Main implementation |
|---|---|
| Study cards | `src/pages/StudyPage.jsx` and shared components |
| Audition / listening and spoken answers | `src/pages/AuditionPage.jsx` |
| Video learning | `src/pages/VideoPage.jsx` |
| Grammar theory and practice | `src/pages/GrammarPage.jsx` |
| Grammar / language assessment | `src/pages/GrammarTestPage.jsx` |
| Vocabulary assessment | `src/pages/VocabularyTestPage.jsx` |
| Admin content page | `src/pages/AdminPage.jsx` |
| Language selection and translations | `src/i18n/` |
| Course data | `src/data/courses/` and `src/data/grammar/` |
| Browser storage helpers | `src/utils/storage.js`, `courseStorage.js`, `courseProgress.js` |
| Speech capture | `src/utils/autoVoice.js` |

The interface supports Russian, Ukrainian, English, Icelandic, German and French. Study courses are English, Icelandic, German and French.

### Browser persistence

The frontend uses localStorage. Examples of storage areas include:
- Sentence data: `english-word-trainer.sentences.v1`.
- Learning progress: `english-word-trainer-learning-v2`, with legacy English progress in `english-word-trainer-learning-v1`.
- Other feature-specific keys for audition, assessment, video progress, selected language and preferences.

The browser profile is the persistence boundary. Clearing browser data or using another browser/profile can remove or hide locally stored progress.

## Backend

**Location:** `backend/main.py`  
**Stack:** Python, FastAPI, faster-whisper, Piper, yt-dlp and FFmpeg.

The backend is a local HTTP API. It is not a separate cloud service.

### Main responsibilities

- Convert browser-recorded audio to mono 16 kHz float audio using FFmpeg.
- Transcribe a spoken word or full sentence with faster-whisper.
- Synthesize Icelandic text to WAV using the local Piper Salka voice model.
- Retrieve available English YouTube subtitles with yt-dlp and normalize subtitle cues.
- Search Pixabay for a learning-card image, download the image and cache it locally.

### Local tools and files

| Tool / resource | Role |
|---|---|
| FFmpeg | Decodes browser audio for Whisper |
| faster-whisper | Local speech recognition; configured for CPU INT8 |
| Piper + Salka model | Icelandic speech synthesis |
| yt-dlp | Retrieves YouTube subtitle files |
| `public/images/words` | Downloaded image files |
| Image manifest | Maps a card/concept to a local image |
| Whisper model cache | Stores downloaded model files |

## Local development ports

| Service | Address |
|---|---|
| Vite frontend | `http://localhost:5173` |
| FastAPI backend | `http://127.0.0.1:8001` |
| Backend health check | `http://127.0.0.1:8001/health` |

Vite proxies requests beginning with `/api` to the FastAPI backend.
