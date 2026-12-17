# Test strategy

## 1. Goals

The test strategy focuses on protecting learning logic, language isolation, API integrations and the local-first data model. It separates tests that can run deterministically from tests that depend on microphone hardware, local ML models or third-party services.

## 2. Existing automated test setup

The root `package.json` defines:

```json
{
  "scripts": {
    "test": "node --test",
    "build": "vite build"
  }
}
```

An existing test file is `tests/grammar-content.test.js`. The current test command is:

```bash
npm test
```

The frontend production build can be checked with:

```bash
npm run build
```

The inspected repository has a Node built-in test runner setup. No dedicated Cypress, Playwright, pytest or CI workflow was identified in the inspected branch.

## 3. Test levels

| Level | Scope | Suggested tooling | Current status |
|---|---|---|---|
| Unit | Pure learning logic, validation, language helpers | Node test runner | Partially present |
| Component | React UI behavior and feedback states | React Testing Library + Vitest | Not identified |
| API integration | FastAPI routes and error handling | pytest + FastAPI TestClient | Not identified |
| E2E | Learner workflows in browser | Cypress | Planned |
| Performance | API response time and concurrency | k6 | Planned |
| CI | Automated tests on pushes / pull requests | GitHub Actions | Not identified |

## 4. High-priority functional coverage

### Learning and persistence
- A correct answer updates the expected learning state.
- A wrong answer schedules review according to the configured intervals.
- Progress is restored after reload.
- English, Icelandic, German and French course state remains isolated.
- Editing or deleting a user-visible card does not corrupt bundled course data.
- Legacy English localStorage keys remain readable.

### Language settings
- Interface language changes UI text without changing the selected study course.
- Study language selects the matching course dataset.
- Switching courses does not leak temporary page state or answers.
- Supported language values are handled consistently by the UI and API.

### Speech recognition
- Empty audio returns 400.
- Invalid/unsupported audio returns 422.
- Very short audio is rejected.
- Word mode returns `is_correct` and `edit_distance`.
- Sentence mode returns the full recognized sentence and null correctness fields.
- Model and language headers are respected; unsupported values fall back safely.
- Missing FFmpeg and model-load failures return service errors.

### Icelandic TTS
- Empty text returns 400.
- Text over 1000 characters returns 413.
- Missing Salka model returns 503.
- A valid request returns `audio/wav`.
- Concurrent requests do not corrupt the generated audio (the voice synthesis lock is exercised).

### YouTube subtitles
- Supported YouTube URLs are accepted.
- Non-YouTube hosts and non-HTTP schemes are rejected.
- Invalid time ranges return 400.
- Missing subtitles and empty selected ranges return 404.
- Rolling captions are normalized without duplicating overlapping words.

### Pixabay images
- Existing manifest entries with valid local files are reused.
- Missing API key returns 503.
- Empty search input returns 400.
- No search results return 404.
- API/download failures return 502.
- A shared `imageKey` reuses one concept image across translated cards.
- Forced refresh bypasses the existing image entry.

## 5. Test data and environment

- Use synthetic or short non-sensitive audio samples.
- Keep real API keys in local environment variables or ignored `.env.local`; never commit them.
- Use a dedicated test directory or temporary filesystem for image tests.
- Mock Pixabay and yt-dlp interactions in automated tests; keep a small number of manual smoke tests for real integrations.
- Do not make automated tests depend on downloading a large Whisper model on every run.
- Tests must not rely on a user's real localStorage. Use isolated browser contexts or explicitly reset test storage.

## 6. Recommended execution order

1. Run `npm test` and `npm run build` after frontend/data changes.
2. Add deterministic unit tests for SRS calculations, course storage keys and content validation.
3. Add pytest tests for FastAPI request validation and error paths, mocking FFmpeg, Whisper, Piper, Pixabay and yt-dlp boundaries.
4. Add Cypress E2E tests for core learner journeys: open course, answer word, switch language, reload and verify progress.
5. Add API E2E coverage for `/health`, transcription and image/TTS flows using controlled test fixtures.
6. Add k6 performance checks only after a stable test environment exists. Begin with a low virtual-user count and non-billable local endpoints.

## 7. Risks and non-goals

- The current app is local-first and has no account isolation. Multi-user authorization tests become relevant only after authentication and server-side persistence are implemented.
- Whisper is CPU-intensive; concurrency tests should be deliberately bounded on a developer machine.
- Pixabay and YouTube are external dependencies and can rate-limit or change behavior.
- Do not run load tests against production or third-party endpoints without explicit permission and a safe test plan.
