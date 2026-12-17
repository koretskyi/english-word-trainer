# Learning Algorithm and Card Progression

## 1. Purpose

This document describes the learning progression at the level supported by the current codebase. The detailed scheduling rules must be updated whenever the card scheduler changes.

## 2. Learning content

Course word data is bundled in the frontend under `src/data/courses/`. The course registry and schema define the supported course structure; `wordCourses.js` contains the multilingual course data.

The supported study languages are English, Icelandic, German and French. Interface language is independent of study language.

## 3. Progress ownership

The frontend owns the learner's course state. The progress helper reads and writes versioned localStorage records. The backend does not store course progress.

## 4. Review progression

The application uses staged review intervals in its spaced-repetition workflow. The configured sequence documented for the current learning plan is:

`5 → 10 → 20 → 40 → 80 → 160`

Treat these values as the intended stage intervals, not as a guarantee that every card advances automatically after a single click. The UI's answer/retry flow and the scheduler determine whether a card advances, repeats or remains due.

## 5. Expected learner interaction

At a high level:
1. A card is presented in the selected study language.
2. The learner attempts to recall or enter the target.
3. The UI evaluates the answer and presents feedback.
4. The learning state is updated according to the result and current stage.
5. Progress is persisted in localStorage.
6. The next review is selected according to the card's current state and due schedule.

## 6. QA requirements

- Correct answer advances the card according to the configured stage rules.
- Incorrect answer does not silently count as a successful review.
- “Don't know” and retry paths reveal the correct answer and follow the intended retry behavior.
- Card order and due status remain consistent after reload.
- Progress is isolated by study language.
- New content does not corrupt existing saved progress.
- Boundary values and missing card state are handled safely.

## 7. Implementation note

This document is a functional overview. When the scheduler's exact interval calculation, timestamp fields and transition rules are finalized in code, add a transition table with the exact input state, event, output state and due-time calculation. Do not infer those details from the interval labels alone.
