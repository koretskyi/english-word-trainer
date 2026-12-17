# Course State Architecture

## 1. Purpose

Course state is stored in the browser, not in the FastAPI backend. The current storage design keeps learning progress separated by study language.

## 2. Storage boundary

**Owner:** browser localStorage for the active browser profile and origin.

Consequences:
- State is available after a page reload in the same browser profile.
- State is not automatically shared with another browser or device.
- Clearing site data can remove progress.
- There is no user account to associate progress with a server-side identity.

## 3. Main progress record

The current versioned learning key is:

`english-word-trainer-learning-v2`

The expected high-level structure is:

```json
{
  "version": 2,
  "courses": {
    "en": { "version": 1, "words": {} },
    "is": { "version": 1, "words": {} },
    "de": { "version": 1, "words": {} },
    "fr": { "version": 1, "words": {} }
  }
}
```

This is a structural illustration; individual word records depend on the learning implementation.

Each course progress record has its own `version: 1` and a `words` object.

## 4. Legacy migration

The legacy key is `english-word-trainer-learning-v1`.

- Legacy progress is treated as English progress only.
- It is not copied into Icelandic, German or French.
- On the first write to the new structure, the legacy English record is copied forward if no English record exists.
- The legacy key is intentionally retained to allow rollback to an older application build without immediate data loss.

## 5. Other feature-specific state

The application also uses separate keys for sentence content, audition position/progress, assessment state, video progress/library and audio preferences. Some keys are language-scoped through the `courseStorageKey` helper.

Examples observed in the code:
- `english-word-trainer.sentences.v1` — saved sentence collection.
- `english-word-trainer-audition-progress-v1` — audition progress.
- `english-word-trainer-audition-position-v1` — audition position.
- `english-word-trainer-assessment-v1` — assessment state.
- `english-word-trainer-audio` — audio preference, scoped by study language through the helper.
- `english-word-trainer-learning-v2` — versioned course progress.

The exact key inventory should be updated when new storage keys are introduced.

## 6. Data integrity rules

1. Only supported study languages may be read or written by the course progress helpers.
2. A progress record must have the expected version and a `words` object.
3. A write for one language preserves other language records.
4. Invalid JSON must not crash application initialization.
5. Migration must not overwrite valid new-format progress.
6. Legacy English progress must never appear as progress for another language.

## 7. QA focus

- Fresh install / no progress.
- Existing v1 English progress migration.
- Existing v2 progress for multiple languages.
- Write to one language while preserving others.
- Invalid JSON and malformed records.
- Reload and browser restart.
- Clear localStorage and recovery behavior.
- Storage quota or write failures where practical to simulate.
