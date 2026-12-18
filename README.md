# English Word Trainer

A local language-learning application built with React, Vite and FastAPI.

## Run locally

1. Install Node.js 22+ and Python 3.12.
2. Install frontend dependencies: `npm install`.
3. Start the FastAPI backend from `backend/` using the project's Python environment.
4. Start the frontend: `npm run dev`.
5. Open `http://localhost:5173`.

The Vite development server uses port 5173 and proxies `/api` requests to `http://127.0.0.1:8001`.

## Documentation

The `docs/` directory contains the maintained engineering documentation:

- [System diagrams — editable Draw.io](./docs/SYSTEM_DIAGRAMS.drawio)
- [Test Plan](./docs/TEST_PLAN.pdf)
- [Test Strategy](./docs/TEST_STRATEGY.pdf)
- [API Reference](./docs/API_REFERENCE.pdf)
- [Application Components](./docs/COMPONENT_OVERVIEW.pdf)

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
