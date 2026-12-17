# System Architecture

## 1. Purpose

English Word Trainer is a locally run language-learning web application. The React frontend runs in the browser. A local Python FastAPI service provides speech processing, Icelandic text-to-speech, YouTube subtitle retrieval and on-demand image downloads.

The application currently has no user authentication, remote application database or cross-device synchronization.

## 2. System context (C4 — Level 1)

**Primary user:** a learner using the application in a desktop browser.

**System:** English Word Trainer.

**External systems and services:**
- **Pixabay API** — searches for a suitable learning-card image. The backend downloads the selected image.
- **YouTube** — hosts videos played by the browser. The local backend uses yt-dlp to retrieve available English subtitles.
- **Hugging Face model hosting** — may be contacted when faster-whisper first downloads its model. The model is then cached locally.
- **Browser speech services** — browser speech synthesis/recognition capabilities may be used where supported by the frontend. Icelandic sentence synthesis is provided by the local Piper service.

The editable system overview is in [system-architecture.drawio](./diagrams/system-architecture.drawio).

## 3. Container view (C4 — Level 2)

| Container | Technology | Responsibility |
|---|---|---|
| Web application | React 19, JavaScript, Vite | UI, study flows, language selection and browser-side state |
| Browser storage | localStorage | Learning progress, preferences and selected course data |
| Frontend development server | Node.js, Vite on port 5173 | Serves the frontend and proxies `/api` requests |
| Local API | Python, FastAPI on port 8001 | Speech, TTS, subtitle and image endpoints |
| Local processing tools | faster-whisper, FFmpeg, Piper, yt-dlp | Audio decoding/transcription, speech synthesis and subtitle extraction |
| Local files/cache | Project files and model cache | Downloaded images, image manifest and speech model files |

## 4. Component responsibilities

### Frontend
- React pages and reusable components render learning and assessment experiences.
- The language context separates interface languages (ru, uk, en, is, de, fr) from study languages (en, is, de, fr).
- Course content is shipped with the frontend in source files.
- Browser localStorage persists progress and preferences.

### Backend
- `backend/main.py` defines the FastAPI application.
- The API validates requests and invokes local tools or external services.
- The Whisper model is loaded lazily and retained in memory.
- The Icelandic Piper voice is loaded lazily on the first TTS request.
- Pixabay images are saved under `public/images/words` and indexed in a manifest.

## 5. Runtime communication

1. The user opens `http://localhost:5173`.
2. Vite serves the React application.
3. The frontend reads and writes browser localStorage directly.
4. Frontend API calls use the `/api` path.
5. Vite proxies those requests to `http://127.0.0.1:8001`.
6. FastAPI calls local tools and, for selected features, external services.
7. API responses return through Vite to the browser.

## 6. Deployment and trust boundaries

The current setup is a single-user local development/runtime environment. The browser and local API communicate over loopback through Vite's proxy. The backend may make outbound requests to Pixabay, YouTube and model hosting.

The Pixabay API key is read by the backend from the environment or local environment file; it must not be exposed in frontend code or committed to Git.

## 7. Current limitations

- No authentication or user accounts.
- No server-side database.
- No cloud synchronization between browsers or devices.
- Admin page is not protected by authentication.
- The current API is a local service, not a public production API.
- RabbitMQ, Supabase, PostgreSQL, Docker deployment and CI/CD are not part of the current runtime.

## 8. Related documents

- [Frontend and Backend](./FRONTEND_BACKEND.md)
- [Data Flow](./DATA_FLOW.md)
- [API Reference](./API.md)
- [Test Plan](./TEST_PLAN.md)
