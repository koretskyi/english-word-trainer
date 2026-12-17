# Test Plan — English Word Trainer

## 1. Document control

| Field | Value |
|---|---|
| Product | English Word Trainer |
| Test type | Functional, integration, API, regression and exploratory |
| Target environment | Local Windows desktop |
| Frontend | React + Vite |
| Backend | FastAPI |
| Status | Initial baseline test plan; update as features and automation evolve |

## 2. Objectives

Verify that learners can select languages, study vocabulary, practice listening and speaking, use video subtitles, learn grammar, complete assessments and retain progress after reload.

Verify that frontend/backend integration and local dependencies behave correctly, including expected error handling when microphone access, FFmpeg, Whisper, Piper, yt-dlp, Pixabay or YouTube are unavailable.

## 3. Scope

### In scope

1. Application startup and shutdown.
2. Interface language and study language selection.
3. Study cards and vocabulary content.
4. Audition cards, typed answers, microphone capture and speech recognition.
5. Audio playback and Icelandic Piper TTS.
6. Video learning and YouTube subtitle retrieval.
7. Grammar theory, practice and assessments.
8. Vocabulary test and final assessment results.
9. localStorage persistence, reload behavior and language isolation.
10. Image lookup, local image cache and reuse across translated cards.
11. Admin page behavior as currently implemented.
12. API validation, status codes and dependency failures.
13. Build and existing automated content tests.

### Out of scope (current version)

- Authentication and authorization.
- Multi-user behavior and role permissions.
- Cloud database, Supabase or PostgreSQL.
- Cross-device synchronization.
- RabbitMQ/background job architecture.
- Production deployment, Docker and CI/CD.
- PUT/PATCH/DELETE API behavior (these endpoints are not currently implemented).
- Formal high-volume load testing.

## 4. Test environment

| Component | Requirement |
|---|---|
| OS | Windows 10/11 |
| Browser | Current Chrome; additional Chromium/Firefox checks where supported |
| Node.js | 18+ (22 recommended by project setup) |
| Python | 3.12 |
| Frontend | `http://localhost:5173` |
| Backend | `http://127.0.0.1:8001` |
| Audio conversion | FFmpeg available in PATH |
| Speech recognition | faster-whisper model available locally |
| Icelandic TTS | Piper package and Salka model files installed |
| Video subtitles | yt-dlp and internet access |
| Images | Pixabay API key configured in backend environment |

Not every test requires every dependency. UI tests should stub external services where possible; live integration tests should be clearly identified.

## 5. Test data

- Interface languages: `ru`, `uk`, `en`, `is`, `de`, `fr`.
- Study languages: `en`, `is`, `de`, `fr`.
- Use a clean browser profile for first-run tests.
- Use a separate profile with existing progress for persistence and migration tests.
- Use valid and invalid YouTube URLs, plus videos with and without English subtitles.
- Use short, clear speech recordings in each supported study language.
- Use a test Pixabay key; never commit it to the repository.

## 6. Test scenarios

### A. Startup and navigation

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| APP-001 | P0 | Start the application using the documented startup script | Backend and frontend start; app opens at port 5173 |
| APP-002 | P0 | Open the frontend while backend is running | Main interface loads without fatal runtime errors |
| APP-003 | P1 | Open the frontend while backend is stopped | Frontend remains usable; backend-dependent actions show a controlled error |
| APP-004 | P1 | Navigate through all main sections | Correct page opens; no broken navigation or blank screen |
| APP-005 | P1 | Refresh the page on a supported route/state | Application initializes without losing persisted progress |

### B. Language selection

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| LANG-001 | P0 | Select each interface language | UI labels change to the selected interface language |
| LANG-002 | P0 | Select each study language | Course content and learning state correspond to the selected study language |
| LANG-003 | P0 | Combine Russian interface with Icelandic study language | Instructions are Russian; target content remains Icelandic |
| LANG-004 | P0 | Switch from one study language to another | Progress and content do not leak between languages |
| LANG-005 | P1 | Reload after changing language settings | Saved language preferences are restored where implemented |
| LANG-006 | P1 | Use an unsupported language code in stored data | App falls back safely and does not crash |

### C. Study cards and learning progress

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| STUDY-001 | P0 | Open a course with no saved progress | Initial course content is displayed |
| STUDY-002 | P0 | Complete a card/action that updates progress | UI reflects the new state and progress is saved |
| STUDY-003 | P0 | Reload after progress has been saved | Previously saved progress is restored |
| STUDY-004 | P0 | Study two different languages and switch between them | Each language retains its own progress |
| STUDY-005 | P1 | Enter an incorrect answer | Incorrect answer feedback is shown according to the card flow |
| STUDY-006 | P1 | Enter a correct answer | Correct feedback is shown and the learning state advances |
| STUDY-007 | P1 | Clear or corrupt a test storage record | App recovers safely using defaults; no uncaught parsing error |
| STUDY-008 | P1 | Open the same concept in different study languages | Shared concept image can be reused rather than fetched again |

### D. Audition and typed answers

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| AUD-001 | P0 | Open Audition for each study language | Correct language-specific card and sentence are displayed |
| AUD-002 | P0 | Start a card with automatic speech enabled | Target sentence/word is spoken using the configured voice path |
| AUD-003 | P1 | Disable automatic speech | Audio does not start automatically |
| AUD-004 | P0 | Submit the exact target word by keyboard | Answer is accepted and correct feedback is displayed |
| AUD-005 | P0 | Submit a wrong word | Wrong and correct answers are clearly distinguished |
| AUD-006 | P1 | Submit an answer with case or surrounding whitespace differences | Normalization follows the intended matching rules |
| AUD-007 | P1 | Use letter-gap input and attempt to type into a locked/revealed position | Input follows the card's letter-position rules |
| AUD-008 | P1 | Choose “I don't know” / retry flow | Correct answer is revealed and the retry interaction behaves as specified |

### E. Microphone and speech recognition API

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| MIC-001 | P0 | Grant microphone permission and record a clear target word | Browser records audio and sends it to the API |
| MIC-002 | P0 | Speak the correct target word in word mode | API returns recognized text and `is_correct: true` when recognition matches |
| MIC-003 | P1 | Speak a different word | API returns a non-matching result |
| MIC-004 | P1 | Record a full sentence in sentence mode | API returns the recognized sentence; backend correctness is null |
| MIC-005 | P1 | Deny microphone permission | UI displays a useful permission error and remains usable |
| MIC-006 | P1 | Send an empty audio body to the API | API returns HTTP 400 |
| MIC-007 | P1 | Send malformed/unsupported audio | API returns a controlled 422 response |
| MIC-008 | P1 | Run transcription without FFmpeg | API returns a controlled 503 response |
| MIC-009 | P1 | Run transcription without a loadable Whisper model | API returns a controlled 503 response |
| MIC-010 | P2 | Send an extremely short recording | API rejects it with HTTP 422 |

### F. Icelandic TTS

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| TTS-001 | P1 | Send valid Icelandic text to `POST /api/tts/is` | API returns a playable WAV stream |
| TTS-002 | P1 | Send empty text | API returns HTTP 400 |
| TTS-003 | P1 | Send text longer than 1000 characters | API returns HTTP 413 |
| TTS-004 | P1 | Remove or make the Piper voice model unavailable | API returns HTTP 503 with a controlled error |
| TTS-005 | P1 | Play returned audio in the browser | Audio plays and the UI remains responsive |

### G. Video and YouTube subtitles

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| VIDEO-001 | P1 | Open a valid YouTube video | Video playback is available in the browser |
| VIDEO-002 | P1 | Request subtitles for a video with English subtitles | API returns normalized cues with start, end and text |
| VIDEO-003 | P1 | Request subtitles for a non-YouTube URL | API returns HTTP 400 |
| VIDEO-004 | P1 | Request subtitles for a video without English subtitles | API returns a controlled not-found response |
| VIDEO-005 | P1 | Set an end time earlier than the start time | API returns HTTP 400 |
| VIDEO-006 | P2 | Select a time range with no subtitle cues | API returns HTTP 404 |
| VIDEO-007 | P1 | Reload video learning after saving progress | Saved video progress is restored where implemented |

### H. Images and Pixabay cache

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| IMG-001 | P1 | Open a card with an existing local image | Image loads locally; Pixabay is not called |
| IMG-002 | P1 | Open a card without a cached image and with a valid API key | Backend finds and saves an image; response contains a local path |
| IMG-003 | P1 | Open the same card again | Cached image is returned without another external search |
| IMG-004 | P1 | Open a translated version with the same concept key | Existing concept image is reused |
| IMG-005 | P1 | Call image endpoint without an API key and without a cache hit | API returns HTTP 503 |
| IMG-006 | P2 | Pixabay returns no results | API returns HTTP 404 |
| IMG-007 | P2 | Pixabay download fails or returns invalid content | API returns a controlled HTTP 502 response |
| IMG-008 | P2 | Force-refresh an image | Cache is bypassed and a fresh search is attempted |

### I. Grammar and assessments

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| GRAM-001 | P0 | Open grammar content in each study language | Correct localized grammar theory is displayed |
| GRAM-002 | P0 | Complete grammar practice | Answer feedback and explanations are displayed |
| GRAM-003 | P1 | Select an incorrect practice answer | Incorrect state and correct answer are shown |
| TEST-001 | P0 | Start the full assessment | Expected question sections load for the selected study language |
| TEST-002 | P0 | Answer all assessment questions | Submission becomes available when required answers are completed |
| TEST-003 | P1 | Finish the assessment | Score/result summary is displayed |
| TEST-004 | P1 | Review incorrect answers | User can identify incorrect responses and correct answers |
| TEST-005 | P1 | Restart the vocabulary test | A new randomized set is generated and previous answers are cleared |
| TEST-006 | P1 | Run content validation tests | Required question counts and localized fields pass |

### J. API health and general error handling

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| API-001 | P0 | Request `GET /health` | HTTP 200 and status is `ok` |
| API-002 | P1 | Call an unknown endpoint | FastAPI returns HTTP 404 |
| API-003 | P1 | Stop backend and trigger an API action from UI | User receives controlled error feedback |
| API-004 | P1 | Restart backend after a failed request | API becomes available again without restarting the browser |

## 7. Regression checklist

Run this checklist after changes to course data, storage helpers, speech handling or API code:

- [ ] App starts and builds successfully.
- [ ] All interface languages can be selected.
- [ ] All study languages load their own course content.
- [ ] Learning progress survives reload.
- [ ] Progress is isolated by study language.
- [ ] Audition typed-answer flow works.
- [ ] Microphone recording and transcription work.
- [ ] Icelandic TTS returns playable audio.
- [ ] YouTube subtitles can be retrieved for a supported test video.
- [ ] Cached images load locally and are reused.
- [ ] Grammar content tests pass.
- [ ] Assessment can be completed and results are displayed.

## 8. Execution and reporting

Record for each run:
- build/branch/commit tested;
- browser and OS;
- test ID and result (Pass / Fail / Blocked / Not Run);
- actual result and evidence;
- defect link and severity for failures.

Do not mark a test as passed merely because the page loaded. Verify the expected behavior and persisted state.

## 9. Entry criteria

- Correct branch and commit are identified.
- Dependencies required by the selected test cases are installed.
- Frontend and backend status is known.
- Test data and browser profile are prepared.
- External-service tests have valid credentials or are explicitly marked as blocked.

## 10. Exit criteria

- All P0 scenarios pass.
- No unresolved Critical defects.
- High-severity defects are fixed or documented as accepted risks.
- Regression checklist is completed for the tested change.
- Blocked tests and environment limitations are recorded.

## 11. Known risks and limitations

- Browser microphone permissions and device availability vary by machine.
- Speech recognition results depend on audio quality, accent, model availability and CPU performance.
- YouTube subtitle access may be restricted or unavailable for individual videos.
- Pixabay availability and returned images depend on the external API and API key.
- localStorage is browser-profile-specific and can be cleared by the user.
- Admin functionality is not protected by authentication in the current version.
- This is an initial test plan; test cases must be refined as the product behavior and acceptance criteria become more formal.
