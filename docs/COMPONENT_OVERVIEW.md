# Application Components

Source map | Application shell, pages, shared components, data, utilities and persistence

## Purpose and reading guide

This document maps the current React implementation by responsibility. It distinguishes components mounted by the application from source files that exist but are not part of the main navigation path. File names are based on the current repository tree; behavior summaries are derived from component props and implementation.

## Application entry and shell

| File / area | Responsibility | QA focus |
|---|---|---|
| src/main.jsx | Browser entry point; mounts the React application. | Initial render, startup errors, root element. |
| src/App.jsx | Application shell; navigation state, language-scoped data, active page selection, shared state and persistence orchestration. | Start URL journey, navigation transitions, study-language switching, state reset/preservation. |
| src/i18n/LanguageContext.jsx | Provides interface-language and study-language context plus translation access. | Interface language and study language remain independent. |
| src/i18n/languages.js | Defines six interface languages (ru, uk, en, is, de, fr) and four study languages (en, is, de, fr). | Valid/invalid language values and fallback behavior. |

## Main application pages

| Page | Current responsibility | Important behavior / test points |
|---|---|---|
| StudyPage.jsx | Vocabulary card flow, answer entry, feedback and previous/next navigation. | Displays current card/level; validates entered answer; retry resets answer; navigation is bounded by first/last card. |
| AuditionPage.jsx | Sentence listening and speaking practice; masked sentence entry; audio and microphone workflows; progress/review state. | Uses study-language sentence/target translations; microphone permissions and ASR are external/runtime-sensitive. |
| GrammarPage.jsx | Localized grammar learning with Practice and Theory tabs. | Loads SIMPLE_TENSES and SIMPLE_TENSE_QUESTIONS for selected study language. |
| GrammarTestPage.jsx | Grammar practice and full assessment implementation. | App mounts the full assessment with all sections; assessment composition is data-driven. |
| VideoPage.jsx | YouTube-based listening/video learning, subtitle cues, sentence exercises and completion tracking. | URL validation, YouTube iframe loading, subtitle API, time-range handling, completion persistence. |
| AdminPage.jsx | Create/edit/delete sentence content. | Required fields; one-word target; exactly one {word} placeholder; reveal-letter index validation; confirmation before delete. |

## Other source components

| Component / file | Role | Notes |
|---|---|---|
| LanguageSettings.jsx | Language selection UI. | Interface and study-language controls are separate concepts. |
| LetterGap.jsx / WordGap.jsx | Masked answer-entry controls. | Shared by vocabulary and sentence practice; verify revealed letters and disabled/retry states. |
| CorrectFeedback.jsx | Reusable correct-answer feedback. | Used in learning flows where pronunciation/answer feedback is shown. |
| VocabularyTestPage.jsx | Separate vocabulary test component exists in source. | Not selected by the inspected main navigation branch in App.jsx; do not document it as a currently reachable main-nav page. |

## Data modules and utilities

| Area | Responsibility | Test implications |
|---|---|---|
| src/sentences.js and src/data/courses/ | Built-in sentence/course content, including language-specific cards and translations. | Validate required fields, language coverage, level mapping and translation completeness. |
| src/data/grammar/ | Grammar theory, practice questions, grammar assessment questions and full assessment content. | Current automated test validates grammar and assessment content shape for en/is/de/fr. |
| src/utils/courseProgress.js | Reads/writes course progress with a versioned multi-course record and English legacy migration. | Do not leak English progress into other study languages; preserve other course entries on writes. |
| src/utils/courseStorage.js | Builds language-specific localStorage keys; English retains historical key names. | Switching study language should isolate language-scoped records. |
| src/utils/autoVoice.js | Shared automatic voice capture helper. | Microphone permission, device availability, recording lifecycle and browser support. |
| src/utils/storage.js | Legacy sentence storage helper. | Check parse failure fallback and localStorage availability where used. |

## Application navigation and state model

- Navigation is controlled by React state in App.jsx; the inspected shell does not use a URL router. The supported test journey begins at the application start URL and uses visible controls.
- Changing study language remounts the language-scoped workspace. Persistent course data is partitioned by study language; transient page state is expected to reset.
- Do not assume a page can be opened by a deep link. Tests should select the page through the app UI.

## Persistence inventory

| Data | Storage mechanism | Known key / behavior |
|---|---|---|
| Word learning progress | localStorage | Versioned course progress: english-word-trainer-learning-v2; English legacy fallback english-word-trainer-learning-v1. |
| Sentence edits | localStorage | english-word-trainer-v1 plus language suffix for non-English courses; built-in overrides, user-created items and deleted built-in IDs. |
| Video library | localStorage | english-word-trainer-video-library-v1, course-scoped for non-English. |
| Video completion | localStorage | english-word-trainer-video-progress-v1, course-scoped. |
| Audition progress / position | localStorage | english-word-trainer-audition-progress-v1 and english-word-trainer-audition-position-v1, course-scoped. |
| Images | Local files + manifest | Downloaded images in public/images/words; manifest/cache supports reuse. |

## Architecture constraints

- No authentication, cloud database synchronization, RabbitMQ or production deployment workflow is part of the documented MVP.
- The Node test suite currently validates grammar and assessment content only. It does not test browser rendering, navigation, API behavior or microphone workflows.
- Cypress is installed only in the separate cypressPlayground practice project; it is not a dependency or integrated test suite in EWT.
