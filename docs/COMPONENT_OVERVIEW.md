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
| src/utils/learningScheduler.js | Normalizes vocabulary keys, groups unique cards by level, migrates legacy progress to shared word keys, records answers and selects the next card. | A word appears only at its first course level; unique C1 words must still enter and advance SRS review. |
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
- `onComplete(card, isCorrect, isEarlyRepeat)`: records an answer against the normalized vocabulary word; identical words share one SRS state across levels.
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
- **Purpose:** Normalize a vocabulary word for matching and shared SRS identity.
- **Inputs:** A word-like value.
- **Return value:** Trimmed lowercase string; empty string when no word is supplied.
- **Behavior / logic:** Converts the input to a string, trims whitespace and lowercases it.
- **Dependencies / side effects:** No external dependencies; pure function.
- **Special cases / limitations:** Does not perform stemming or linguistic lemmatization.

### `getLearningKey(card)`
- **Purpose:** Generate one SRS identity for a vocabulary word across all course levels.
- **Inputs:** A course card with a `word` field.
- **Return value:** `word:<normalized word>`, or an empty string when the card has no word.
- **Behavior / logic:** Card IDs and levels are deliberately excluded. Identical normalized words share one schedule.
- **Dependencies / side effects:** Calls `normalizeWord`; no storage access.
- **Special cases / limitations:** Different meanings sharing exactly the same written word also share progress.

### `groupUniqueCardsByLevel(sentences, levels)`
- **Purpose:** Build level buckets without repeating the same vocabulary card across levels.
- **Inputs:** Course cards in canonical source order and the supported level names.
- **Return value:** An object whose level arrays contain only the first course-wide occurrence of each normalized word.
- **Behavior / logic:** Iterates the source cards once, skips unsupported levels and empty words, and keeps the first occurrence of each word. Therefore a duplicate in C1 is not shown again if it already appeared in an earlier level; unique C1 words remain in C1.
- **Dependencies / side effects:** Calls `getLearningKey`; creates new arrays and does not mutate source data.
- **Special cases / limitations:** The canonical source order determines which level owns a duplicate word.

### `migrateLearningProgress(progress, cards)`
- **Purpose:** Convert old plain-word and card-ID SRS records into shared word records without losing known progress.
- **Inputs:** Stored progress and current course cards used to resolve old card IDs.
- **Return value:** Updated progress with normalized word keys, or the original object when no change is required.
- **Behavior / logic:** Converts legacy word keys and resolvable `card:<id>` keys to `word:<normalized word>`. Duplicate records merge with MASTERED taking precedence over REVIEW; among REVIEW records, the higher stage wins, then the earlier due date.
- **Dependencies / side effects:** Calls `normalizeWord`; pure in-memory transformation.
- **Special cases / limitations:** Unknown old card IDs and unmatched words are preserved as orphan records rather than discarded, protecting progress if a card is temporarily removed.

### `recordWordAnswer(previous, card, isCorrect, updateSchedule, date)`
- **Purpose:** Record an answer against the shared vocabulary word and update course-wide answer statistics.
- **Inputs:** Previous learning data, the card answered, correctness, whether to update the SRS schedule, and the date for daily statistics.
- **Return value:** New learning data with updated shared word state and statistics.
- **Behavior / logic:** An incorrect scheduled answer moves the word to REVIEW stage 1. A correct NEW word becomes MASTERED. A correct REVIEW answer advances one stage or becomes MASTERED after the final interval.
- **Dependencies / side effects:** Calls `getLearningKey`; pure state transformation.
- **Special cases / limitations:** Early repeats pass `updateSchedule=false`, updating statistics without changing the SRS stage.

### `selectNextSentence(sentences, learningData, earlyRepeatSeen)`
- **Purpose:** Select the next due review, new word, or upcoming review within the active level.
- **Inputs:** De-duplicated cards for the selected level, shared SRS data, and word keys already repeated early in the session.
- **Return value:** Next card, or `null` when no work remains in that level.
- **Behavior / logic:** Prioritizes due reviews, then NEW words, then the earliest upcoming review not already repeated in the session.
- **Dependencies / side effects:** Calls `getLearningKey`; no storage access or side effects.
- **Special cases / limitations:** Shared word keys and the global level grouping prevent a duplicate vocabulary item from being reviewed again on another level.

## Shared vocabulary SRS identity and level ownership

All vocabulary progress is keyed by normalized word rather than card ID. A vocabulary item belongs to the first level in canonical course order where it appears. Later duplicates are excluded from that level's card list and progress totals. Unique words in C1 remain selectable and participate in the same spaced-repetition schedule as words in other levels. The six-segment indicator reads the shared REVIEW stage. Audition retains its separate progress mechanism and is not changed by this SRS behavior.

## Vocabulary study-card content order and answer entry

**Purpose:** Present one vocabulary word as a picture-based translation task while retaining the existing letter-entry and answer workflows.

**Inputs:** The existing `StudyPage` card data, interface translation, answer state, and `WordGap` callbacks.

**Return value:** The Words card content in this order: vocabulary image, target-language letter cubes, the word's interface-language translation, and a short localized “Translate the word” instruction.

**Behavior / logic:**
- The Words card does not render either the Russian source sentence or the target-language example sentence.
- The image is the first content element in the card.
- The existing `WordGap` renders the target-language word as individual answer cubes directly below the image.
- The translated word is displayed as ordinary text below the cubes; the localized translation instruction appears immediately beneath it.
- The `WordGap` callbacks, refs, keyboard validation, answer state, voice input, answer validation, automatic advancement, and SRS state continue to use the existing handlers.
- The translation and instruction remain visible in the answered state; the letter-entry cubes are hidden as before.

**Dependencies and side effects:** Uses `WordGap`, the existing card translation data, interface-message translations, and existing answer callbacks. No new persistence or scheduler behavior.

**Special cases / limitations:** This content order applies only to the Words study card. Audition and other practice pages are unchanged.

## Long-word Words card layout

- `StudyPage` adds the `is-long-word` class when the target word contains at least 10 letters.
- The long-word CSS rule changes only the footer's top margin, moving the answer buttons closer to the letter-input row.
- Image slot dimensions, image rendering, and Audition card styles are unchanged.


## Word image source and review hint

### `get_or_download_word_image(payload)` (backend/main.py)

- **Purpose:** Return a vocabulary image from the local image collection or download and cache a suitable Pixabay image.
- **Inputs:** A `WordImageRequest` containing the word, search context, optional legacy queries, image key, and force-refresh flag.
- **Return value:** An image manifest entry with a local `src`, original provider attribution, and image metadata.
- **Behavior / logic:** A valid cache hit is checked against the corresponding file under the local public image directory. Both cached files and newly downloaded files are marked `isLocal: true`, because the image is served from local storage. The `provider: "Pixabay"` field is retained to preserve the original source attribution. Cache-hit metadata is promoted in the manifest when the local marker is missing.
- **Dependencies and side effects:** Reads and updates the image manifest, checks local files, and may call Pixabay and write downloaded image bytes to disk.
- **Special cases / limitations:** `isLocal` describes current storage/serving location, not image authorship or license. Pixabay attribution remains available separately.

### `WordImage` (src/App.jsx)

- **Purpose:** Render a vocabulary image and identify whether it is served from the local collection.
- **Inputs:** `sentence`, optional `onReady` callback, and translation function `t`.
- **Return value:** Loading placeholder, missing-image placeholder, or an image figure with source label.
- **Behavior / logic:** Uses the backend `isLocal` flag to apply the green local-collection style; images without that flag retain the blue Pixabay-source style. The original source link and provider attribution are preserved.
- **Dependencies and side effects:** Fetches `/api/word-image`, updates component state, and reports image readiness through `onReady`.
- **Special cases / limitations:** The local marker indicates that the file is currently served from the app's local image directory; it does not imply that the image was originally created locally.

### Study-card review hint (StudyPage in src/App.jsx)

- **Status:** Removed from the Words card.
- **Behavior:** The lower “Слово на повторении” label and decorative mini-cubes are not rendered. Review status is represented only by the original six-segment indicator at the top of the card.
- **SRS impact:** None; the scheduler, review stage, and persistence are unchanged.

## Original Words-card review indicator

**Purpose:** Show the current SRS review stage using the original horizontal six-segment indicator at the top of the Words card.

**Inputs:** The current `isReview` state and `reviewStage` value supplied to `StudyPage`.

**Return value:** When a word is under review, a horizontal row of six segments is rendered at the top inner edge of the Words card; filled segments represent the current stage.

**Behavior / logic:** The indicator uses the original horizontal layout from the pre-vertical-rail design: a light bordered panel across the top of the card, with a localized “Review” label and six short horizontal segments. The indicator is hidden for words that are not in REVIEW.

**Dependencies and side effects:** Uses the existing `.study-card-review-progress` markup and CSS. No scheduler, persistence, answer-flow, or Audition changes.

**Special cases / limitations:** Applies only to the Words card.

## Words-card Russian translation and instruction typography

**Purpose:** Keep the Russian translation prominent and make the “Translate the word” instruction easier to read beneath it.

**Inputs:** The localized Russian word rendered by `StudyPage` and the localized `card.translateWord` instruction.

**Return value:** The Russian word is displayed in larger salad-green type, followed by a proportionally enlarged red instruction.

**Behavior / logic:** The Russian word uses a responsive font range of 30–39 px; the instruction uses 14–15 px with a slightly increased top gap. Both remain centered and retain their existing colors and order. The change is scoped to the Words card and does not affect Audition.

**Dependencies and side effects:** Uses the existing `.study-card-russian-word` and `.study-card-answer-prompt` elements in `StudyPage`, styled in `src/styles.css`. No answer handling, SRS, persistence, or learning data changes.

**Special cases / limitations:** Font sizes adapt to viewport width; existing wrapping handles long translations.

## Vocabulary image sizing with long answer words

**Purpose:** Keep the vocabulary image at its normal size when a long target word causes the answer-letter row to wrap.

**Inputs:** The Words card layout and the `.word-gap-container.is-wrapped` state.

**Return value:** The image slot retains the standard 210 px desktop height and 180 px height on viewports up to 700 px.

**Behavior / logic:** Overrides the compact-card image-slot reduction that previously reduced the image area to 160/140/130 px for wrapped answer rows. The long answer may still wrap, but it no longer causes the image slot to become smaller than the normal card image slot.

**Dependencies and side effects:** CSS-only behavior in `src/styles.css`, based on the existing WordGap wrapped-state class. No image loading, answer handling, SRS, persistence, or Audition logic changes.

**Special cases / limitations:** The image itself retains the existing responsive `object-fit: contain` behavior; this change restores the slot dimensions rather than cropping or stretching the source image.

## Incorrect answer comparison on the Words card

**Purpose:** Show the learner's submitted answer alongside the correct target word after an incorrect attempt.

**Inputs:** The last submitted or recognized answer, the target `sentence.word`, and the localized labels for “Your answer” and “Correct”.

**Return value:** Two comparison groups are rendered: the submitted answer and the correct word.

**Behavior / logic:** The comparison spans the full available card width. The incorrect and correct groups share one horizontal row, and each label stays on the same line as its answer. Font sizes and spacing scale down on narrow screens to keep both groups on one line. Existing red/green color treatment is preserved.

**Dependencies and side effects:** Uses the existing `word-answer-comparison` markup in `StudyPage` and its styles in `src/styles.css`. No answer validation, SRS scheduling, persistence, or Audition behavior changes.

**Special cases / limitations:** The submitted answer falls back to an em dash when no answer text is available. On extremely narrow cards or with unusually long answers, text may become visually tight because the two groups are kept on one line.

## Review label and correct-answer word

**Purpose:** Make it immediately clear that a Words card is in SRS review and preserve the English target word after a correct answer.

**Inputs:** `isReview`, `reviewStage`, `checked`, `correct`, the target `sentence.word`, and the interface-language translation function.

**Return value:** Review cards show a localized review label above the six-segment progress indicator. After a correct answer, the result area shows the English target word directly beneath the positive feedback, without an additional “Correct:” / “Правильно:” prefix.

**Behavior / logic:** The review label is rendered only when `isReview` is true. The English word is rendered only in the correct-answer result branch; it is not removed when the letter cubes are hidden after checking the answer. The positive feedback already communicates correctness, so the target word is displayed without a redundant correctness label. Incorrect-answer comparison remains unchanged.

**Dependencies and side effects:** Uses existing `StudyPage` state, `sentence.word`, and localized `card.reviewLabel` messages in `src/i18n/messages.js`. No changes to SRS scheduling, persistence, or Audition.

**Special cases / limitations:** The label is localized for Russian, Ukrainian, English, Icelandic, German, and French. The English answer display applies to the Words card's correct-answer state.


## Syllable-aware wrapping in the Words letter row

**Purpose:** Prevent a known long English target word from wrapping a single trailing letter onto a new row when a syllable-sized group can be kept together.

**Inputs:** The target word passed to `WordGap` through `sentence.word`.

**Return value:** The existing individual letter inputs are grouped into visual syllable wrappers for supported words; all input values and refs remain indexed by their original character positions.

**Behavior / logic:**
- The visual syllable map currently defines `consequences` as `con`, `se`, `quen`, `ces`.
- Each syllable wrapper is a non-shrinking inline-flex item, so wrapping can occur between these groups but not between letters inside a mapped syllable.
- Words without an explicit syllable map retain the previous character-by-character wrapping behavior.
- The original letter order, one-letter input controls, keyboard navigation, opened-letter hints, answer validation, and focus behavior are unchanged.

**Dependencies and side effects:** Implemented in `src/components/LetterGap.jsx` through the local `WORD_SYLLABLES` map and `getVisualLetterGroups(word)` helper. No new package, persistence, scheduler, or answer-flow dependency.

**Special cases / limitations:** Syllable boundaries are explicitly maintained in a small word map, not inferred automatically. Add a verified syllable entry for another word when needed; unsupported words continue using the previous per-letter wrapping.


## Syllable-aware line break after nine letters

**Purpose:** Avoid leaving a single trailing letter on a separate line when a long English word has a complete syllable remaining after its first nine letters.

**Inputs:** The target word passed to `WordGap` through `sentence.word`.

**Return value:** Letter inputs remain in their original character order and positions; visual syllable groups after the ninth character are moved together to a new row when a syllable boundary is available.

**Behavior / logic:**
- Known pronunciation exceptions use explicit syllable boundaries; other alphabetic English words use a lightweight vowel-nucleus and consonant-onset heuristic to estimate syllable groups.
- For words longer than nine letters, the first available syllable boundary at or after the ninth character becomes a forced visual line break. The syllable after that boundary is kept together instead of allowing its letters to wrap independently.
- Words with no reliable syllable split retain the existing character-level wrapping.
- Input indexes, keyboard navigation, answer validation, opened-letter hints, and focus behavior remain unchanged.

**Dependencies and side effects:** Implemented in `src/components/LetterGap.jsx` by `splitIntoSyllables` and `getVisualLetterGroups`, with rendering in `WordGap`. No new package, persistence, scheduler, or answer-flow dependency.

**Special cases / limitations:** English syllabification is irregular; the heuristic is a visual wrapping aid rather than a pronunciation dictionary. Add an explicit entry to `WORD_SYLLABLES` for words whose conventional syllable boundaries are not handled correctly by the heuristic.


## Words-card answer labels outside comparison boxes

**Purpose:** Separate the “Your answer” and “Correct” captions from the colored answer-value boxes in incorrect-answer feedback.

**Inputs:** The submitted or recognized answer, the target `sentence.word`, and the localized labels supplied by `t("card.yourAnswer")` and `t("card.correct")`.

**Return value:** Two side-by-side comparison columns. Each column has its label above a colored box; the box contains only the answer word/value.

**Behavior / logic:** The labels are rendered as standalone captions above the red and green value boxes. The red box contains only the submitted answer (or an em dash fallback); the green box contains only the correct target word. Both columns retain the existing red/green distinction and responsive sizing. The change applies to the Words card's pre-check incorrect-answer reveal.

**Dependencies and side effects:** JSX in the `StudyPage` answer comparison in `src/App.jsx`, with scoped styles in `src/styles.css`. No answer validation, voice recognition, SRS, persistence, or Audition logic changes.

**Special cases / limitations:** Long answer values may wrap inside their own colored box; the labels remain outside the boxes.


## Stable Words-card layout across answer states

**Purpose:** Prevent the Words card from jumping vertically when it changes between answer entry, incorrect-answer reveal, and correct-answer feedback.

**Inputs:** The current StudyPage card, checked state, wrong-answer reveal state, answer value, and existing result/action content.

**Return value:** A stable upper card section containing the vocabulary image, target-language letter cubes, interface-language translation, and translation instruction; a separate lower section contains the state-dependent comparison, result, and action controls.

**Behavior / logic:**
- StudyPage always renders the same WordGap row in the upper section. It becomes disabled after a checked result instead of being removed, so the target word remains at the same position in all states.
- The image, letter cubes, translation, and instruction are grouped in the .study-card-static container.
- Incorrect-answer comparison, correct/known feedback, voice retry, and answer actions are grouped in the .study-card-dynamic container below the static section.
- The dynamic area has a stable minimum height and is laid out independently from the static section. State changes therefore affect only the lower area and do not move the image or word content.
- Existing answer validation, keyboard navigation, voice recognition, automatic advancement, and SRS callbacks are retained.

**Dependencies and side effects:** JSX in StudyPage (src/App.jsx) and Words-only layout rules in src/styles.css. No new state, persistence, scheduler behavior, or Audition layout changes.

**Special cases / limitations:** The static upper section can still grow when a translated word or long target word wraps on a narrow viewport. The lower section expands if its content exceeds the reserved minimum height; it does not reposition the static upper section.


## Original larger illustration size on the Words card

**Purpose:** Preserve the original prominent vocabulary illustration size after the Words card was reorganized into stationary and dynamic sections.

**Inputs:** The Words card's static image slot and its rendered `.word-image-card` image.

**Return value:** The original image dimensions are restored: 286 px slot / 270 px image container / 256 px image on desktop, and 226 px slot / 214 px image container / 200 px image on viewports up to 700 px.

**Behavior / logic:** Scoped CSS targets only the Words card's image inside `.study-card-static`. The image uses `object-fit: cover`, matching the earlier larger-card presentation. Audition cards and the lower dynamic feedback area are not changed.

**Dependencies and side effects:** CSS-only rules in `src/styles.css`; no image fetching, answer handling, SRS, persistence, or backend behavior changes.

**Special cases / limitations:** The image remains responsive on small screens using the original 226/214/200 px dimensions.


## Spacing between the Words-card image and answer letters

**Purpose:** Keep the target-word letter cubes visually separated from the vocabulary image.

**Inputs:** The Words card's static answer-letter row in `StudyPage`.

**Return value:** The answer-letter row starts 12 px below the image slot.

**Behavior / logic:** Adds a 12 px top margin to `.study-card-answer-letters` within the Words card's static section. The image dimensions and the positions of the translation and instruction are otherwise unchanged.

**Dependencies and side effects:** CSS-only styling in `src/styles.css`. The selector excludes Audition cards; no answer handling, SRS, persistence, or image loading behavior changes.

**Special cases / limitations:** The spacing applies on desktop and mobile.
