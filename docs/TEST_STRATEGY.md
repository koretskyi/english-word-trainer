# Test Strategy

Quality objectives | Test layers, environments, risk priorities and exit criteria

## Purpose

The strategy defines how quality should be evaluated for the current local MVP and how coverage can grow without overstating what is already automated. It separates existing checks from proposed automation and environment-dependent manual testing.

## Current baseline (verified)

| Area | Current state | What this means |
|---|---|---|
| Frontend | React 19.1.1 + Vite 6.3.5. | npm run build validates the production bundle; Vite is the dev server, not the test runner. |
| Automated tests | Node built-in test runner; tests/grammar-content.test.js. | npm test checks grammar and assessment content structure for en/is/de/fr. |
| Backend | FastAPI in backend/main.py. | No dedicated pytest/API test suite is present in package.json baseline. |
| Browser E2E | Cypress is not a dependency in EWT. | The separate cypressPlayground project is practice-only and is not EWT coverage. |
| Persistence | Browser localStorage and local downloaded image assets. | Use isolated browser profiles and explicit cleanup for repeatable tests. |

## Quality objectives

- Protect the core learning journey from initial launch through language selection, vocabulary study, answer feedback and progress persistence.
- Protect language isolation: interface language changes must not silently change the study language; course progress and course-specific content must not bleed between en/is/de/fr.
- Validate API request/response contracts and failure handling for speech, TTS, subtitles and image lookup.
- Keep documentation and test claims aligned with the actual source tree and current automation baseline.

## Recommended test layers

### 1. Static and build checks

- npm test — run the existing Node tests. Extend data tests when course or assessment content changes.
- npm run build — verify that Vite can compile and bundle the frontend.

### 2. Component and utility tests (planned)

- Add focused tests for pure functions and state transformations: courseStorageKey, progress read/write/migration, review scheduling, answer normalization, timestamp parsing and YouTube URL validation.
- Prefer deterministic inputs and no browser/network dependency. Mock localStorage only for utility tests that require it.

### 3. Backend API tests (planned)

- Use pytest with FastAPI TestClient or HTTPX. Assert status codes, response schema, validation boundaries and error mapping.
- Mock external boundaries: Whisper model calls, subprocess/FFmpeg, Piper model loading/synthesis, yt-dlp execution and Pixabay HTTP/download behavior.
- Keep live-provider tests opt-in; never make the default test suite depend on network access, API keys or large ML model downloads.

### 4. Browser E2E with Cypress (planned, not yet integrated)

- Add Cypress to the EWT package.json and define explicit scripts before reporting EWT Cypress coverage.
- Start at http://localhost:5173 and navigate using visible UI controls. Do not start tests at deep links.
- Use the Vite /api proxy and a separately started FastAPI service for API-dependent journeys. Check GET /health before running those tests.
- Introduce stable data-testid hooks only where accessible roles/labels are insufficient; do not invent selectors before inspecting the rendered UI.

### 5. Manual exploratory testing

- Real microphone permission prompts, device selection, recording lifecycle, browser speech recognition and recognition quality.
- Browser speech synthesis and Icelandic Piper output, including missing model/package scenarios.
- Responsive layouts, keyboard/focus behavior, browser refresh/reopen, localStorage quota/parse failures and interrupted network requests.

## Environment matrix

| Dimension | Coverage |
|---|---|
| Study language | English, Icelandic, German and French (en/is/de/fr). |
| Interface language | Russian, Ukrainian, English, Icelandic, German and French (ru/uk/en/is/de/fr). |
| Course level | A1, A2, B1, B2 and C1. |
| Browser | At minimum current Chromium-based browser; add Firefox/WebKit when supported and available. |
| Backend integrations | Mocked by default; live FFmpeg/Whisper, Piper, yt-dlp and Pixabay only in opt-in local runs. |
| Storage | Fresh profile, existing profile, malformed stored JSON and quota/unavailable storage cases. |

## Risk-based priorities

| Priority | Risk | Coverage focus |
|---|---|---|
| P0 | Learning progress loss or cross-language data contamination. | Progress persistence, migration, course key isolation, language switching. |
| P0 | Core study flow blocked. | Initial launch, language selection, card rendering, answer submission, navigation. |
| P1 | Speech integrations fail or mislead users. | API contracts, permission denial, empty/short audio, provider/model unavailable. |
| P1 | Content/assessment invalid. | Grammar data integrity, 40-question assessment composition and localized content. |
| P2 | Video/admin edge cases. | YouTube URL/time validation, subtitles, custom sentence CRUD, delete confirmation. |
| P2 | Visual/usability regressions. | Responsive layout, keyboard use, focus, accessible feedback. |

## Entry and exit criteria

- Entry: correct branch checked out; dependencies installed; frontend and backend configuration documented; test data isolated; required local services started for the selected test layer.
- Exit for a release candidate: npm test passes; npm run build succeeds; all P0 tests pass; P1 failures are triaged; no known critical data-loss or cross-language isolation defect remains.
- Automation reporting: report existing Node tests as current coverage; report Cypress and API tests as planned until they are implemented and run in this repository.

## Known limitations

This strategy does not claim production readiness, hosted-service security, cloud synchronization, multi-user behavior or full cross-browser coverage. These capabilities are outside the current MVP implementation.
