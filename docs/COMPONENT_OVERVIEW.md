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
| Study view (defined in App.jsx) | Vocabulary card flow, letter entry, voice answer and feedback. | Answer is checked on the last letter; an incorrect answer is revealed and typed again; no previous/next navigation. |
| AuditionPage.jsx | Sentence listening and speaking practice; masked sentence entry; audio and microphone workflows; progress/review state. | Uses study-language sentence/target translations; microphone permissions and ASR are external/runtime-sensitive. |
| GrammarPage.jsx | Localized grammar learning with Practice and Theory tabs. | Loads SIMPLE_TENSES and SIMPLE_TENSE_QUESTIONS for selected study language. |
| GrammarTestPage.jsx | Grammar practice and full assessment implementation. | Mounted by GrammarPage for practice and by App for the full assessment. |
| VideoPage.jsx | YouTube-based listening/video learning, subtitle cues, sentence exercises and completion tracking. | URL validation, YouTube iframe loading, subtitle API, time-range handling, completion persistence. |
| Admin view (defined in App.jsx) | Create/edit/delete cards and manage the video library. | Required fields; one-word target; exactly one {word} placeholder; confirmation before delete. |

## Other source components

| Component / file | Role | Notes |
|---|---|---|
| LanguageSettings.jsx | Language selection UI. | Interface and study-language controls are separate concepts. |
| LetterGap.jsx | Masked answer-entry control (imported as WordGap). | Shared by vocabulary, audition and video practice; verify revealed letters and disabled states. |
| CorrectFeedback.jsx | Reusable correct-answer feedback. | Used in learning flows where pronunciation/answer feedback is shown. |
| VocabularyTestPage.jsx | Separate vocabulary test component exists in source. | Not selected by the inspected main navigation branch in App.jsx; do not document it as a currently reachable main-nav page. |

**Unused files:** pages/StudyPage.jsx, pages/AdminPage.jsx and components/WordGap.jsx are not used by the running application. Do not edit them expecting a visible change.

## Data modules and utilities

| Area | Responsibility | Test implications |
|---|---|---|
| src/sentences.js and src/data/courses/ | Built-in sentence/course content, including language-specific cards and translations. | Validate required fields, language coverage, level mapping and translation completeness. |
| src/data/grammar/ | Grammar theory, practice questions, grammar assessment questions and full assessment content. | Current automated test validates grammar and assessment content shape for en/is/de/fr. |
| src/utils/courseProgress.js | Reads/writes course progress with a versioned multi-course record and English legacy migration. | Do not leak English progress into other study languages; preserve other course entries on writes. |
| src/utils/learningScheduler.js | Normalizes words, assigns card-scoped SRS keys, migrates legacy word-keyed progress, records answers and selects the next card. | Duplicate words on different levels must retain independent states; a failed answer starts at stage 1. |
| src/utils/courseStorage.js | Builds language-specific localStorage keys; English retains historical key names. | Switching study language should isolate language-scoped records. |
| src/utils/autoVoice.js | Shared automatic voice capture helper. | Microphone permission, device availability, recording lifecycle and browser support. |
| src/utils/storage.js | Unused legacy helper; imports a file that does not exist. | Not part of the running application. |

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

## Function reference: StudyPage (src/App.jsx)

**Purpose:** Render and control one vocabulary-learning card, including letter entry, answer feedback, voice input, and the six-segment spaced-repetition indicator.

**Input parameters (props):**
- `sentence`: current vocabulary sentence/card; its `id`, `word`, and language-specific fields drive the displayed task.
- `audioEnabled`: whether answer pronunciation is played.
- `selectedLevel`, `setSelectedLevel`, `levels`, `levelWordCount`: selected vocabulary level and its selector data.
- `onComplete(card, isCorrect, isEarlyRepeat)`: records an answer against the current card ID and updates learning progress independently from cards with the same word on other levels.
- `onAdvance()`: advances to the next card/session.
- `masteredCount`, `totalWords`, `completedCount`, `reviewWords`, `stats`, `levelProgress`: progress and statistics data.
- `showStats`, `setShowStats`, `statsLevel`, `setStatsLevel`: statistics view state and controls.
- `isReview`: whether the current word currently has REVIEW status in the scheduler.
- `isEarlyRepeat`: whether this is an early practice repeat that must not change the word's SRS stage.
- `reviewStage`: current SRS stage (1–6) used to fill the indicator.
- `onKnow()`: marks the current word as already known.
- `cardSession`: session key used to reset card-local state when advancing.

**Return value:** React JSX for the vocabulary study view, or the statistics-only view when `showStats` is true.

**Behavior / logic:**
- A new word is not shown as an SRS review item, so its six-segment indicator is hidden.
- An incorrect answer or “I don't know” records a failed answer; the scheduler moves a new word into REVIEW at stage 1, making the indicator visible with its first segment filled.
- For an existing REVIEW word, the indicator remains visible. A failed scheduled review resets its displayed stage to 1; a successful review uses the stage supplied by the scheduler.
- A new word answered correctly on the first attempt becomes MASTERED and does not display the SRS indicator.
- The indicator visibility follows the current `isReview` prop; its filled segments follow `reviewStage`. The indicator is scoped to the Words card and does not control Audition mode.

**Dependencies and side effects:** Uses the language context, React state/effects/refs, `WordGap`, `WordImage`, `CorrectFeedback`, speech/voice helpers, and parent callbacks. Answer completion and “I don't know” invoke `onComplete`; “I know” invokes `onKnow`. Voice capture may request microphone access and play speech audio.

**Special cases / limitations:** Early repeats intentionally do not update the SRS schedule; their indicator therefore reflects the unchanged scheduler stage. Browser microphone permissions, speech services, and audio playback depend on runtime/browser support.



## Function reference: Spaced repetition (src/utils/learningScheduler.js)

### `normalizeWord(word)`
- **Purpose:** Normalize a vocabulary word for matching and legacy-key migration.
- **Inputs:** A word-like value.
- **Return value:** Trimmed lowercase string; empty string for an empty value.
- **Behavior / logic:** Converts the value to a string, trims whitespace and lowercases it.
- **Dependencies / side effects:** No external dependencies; pure function with no side effects.
- **Special cases / limitations:** This value is no longer the primary SRS identity for cards with IDs.

### `getLearningKey(card)`
- **Purpose:** Generate the independent SRS storage key for one course card.
- **Inputs:** A card with optional `id` and `word`.
- **Return value:** `card:<id>` when an ID exists; otherwise `word:<normalized word>`.
- **Behavior / logic:** Uses stable card identity, not the visible word, so duplicate words on A1/A2 or B2/C1 do not share progress.
- **Dependencies / side effects:** Calls `normalizeWord`; no storage access or side effects.
- **Special cases / limitations:** Cards without IDs fall back to a normalized-word key and therefore cannot distinguish identical ID-less cards.

### `migrateLearningProgress(progress, cards)`
- **Purpose:** Migrate existing word-keyed SRS records to card-keyed records without discarding progress.
- **Inputs:** Existing progress object and the current course cards in canonical dataset order.
- **Return value:** Updated progress object, or the original object when no migration is needed.
- **Behavior / logic:** Unique legacy words move to their matching card key. If the same word occurs on multiple cards, its old shared state is assigned to the first matching card in course order; other matching cards begin with no state. Unmatched legacy records are retained.
- **Dependencies / side effects:** Calls `normalizeWord` and `getLearningKey`; pure in-memory transformation.
- **Special cases / limitations:** The old shared record cannot reveal which duplicate level was actually studied, so migration preserves it on the first matching card and initializes the remaining duplicates independently.

### `recordWordAnswer(previous, card, isCorrect, updateSchedule, date)`
- **Purpose:** Record an answer and update the SRS state for one specific card.
- **Inputs:** Previous learning data, the card object, correctness, whether to update the schedule, and the date used for daily statistics.
- **Return value:** New learning data with updated answer statistics and card-scoped SRS state.
- **Behavior / logic:** An incorrect scheduled answer moves that card to REVIEW stage 1. A correct NEW card becomes MASTERED. A correct REVIEW answer advances its stage or marks it MASTERED after the final interval. When `updateSchedule` is false, only course-wide answer statistics change.
- **Dependencies / side effects:** Calls `getLearningKey`; pure state transformation.
- **Special cases / limitations:** Early repeats must pass `updateSchedule=false` so they do not advance the interval.

### `selectNextSentence(sentences, learningData, earlyRepeatSeen)`
- **Purpose:** Select the next card for the active vocabulary level.
- **Inputs:** Cards for the selected level, current learning data, and card keys already repeated early in the session.
- **Return value:** Next due-review card, otherwise next NEW card, otherwise the earliest upcoming review not yet repeated early; `null` when none remain.
- **Behavior / logic:** De-duplicates by card key, selects due reviews first, then NEW cards, then one early repeat per card and session.
- **Dependencies / side effects:** Calls `getLearningKey`; no storage access or side effects.
- **Special cases / limitations:** Identical words with different card IDs remain separate entries and separate review schedules.

## SRS progress identity and migration

All vocabulary SRS state is keyed by normalized word, not card ID or level. Identical words across levels share one progress record and are included in the course only at their first occurrence in canonical course order. A word mastered on one level is therefore not presented again on another level. Review queue and statistics also count each vocabulary word once. The six-segment indicator reads the shared REVIEW stage; stage 1 fills the first segment. Audition has a separate progress mechanism and is not changed by this SRS migration.


## Shared vocabulary SRS identity and migration

- `getLearningKey(card)` in `src/utils/learningScheduler.js`: returns `word:<normalized-word>`. Card IDs and levels are excluded intentionally; identical vocabulary across levels has one shared progress record.
- `migrateLearningProgress(progress, cards)`: migrates legacy plain-word keys and previous `card:<id>` keys into shared word keys. If duplicate card records exist, MASTERED takes precedence over REVIEW; among REVIEW records, the higher stage wins, then the earlier due position. This prevents mastered words from reappearing on another level.
- `recordWordAnswer(previous, card, isCorrect, updateSchedule, date)`: updates the shared word record regardless of the level where the answer was entered.
- `selectNextSentence(sentences, learningData, earlyRepeatSeen)`: deduplicates candidates by normalized vocabulary key before selecting due reviews, new words, or upcoming reviews.
- The Words review queue indexes the first canonical course occurrence of each shared word key, so the same word appears only once in review statistics.
- Wrapped long-word cards use a natural compact layout in `src/styles.css`; the image slot is reduced and the action footer follows the answer field instead of being pinned far below. Audition mode is excluded.
