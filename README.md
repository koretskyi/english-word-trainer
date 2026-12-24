# English Word Trainer

A local language-learning application built with React, Vite and FastAPI.

## Run locally

### Requirements

- Node.js 22+ and Python 3.12.
- [FFmpeg](https://ffmpeg.org/) available in `PATH` (needed for speech transcription).

### Windows

Run `START_APP.bat`. It checks the tools above, installs dependencies, starts the backend on port 8001 and then starts the frontend.

### Manual start

In the project root:

```bash
npm install
python -m pip install -r backend/requirements.txt
```

Terminal 1 (backend):

```bash
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8001
```

Terminal 2 (frontend, project root):

```bash
npm run dev
```

Open `http://localhost:5173`. The Vite development server proxies `/api` requests to `http://127.0.0.1:8001`. To check the backend, open `http://127.0.0.1:8001/health`.

### Optional features

- **Speech recognition:** the Whisper model is downloaded on first use, so the first request needs internet access and takes longer.
- **Word images:** create `.env.local` in the project root with `PIXABAY_API_KEY=your_key` (on Windows you can run `SETUP_PIXABAY_KEY.bat`). Never commit the key.
- **Icelandic voice:** put the Piper model `is_IS-salka-medium.onnx` and its `.onnx.json` config in `backend/models/`.
- **YouTube subtitles:** need internet access; `yt-dlp` uses the installed Node.js.

## Documentation

The `docs/` directory contains the maintained engineering documentation:

- [System diagrams — editable Draw.io](./docs/SYSTEM_DIAGRAMS.drawio)
- [Test Plan](./docs/TEST_PLAN.pdf) ([Markdown](./docs/TEST_PLAN.md))
- [Test Strategy](./docs/TEST_STRATEGY.pdf) ([Markdown](./docs/TEST_STRATEGY.md))
- [API Reference](./docs/API_REFERENCE.pdf) ([Markdown](./docs/API_REFERENCE.md))
- [Test Cases](./docs/TEST_CASES.pdf) ([Markdown](./docs/TEST_CASES.md))
- [Application Components](./docs/COMPONENT_OVERVIEW.pdf) ([Markdown](./docs/COMPONENT_OVERVIEW.md))

Open the Draw.io file with [diagrams.net](https://app.diagrams.net/).

## Current implementation

- Frontend: React 19 single-page application built with Vite 6.
- Backend: local FastAPI service for speech transcription, Icelandic text-to-speech, YouTube subtitle retrieval and Pixabay word-image lookup.
- Persistence: learning progress, sentence edits, video library/completion state and preferences are stored in browser `localStorage`; downloaded word images and their manifest are stored locally.
- Study languages covered by the current grammar/assessment data tests: English, Icelandic, German and French.
- CEFR course levels: A1–C1.

Authentication, cloud database synchronization, RabbitMQ and production deployment are not part of the current MVP.

## Quality assurance status

The repository currently has a Node built-in test suite at `tests/grammar-content.test.js`. It validates localized grammar and assessment content. It is not a browser E2E or API integration suite.

Cypress is not currently a dependency of this repository. The separate `cypressPlayground` practice project is not part of EWT and must not be treated as EWT test coverage. The Test Strategy documents the recommended Cypress integration and API test layers as planned work.
