# Test Cases

Manual-ready functional test catalogue | Preconditions, steps, expected results and priorities

## How to use this catalogue

These cases are written for manual execution now and can later be automated. All UI cases start from the app start URL http://localhost:5173 and use visible navigation controls. The catalogue is intentionally explicit about expected results and avoids CSS selectors or test IDs that have not been verified in the repository.

### Common preconditions

- Frontend is running on port 5173. Start backend on 127.0.0.1:8001 only for scenarios that use /api endpoints.
- For clean-state cases, use a new browser profile or clear only the EWT keys. For persistence cases, do not clear storage between steps.
- Record interface language and study language separately in every test result.

## Detailed test cases

### TC-001 — Launch application | P0

**Preconditions:** Fresh browser profile; frontend running.

**Steps:**

1. Open http://localhost:5173.
2. Wait for the app shell.
3. Inspect header, navigation and language settings.

**Expected result:** Application renders without a fatal error; initial page is usable; no deep link is required.

### TC-002 — Change interface language independently | P1

**Preconditions:** Application is open.

**Steps:**

1. Open interface-language control.
2. Select French.
3. Confirm UI labels update.
4. Inspect selected study language.

**Expected result:** Interface text changes to French; study language remains unchanged.

### TC-003 — Change study language | P0

**Preconditions:** Application is open.

**Steps:**

1. Open study-language control.
2. Select Icelandic.
3. Open Words/Study from main navigation.

**Expected result:** Workspace uses Icelandic course data; interface language remains the previously selected language.

### TC-004 — Correct vocabulary answer | P0

**Preconditions:** Study page open with a known card.

**Steps:**

1. Fill every letter of the target word.
2. Do not press anything: the answer is checked when the last letter is entered.

**Expected result:** Correct feedback appears, progress is recorded once, and the next card opens automatically.

### TC-005 — Incorrect vocabulary answer | P0

**Preconditions:** Study page open with a known card.

**Steps:**

1. Fill every letter so that the word is wrong.
2. Check the revealed answer and the cleared input.
3. Type the correct word.

**Expected result:** The correct word is shown and the input is cleared; typing the correct word completes the card. Only the first (incorrect) attempt is recorded.

### TC-006 — "I don't know" action | P1

**Preconditions:** Study page open with an unanswered card.

**Steps:**

1. Select "I don't know".
2. Type the revealed word.

**Expected result:** The word is revealed and recorded as incorrect once; typing it completes the card. The word cards have no Previous/Next navigation.

### TC-007 — Persist course progress after reload | P0

**Preconditions:** A course has at least one answered card.

**Steps:**

1. Record visible progress values.
2. Reload page.
3. Return to same study language and level.

**Expected result:** Progress and word state are restored.

### TC-008 — Keep course progress isolated by language | P0

**Preconditions:** Use a clean profile.

**Steps:**

1. Answer a word in English.
2. Switch to Icelandic and answer a different word.
3. Switch back to English.
4. Compare both course states.

**Expected result:** English and Icelandic progress remain independent.

### TC-009 — Verify review progression | P1

**Preconditions:** A word can be answered in the learning flow.

**Steps:**

1. Answer a word incorrectly.
2. Continue until review is due.
3. Answer it correctly on successive review opportunities.

**Expected result:** Review state advances through the configured interval stages; mastered state is reached according to the implementation.

### TC-010 — Audition sentence mask and answer entry | P0

**Preconditions:** Audition has content for selected language and level.

**Steps:**

1. Open Audition via main navigation.
2. Select a level.
3. Inspect masked sentence.
4. Enter missing words/letters as prompted.

**Expected result:** Mask corresponds to the target sentence; answer entry and validation remain usable.

### TC-011 — Audition audio disabled/enabled | P1

**Preconditions:** Audition page open.

**Steps:**

1. Turn sound off.
2. Trigger sentence playback.
3. Turn sound on.
4. Trigger playback again.

**Expected result:** Sound-off state suppresses playback; sound-on state invokes supported speech/audio path.

### TC-012 — Microphone permission denied | P1

**Preconditions:** Audition page open; browser microphone permission available.

**Steps:**

1. Set microphone permission to Block.
2. Start recording.
3. Observe UI and attempt recovery.

**Expected result:** Permission failure is handled without an uncaught crash; user can continue or retry after granting permission.

### TC-013 — Grammar theory and practice language coverage | P1

**Preconditions:** Study language set to one of en/is/de/fr.

**Steps:**

1. Open Grammar.
2. Open Theory and inspect topics.
3. Open Practice and answer a question.
4. Repeat for each study language.

**Expected result:** Three theory topics and six practice questions are available per tested language; text and feedback are localized.

### TC-014 — Full assessment contains 40 questions | P0

**Preconditions:** Study language set to en/is/de/fr.

**Steps:**

1. Open full assessment from app navigation.
2. Inspect sections/counts.
3. Complete assessment if practical.

**Expected result:** Composition is 20 vocabulary + 10 grammar + 5 reading + 5 listening = 40 questions.

### TC-015 — Reject unsupported YouTube URL | P1

**Preconditions:** Video page open.

**Steps:**

1. Enter a non-YouTube URL.
2. Submit/load video.

**Expected result:** Unsupported host is rejected with a validation message; no invalid player state is created.

### TC-016 — Load YouTube subtitles for a valid video | P1

**Preconditions:** Backend and yt-dlp dependencies available; test video has English captions.

**Steps:**

1. Open Video.
2. Add supported YouTube URL.
3. Request subtitles.
4. Inspect sentence cues.

**Expected result:** Subtitle request succeeds; returned cues have start/end/text and are usable by training flow.

### TC-017 — Validate subtitle time range | P1

**Preconditions:** Video page open; valid YouTube URL.

**Steps:**

1. Set start and end times.
2. Request subtitles.
3. Set end earlier than start and request again.

**Expected result:** Valid interval returns overlapping cues; invalid interval is rejected.

### TC-018 — Validate Admin sentence form | P1

**Preconditions:** Admin page accessible.

**Steps:**

1. Submit the empty form.
2. Enter a multiword target.
3. Enter a template with no {word}.
4. Enter a template with two placeholders.
5. Submit a valid one-word card.

**Expected result:** Invalid inputs are rejected; the valid card is saved with the selected CEFR level. The form has no field for revealed-letter positions.

### TC-019 — Persist Admin edits and custom sentences | P1

**Preconditions:** Admin page accessible; persistence profile retained.

**Steps:**

1. Edit a built-in sentence.
2. Save and reload.
3. Create a custom sentence.
4. Reload and inspect list.

**Expected result:** Built-in override and custom sentence remain present after reload.

**Known issue:** edits to the Russian sentence and Russian word of a built-in card are lost after reload. Edits and deletions in non-English courses are also not persisted.

### TC-020 — Delete Admin sentence with confirmation | P2

**Preconditions:** Admin page contains a deletable sentence.

**Steps:**

1. Select Delete.
2. Cancel confirmation and verify item remains.
3. Select Delete again and confirm.
4. Reload.

**Expected result:** Cancel preserves item; confirmation removes item and persisted state reflects deletion.

### TC-021 — Handle missing Pixabay configuration | P2

**Preconditions:** Backend running without PIXABAY_API_KEY.

**Steps:**

1. Open a card that requests an image.
2. Observe loading/error/placeholder state.

**Expected result:** Missing key returns a controlled service error; UI does not crash or block the learning flow.

### TC-022 — Handle malformed localStorage data | P2

**Preconditions:** Use isolated profile and developer tools.

**Steps:**

1. Set a relevant EWT storage key to invalid JSON.
2. Reload app.
3. Open affected page.

**Expected result:** App uses safe fallback behavior; page remains usable.

### TC-023 — Check responsive layout and keyboard operation | P2

**Preconditions:** App open in supported browser.

**Steps:**

1. Test desktop width.
2. Resize to narrow/mobile width.
3. Navigate with Tab, Enter and Space.
4. Submit a card answer.

**Expected result:** Core actions remain visible/usable; keyboard focus and answer feedback are perceivable.

### TC-024 — Check backend health and API-dependent UI | P1

**Preconditions:** Backend started on 127.0.0.1:8001.

**Steps:**

1. Request GET /health.
2. Confirm status.
3. Open a feature using an API endpoint.

**Expected result:** Health endpoint returns status=ok; frontend API request reaches backend through Vite proxy.

## Execution record template

| Field | Value to record |
|---|---|
| Build / commit | Branch and commit SHA |
| Environment | OS, browser/version, Node/Python versions |
| Language context | Interface language; study language; CEFR level |
| Test result | Pass / Fail / Blocked / Not Run |
| Evidence | Screenshot, console/network trace, API response or storage state |
| Defect reference | Issue ID, severity, reproducibility |

## Automation note

These cases are not represented as existing automated tests. Current automated coverage is limited to the Node grammar/assessment content tests. Convert cases to Cypress only after Cypress is integrated into the EWT repository; API-specific cases should use a dedicated pytest suite.
