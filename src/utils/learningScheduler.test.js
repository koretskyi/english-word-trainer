import test from "node:test";
import assert from "node:assert/strict";
import { getLearningKey, migrateLearningProgress, recordWordAnswer, selectNextSentence } from "./learningScheduler.js";

const a1Bus = { id: "a1_012", level: "A1", word: "bus" };
const a2Bus = { id: "a2_014", level: "A2", word: "bus" };

test("identical words on different levels share one learning key", () => {
  assert.equal(getLearningKey(a1Bus), getLearningKey(a2Bus));
});

test("a failed answer creates one shared review record at stage one", () => {
  const after = recordWordAnswer({ completedCount: 0, words: {}, stats: {} }, a2Bus, false, true, new Date("2026-12-30T12:00:00"));
  assert.deepEqual(after.words[getLearningKey(a1Bus)], { status: "REVIEW", stage: 1, dueAt: 6, order: 1 });
});

test("a new word answered correctly first try is mastered without review", () => {
  const after = recordWordAnswer({ completedCount: 0, words: {}, stats: {} }, a2Bus, true, true, new Date("2026-12-30T12:00:00"));
  assert.equal(after.words[getLearningKey(a1Bus)].status, "MASTERED");
});

test("legacy word keys migrate to normalized shared keys", () => {
  const legacy = { completedCount: 12, words: { bus: { status: "REVIEW", stage: 2, dueAt: 20 }, unique: { status: "MASTERED", stage: 6 } } };
  const migrated = migrateLearningProgress(legacy, [a1Bus, a2Bus, { id: "b1_001", word: "unique" }]);
  assert.deepEqual(migrated.words["word:bus"], legacy.words.bus);
  assert.deepEqual(migrated.words["word:unique"], legacy.words.unique);
  assert.equal(Object.keys(migrated.words).length, 2);
});

test("card-scoped duplicates consolidate and mastered state wins", () => {
  const migrated = migrateLearningProgress({ words: {
    "card:a1_012": { status: "REVIEW", stage: 2, dueAt: 20 },
    "card:a2_014": { status: "MASTERED", stage: 6 },
  } }, [a1Bus, a2Bus]);
  assert.equal(Object.keys(migrated.words).length, 1);
  assert.equal(migrated.words["word:bus"].status, "MASTERED");
});

test("a mastered word is not selected again on another level", () => {
  const data = { completedCount: 10, words: { [getLearningKey(a1Bus)]: { status: "MASTERED", stage: 6 } } };
  assert.equal(selectNextSentence([a2Bus], data), null);
});

test("review selection is shared across levels and preserves its stage", () => {
  const data = { completedCount: 10, words: { [getLearningKey(a1Bus)]: { status: "REVIEW", stage: 1, dueAt: 5, order: 2 } } };
  assert.equal(selectNextSentence([a2Bus], data), a2Bus);
  assert.equal(data.words[getLearningKey(a2Bus)].stage, 1);
});
