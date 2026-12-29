# AI Workflow — English Word Trainer

This file is the shared working context for AI assistants contributing to this repository. Read it before reviewing or changing code. Keep it updated when architecture, workflow, or project decisions change.

## Project

- Repository: `koretskyi/english-word-trainer`
- Active development branch: `feature/audition-mode`
- Frontend: React + Vite, JavaScript (not TypeScript).
- Backend: FastAPI (Python).
- Frontend dev server: Vite on port 5173; API proxy targets FastAPI at `127.0.0.1:8001`.
- Backend is normally started from `backend` with:
  `.\venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8001`

## Important project-specific rules

1. **Do not edit `styles.css` unless the user explicitly asks.** The stylesheet is large and has accumulated duplicate selectors and `!important` rules. Avoid CSS changes during ordinary feature work and refactoring.
2. Inspect the actual import/use path before editing a component. `StudyPage` and `AdminPage` have previously been declared and used inside `src/App.jsx`; similarly named files under `src/pages/` may not be the active implementation. Verify current code rather than assuming this remains true.
3. Make the smallest safe change that solves the requested problem. Do not perform broad rewrites, unrelated cleanup, formatting churn, or speculative refactoring.
4. Preserve existing behavior and multilingual support. The interface supports Russian, Ukrainian, English, Icelandic, German, and French. Study languages include English, Icelandic, German, and French.
5. For user-facing translations, follow the selected interface language. Keep example sentences in the language being studied where that is the intended learning behavior.
6. Check local storage compatibility before changing persisted data or the key `english-word-trainer-v1`. Consider existing users' saved data and migrations.
7. Do not invent test/build results. State exactly which commands were actually run and whether they passed.

## Current technical context

- Frontend source is primarily under `src/`; backend entry point is `backend/main.py`.
- The backend uses FastAPI and faster-whisper; Icelandic text-to-speech uses Piper assets under `backend/models/`.
- The frontend has Cypress-related learning/playground work, but the repository's unit tests use Node's built-in `node:test` and `node:assert` (not Jest or Mocha).
- Existing unit-test files include:
  - `tests/learningScheduler.test.js`
  - `tests/sentenceState.test.js`
  - `tests/plurals.test.js`
  - `tests/grammarTheory.test.js`
- Utility modules include `src/utils/learningScheduler.js` and `src/utils/sentenceState.js`.
- Verify current package scripts before recommending a test command. Do not assume an `npm test` script exists.

## Required workflow for AI-assisted changes

### GPT-6 implementation

- Understand the request and inspect the current branch and relevant files before editing.
- Explain the intended scope briefly.
- Change only files needed for the task.
- Do not merge into `main`.
- Prefer preparing changes on a feature branch / Pull Request for review.

### Claude Code review

Claude is the independent reviewer, not an unquestioned authority. Review the Pull Request diff and relevant surrounding code. Look for:

- correctness bugs and regressions;
- edge cases and error handling;
- duplicated or unnecessarily complex logic;
- React state/effect and lifecycle problems;
- API contract and frontend/backend compatibility;
- localization coverage across all supported interface languages;
- accessibility and user-facing text issues;
- missing or inadequate tests;
- security and privacy issues.

Claude should first report findings with severity, file/line references, reasoning, and suggested fixes. **Do not automatically rewrite files or apply broad refactors.** Make changes only when explicitly requested/authorized, and keep them scoped to the task.

### Human approval and delivery

- The user reviews the final diff and the review findings.
- Run the relevant tests and build when possible; report exact commands and results.
- The user decides when to push, create/update a PR, and merge it.
- Never merge a PR, push to `main`, or delete branches without the user's explicit instruction.

## Pull Request expectations

A PR should describe:
1. What changed.
2. Why it changed.
3. Which files / areas were affected.
4. Tests and build commands actually run, with results.
5. Known limitations or follow-up work.

Keep PRs focused. A review comment is a finding to evaluate, not automatically a required code change.

## Keeping this document accurate

Update this file when a lasting project decision, architecture detail, test command, or workflow rule changes. Do not turn it into a chronological chat transcript; keep durable project context only.
