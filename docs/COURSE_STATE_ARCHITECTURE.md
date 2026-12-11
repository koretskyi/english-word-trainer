# Course state architecture

The interface language and the language being studied are separate settings.

- `interfaceLanguage` controls UI copy only.
- `studyLanguage` selects one independent learning workspace: `en`, `is`, `de`, or `fr`.
- Changing the study language remounts the workspace. Temporary React state (active page, selected level, current card, open statistics, answer input, etc.) cannot leak from one course into another.

## Persisted state boundaries

Every course owns its own persisted records:

- card library and admin edits/deletions;
- SRS word states, completion count, daily statistics and streak;
- video library and completed-video IDs;
- sound preference;
- listening position and listening completion;
- assessment in progress and assessment history.

The shared `courseStorageKey(baseKey, language)` helper partitions ordinary localStorage records. English intentionally keeps the historical key names so existing users do not lose their current data. Other courses use separate keys in the form `<legacy-key>::course:<language>`.

SRS progress uses the versioned `english-word-trainer-learning-v2` envelope with separate `courses.en`, `courses.is`, `courses.de`, and `courses.fr` records. The old v1 learning record is read as English only and is not copied into other courses.

## Course content availability

Storage isolation does not imply that course content is ready. The registry keeps Icelandic, German and French unavailable until their real language-specific datasets and exercises are supplied. The English dataset is never shown as a substitute for another study language.

When a new course is added, it should provide its own card data, grammar, tests, listening/video material and language-specific speech recognition settings while using the same course-state boundaries.
