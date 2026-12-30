import test from "node:test";
import assert from "node:assert/strict";
import {
  getLearningKey,
  migrateLearningProgress,
  recordWordAnswer,
  selectNextSentence,
} from "./learningScheduler.js";

const a1Bus = { id: "a1_012", level: "A1", word: "bus" };
const a2Bus = { id: "a2_014", level: "A2", word: "bus" };

test("identical words on different levels have independent learning keys", () => {
  assert.notEqual(getLearningKey(a1Bus), getLearningKey(a2Bus));
});

test("a failed answer starts review at stage one for that card only", () => {
  const initial = { version: 1, completedCount: 0, words: {}, stats: {} };
  const afterFailure = recordWordAnswer(initial, a2Bus, false, true, new Date("2026-12-30T12:00:00"));
  assert.deepEqual(afterFailure.words[getLearningKey(a2Bus)], {
    status: "REVIEW",
    stage: 1,
    dueAt: 6,
    order: 1,
  });
  assert.equal(afterFailure.words[getLearningKey(a1Bus)], undefined);
});

test("a new card answered correctly first try is mastered without review", () => {
  const initial = { version: 1, completedCount: 0, words: {}, stats: {} };
  const afterCorrect = recordWordAnswer(initial, a2Bus, true, true, new Date("2026-12-30T12:00:00"));
  assert.equal(afterCorrect.words[getLearningKey(a2Bus)].status, "MASTERED");
  assert.equal(afterCorrect.words[getLearningKey(a2Bus)].stage, 6);
});

test("a legacy shared word state migrates only to the first matching course card", () => {
  const legacy = {
    version: 1,
    completedCount: 12,
    words: {
      bus: { status: "REVIEW", stage: 2, dueAt: 20, order: 8 },
      unique: { status: "MASTERED", stage: 6 },
      orphan: { status: "REVIEW", stage: 1, dueAt: 18 },
    },
  };
  const migrated = migrateLearningProgress(legacy, [
    a1Bus,
    a2Bus,
    { id: "b1_001", level: "B1", word: "unique" },
  ]);
  assert.deepEqual(migrated.words[getLearningKey(a1Bus)], legacy.words.bus);
  assert.equal(migrated.words[getLearningKey(a2Bus)], undefined);
  assert.deepEqual(migrated.words["card:b1_001"], legacy.words.unique);
  assert.deepEqual(migrated.words.orphan, legacy.words.orphan);
  assert.equal("bus" in migrated.words, false);
  assert.equal("unique" in migrated.words, false);
});

test("the scheduler selects an unlearned duplicate card even when its twin is mastered", () => {
  const learningData = {
    completedCount: 10,
    words: {
      [getLearningKey(a1Bus)]: { status: "MASTERED", stage: 6 },
    },
  };
  assert.equal(selectNextSentence([a1Bus, a2Bus], learningData), a2Bus);
});

test("review selection and stage are scoped to the selected card", () => {
  const learningData = {
    completedCount: 10,
    words: {
      [getLearningKey(a2Bus)]: { status: "REVIEW", stage: 1, dueAt: 5, order: 2 },
    },
  };
  assert.equal(selectNextSentence([a1Bus, a2Bus], learningData), a2Bus);
  assert.equal(learningData.words[getLearningKey(a2Bus)].stage, 1);
});
