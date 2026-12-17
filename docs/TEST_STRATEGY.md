# Test Strategy

## 1. Quality objectives

The test strategy aims to verify that English Word Trainer:
- presents the correct learning content for the selected study language;
- saves and restores progress reliably;
- evaluates typed and spoken answers consistently;
- handles microphone, audio and external-service failures gracefully;
- keeps language-specific data isolated;
- builds and runs reliably on the supported local Windows setup.

## 2. Test levels

### Static and content checks
- Validate course data and localized grammar content.
- Check required fields, supported language codes and question counts.
- Run the existing Node.js test suite.

### Unit tests
Target pure helpers and isolated logic:
- course progress parsing and migration;
- language validation and language-specific keys;
- answer normalization and word comparison;
- subtitle timestamp parsing and VTT normalization;
- image cache-key and manifest behavior.

### API tests
Use FastAPI test clients or HTTP requests against a controlled local backend:
- status codes and response shapes;
- request validation;
- missing dependencies and missing API keys;
- invalid audio, URLs and time ranges;
- successful and failed external-service interactions using mocks.

### UI / end-to-end tests
Use Cypress after the learning course setup is completed:
- navigation between learning sections;
- interface/study language selection;
- card interaction and answer feedback;
- persistence after reload;
- assessment completion and results;
- video and audition workflows with network/media dependencies stubbed where possible.

### Manual exploratory tests
Required for browser microphone permissions, real audio quality, real YouTube subtitle availability and real Pixabay behavior.

## 3. Test types

- Functional testing
- Regression testing
- Integration testing
- API testing
- UI and end-to-end testing
- Compatibility testing (supported desktop browsers)
- Negative and error-handling testing
- Basic performance checks for local speech processing and UI responsiveness
- Accessibility checks for keyboard use, labels, focus and feedback announcements

## 4. Test data

Use dedicated test browser profiles and synthetic learner data. Do not use personal learning progress as disposable test data.

Test languages:
- Interface: Russian, Ukrainian, English, Icelandic, German and French.
- Study: English, Icelandic, German and French.

Use short, controlled audio samples for speech tests. Keep real external-service tests separate from deterministic automated tests.

## 5. Environments

| Environment | Purpose |
|---|---|
| Local frontend + backend | Main functional and integration testing |
| Frontend with mocked API | Deterministic UI tests |
| FastAPI test client | API validation and error-path tests |
| Browser test profile | localStorage and migration testing |

Required local dependencies for full backend testing: Python dependencies, FFmpeg, model files for Whisper, Piper voice files for Icelandic TTS, yt-dlp and a valid Pixabay API key for live image search.

## 6. Automation approach

Current repository automation:
- `npm test` runs Node's built-in test runner.
- Existing test file: `tests/grammar-content.test.js`.
- `npm run build` verifies the production frontend build.

Cypress is the planned browser automation framework. Cypress tests must be added only after the course setup is ready; do not claim that Cypress is already configured.

Recommended future API automation: pytest + FastAPI TestClient. Use mocks for external network calls and model loading.

## 7. Risk-based priorities

| Priority | Area | Reason |
|---|---|---|
| P0 | Startup, progress persistence, course/language isolation | Data loss or wrong course data undermines the core app |
| P1 | Core study cards, audition, speech API, assessments | Main learner workflows |
| P1 | API validation and dependency failures | Backend-dependent features must fail predictably |
| P2 | Video subtitles, images, TTS edge cases | External services and local models introduce variability |
| P2 | Responsive layout, accessibility, browser compatibility | Usability and compatibility |
| P3 | Performance/load testing | Useful after stable functional coverage |

## 8. Defect severity

- **Critical:** application cannot start, widespread data loss/corruption, or a core feature is unusable for all users.
- **High:** a major feature or study language is unusable; progress is incorrectly overwritten or mixed between languages.
- **Medium:** feature works with a workaround; isolated functional or UI defect.
- **Low:** cosmetic issue, minor layout inconsistency or non-blocking text issue.

## 9. Entry and exit criteria

**Entry:** target branch is checked out; dependencies are installed; the test environment is known; required local services are available for the tests being run.

**Exit:** all P0 tests pass; no open Critical defects; High defects are resolved or explicitly accepted; test results and known limitations are recorded.
