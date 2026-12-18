# English Word Trainer

A local language-learning application built with React, Vite and FastAPI.

## Run locally

1. Install Node.js 22+ and Python 3.12.
2. Install frontend dependencies with `npm install`.
3. Start the backend from `backend/` using the project virtual environment.
4. Start the frontend with `npm run dev`.
5. Open `http://localhost:5173`.

## Documentation

Technical documentation is maintained as editable Draw.io diagrams and PDF documents.

- [System diagrams — 6 pages](./docs/SYSTEM_DIAGRAMS.drawio)
- [Test Plan](./docs/TEST_PLAN.pdf)
- [Test Strategy](./docs/TEST_STRATEGY.pdf)
- [API Reference](./docs/API_REFERENCE.pdf)
- [Application Components](./docs/COMPONENT_OVERVIEW.pdf)

Open the Draw.io file with [diagrams.net](https://app.diagrams.net/).

## Current implementation

The frontend is a React single-page application. The local FastAPI service provides speech transcription, Icelandic text-to-speech, YouTube subtitle retrieval and word-image lookup. Learning progress and preferences are stored in browser localStorage.

Authentication, cloud database storage, RabbitMQ and production deployment are not part of the current implementation.
