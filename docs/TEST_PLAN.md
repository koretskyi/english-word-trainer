# Test Plan

Functional scope | Preconditions, data, scenario catalogue and execution guidance

## Document control and scope

This plan defines functional, integration and regression testing for the current English Word Trainer MVP. It is tied to the implementation on branch feature/audition-mode; update it when application behavior, routes, storage contracts or dependencies change.

### In scope

- Application startup and visible navigation; interface-language and study-language settings.
- Vocabulary cards, CEFR level selection, answer validation, retry/next/previous navigation, progress and review scheduling.
- Audition sentence listening/speaking, masking, audio playback, microphone recording and sentence progress.
- Grammar theory/practice and the full assessment.
- Video library, YouTube player, subtitle retrieval, time-range selection and completion tracking.
- Admin sentence creation/editing/deletion and persistence of content overrides.
- Browser localStorage persistence and local FastAPI integrations.

### Out of scope

- Authentication, roles, cloud database/synchronization, RabbitMQ and production deployment; these are not present in the current MVP.
- Automated Cypress E2E and automated pytest API suites until they are integrated into the EWT repository.

## Test setup and preconditions

- Use Node.js 22+ as recommended in README; install dependencies with npm install.
- Start FastAPI on 127.0.0.1:8001 using the project Python environment; start Vite using npm run dev on port 5173.
- Open the application at http://localhost:5173. Confirm GET /health returns status=ok before API-dependent scenarios.
- FFmpeg and faster-whisper are required for real transcription. Piper package/model is required for Icelandic TTS. yt-dlp plus Node runtime are required for YouTube subtitles. PIXABAY_API_KEY is required for live image lookup.
- Use a clean browser profile for first-run tests. Use a separate retained profile for persistence tests.

## Test data

| Data group | Suggested data |
|---|---|
| Languages | Interface: ru, uk, en, is, de, fr. Study: en, is, de, fr. |
| Levels | A1, A2, B1, B2, C1. |
| Vocabulary | One known card, one unknown card, one review-stage card per test language. |
| Admin sentence | Valid one-word target; exactly one {word} placeholder; optional reveal positions. |
| Video | Valid public YouTube URL with English captions; invalid host; valid URL with no captions; short and long time ranges. |
| API payloads | Empty audio, valid recorded audio, unsupported language header, blank/overlong TTS text, invalid YouTube host, missing Pixabay key. |

## Functional scenario catalogue

### EWT-001 — First launch and language settings | P0

**Steps:** Open start URL; verify shell renders; change interface language; change study language independently; confirm the selected course language is reflected in the learning workspace.

**Expected:** App loads without fatal error; both settings work independently; user reaches the app through visible controls.

### EWT-002 — Vocabulary card rendering | P0

**Steps:** Open Words/Study from main navigation; select each CEFR level; inspect card prompt, target gap, level and card position.

**Expected:** Card content matches selected level; controls and text render; no blank card for available content.

### EWT-003 — Correct and incorrect answer | P0

**Steps:** Submit a correct answer; repeat with an incorrect answer; inspect feedback and correct answer display; retry.

**Expected:** Correctness is accurate; incorrect answer shows expected word; retry clears input and restores editable state.

### EWT-004 — Previous/next card boundaries | P1

**Steps:** Use Next through cards; attempt Next on final card; use Previous; attempt Previous on first card.

**Expected:** Navigation changes card within bounds; boundary controls are disabled or otherwise prevent invalid movement.

### EWT-005 — Progress persistence | P0

**Steps:** Complete answers; reload browser; reopen same study language and level; inspect progress and known/review state.

**Expected:** Persisted values survive reload; no unrelated course data is modified.

### EWT-006 — Study-language isolation | P0

**Steps:** Create progress in English; switch to Icelandic; create different progress; switch back and compare both courses.

**Expected:** Each course retains its own data; English progress is not copied into non-English courses.

### EWT-007 — Review scheduling | P1

**Steps:** Answer a card incorrectly; inspect review stage/due position; answer review correctly across stages.

**Expected:** Review state follows configured intervals [5, 10, 20, 40, 80, 160]; due items are prioritized as implemented.

### EWT-008 — Audition sentence and mask | P0

**Steps:** Open Audition through navigation; select a level; inspect sentence-language text and masked words; enter the sentence.

**Expected:** Sentence and target use selected study language; mask positions and typed answer are coherent.

### EWT-009 — Audition audio playback | P1

**Steps:** Enable sound; play a sentence for English and Icelandic; repeat with sound disabled.

**Expected:** Audio uses the selected study language where supported; disabled sound prevents playback.

### EWT-010 — Microphone permission and transcription | P1

**Steps:** Grant microphone permission; record a response; submit; repeat after denying permission.

**Expected:** Successful capture produces transcription/feedback; denied permission is handled without app crash and user receives a usable state.

### EWT-011 — Grammar theory and practice | P1

**Steps:** Open Grammar; switch Practice/Theory; inspect three simple-tense topics and practice questions in en/is/de/fr.

**Expected:** Localized content is present; controls and answer feedback behave correctly.

### EWT-012 — Full assessment composition | P0

**Steps:** Open full assessment from the visible app flow; inspect all sections and complete a run.

**Expected:** Assessment contains 40 questions: 20 vocabulary, 10 grammar, 5 reading, 5 listening.

### EWT-013 — Video URL validation | P1

**Steps:** Enter supported youtube.com and youtu.be URLs; try unsupported host, malformed ID and non-HTTP scheme.

**Expected:** Supported URLs are parsed; invalid URLs produce a clear validation state.

### EWT-014 — Subtitle retrieval and time filtering | P1

**Steps:** Request English subtitles for a valid video; use default range, custom range and end-before-start range.

**Expected:** Valid request returns sentence cues; time filter includes overlapping cues; invalid interval is rejected.

### EWT-015 — Video completion persistence | P2

**Steps:** Complete a video exercise; reload; switch study language and return.

**Expected:** Completion persists for the current course and does not leak into another course.

### EWT-016 — Admin sentence validation | P1

**Steps:** Submit blank fields, multiword target, missing/duplicate {word}, malformed reveal positions and valid record.

**Expected:** Invalid records are rejected with feedback; valid record is saved.

### EWT-017 — Admin edit/delete persistence | P1

**Steps:** Edit built-in sentence; reload; delete it with confirmation; create custom sentence; reload.

**Expected:** Overrides, deletion and user-created records persist as intended.

### EWT-018 — Image lookup fallback | P2

**Steps:** Load a card with a valid Pixabay key; test missing key/no results/provider failure.

**Expected:** Successful image metadata is consumed; failure produces a non-blocking placeholder/error state.

### EWT-019 — Malformed localStorage | P2

**Steps:** Seed invalid JSON for course progress and sentence state; reload app.

**Expected:** App falls back safely and does not crash; console diagnostics are acceptable.

### EWT-020 — Responsive and keyboard usability | P2

**Steps:** Exercise core flows at desktop and narrow viewport; use Tab/Enter/Space and inspect focus/feedback.

**Expected:** No critical clipping or inaccessible core action; focus and status feedback remain perceivable.

## Execution and defect handling

- Run npm test and npm run build before functional regression. Record commit SHA, browser, Node/Python versions and backend health result.
- For each failure, capture scenario ID, exact steps, selected interface/study languages, CEFR level, expected/actual result, console/network evidence and relevant localStorage state (remove personal data).
- Classify severity by user impact: P0 data loss/core journey blocked; P1 major feature/integration failure; P2 limited feature or usability defect; P3 cosmetic/minor.
- Re-run the failed scenario and related regression cases after a fix. Verify persistence and language isolation whenever a data-flow defect is changed.

## Automation status caveat

The current repository has a Node built-in test suite for grammar and assessment content only. This plan describes additional functional scenarios; it does not claim that they are already automated. Cypress and pytest coverage must be marked implemented only after their suites are added to EWT and executed.
