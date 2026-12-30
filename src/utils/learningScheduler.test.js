import test from "node:test";
import assert from "node:assert/strict";
import {
  getLearningKey,
  groupUniqueCardsByLevel,
  migrateLearningProgress,
  recordWordAnswer,
  selectNextSentence,
} from "./learningScheduler.js";

const a1Bus = { id: "a1_012", level: "A1", word: "bus" };
const a2Bus = { id: "a2_014", level: "A2", word: "BUS" };
const b2Assumptions = { id: "b2_031", level: "B2", word: "assumptions" };
const c1Assumptions = { id: "c1_006", level: "C1", word: "assumptions" };
const c1Unique = { id: "c1_007", level: "C1", word: "consequences" };

test("identical words on different levels share one normalized learning key", () => {
  assert.equal(getLearningKey(a1Bus), getLearningKey(a2Bus));
});

test("a failed answer creates one shared review record at stage one", () => {
  const after = recordWordAnswer(
    { completedCount: 0, words: {}, stats: {} },
    a2Bus,
    false,
    true,
    new Date("2026-12-30T12:00:00")
  );
  assert.deepEqual(after.words[getLearningKey(a1Bus)], {
    status: "REVIEW",
    stage: 1,
    dueAt: 6,
    order: 1,
  });
});

test("a new word answered correctly first try is mastered without review", () => {
  const after = recordWordAnswer(
    { completedCount: 0, words: {}, stats: {} },
    a2Bus,
    true,
    true,
    new Date("2026-12-30T12:00:00")
  );
  assert.equal(after.words[getLearningKey(a1Bus)].status, "MASTERED");
});

test("legacy word keys migrate to normalized shared keys", () => {
  const legacy = {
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
  assert.deepEqual(migrated.words["word:bus"], legacy.words.bus);
  assert.deepEqual(migrated.words["word:unique"], legacy.words.unique);
  assert.deepEqual(migrated.words["word:orphan"], legacy.words.orphan);
});

test("card-scoped duplicate records consolidate and MASTERED takes precedence", () => {
  const migrated = migrateLearningProgress({
    words: {
      "card:a1_012": { status: "REVIEW", stage: 2, dueAt: 20 },
      "card:a2_014": { status: "MASTERED", stage: 6 },
    },
  }, [a1Bus, a2Bus]);
  assert.equal(Object.keys(migrated.words).length, 1);
  assert.equal(migrated.words["word:bus"].status, "MASTERED");
});

test("unknown legacy card keys are retained instead of being discarded", () => {
  const orphan = { status: "REVIEW", stage: 3, dueAt: 30 };
  const migrated = migrateLearningProgress({ words: { "card:removed-card": orphan } }, []);
  assert.equal(migrated.words["card:removed-card"], orphan);
});

test("the same vocabulary card is included only in its first course level", () => {
  const grouped = groupUniqueCardsByLevel(
    [b2Assumptions, c1Assumptions, c1Unique],
    ["B2", "C1"]
  );
  assert.deepEqual(grouped.B2, [b2Assumptions]);
  assert.deepEqual(grouped.C1, [c1Unique]);
});

test("a unique C1 word can enter and progress through spaced repetition", () => {
  const grouped = groupUniqueCardsByLevel([b2Assumptions, c1Assumptions, c1Unique], ["B2", "C1"]);
  const reviewData = {
    completedCount: 10,
    words: {
      [getLearningKey(c1Unique)]: { status: "REVIEW", stage: 1, dueAt: 5, order: 2 },
    },
  };
  assert.equal(selectNextSentence(grouped.C1, reviewData), c1Unique);

  const advanced = recordWordAnswer(reviewData, c1Unique, true, true, new Date("2026-12-30T12:00:00"));
  assert.equal(advanced.words[getLearningKey(c1Unique)].stage, 2);
});

test("a mastered word is not selected again through its duplicate on another level", () => {
  const data = {
    completedCount: 10,
    words: { [getLearningKey(a1Bus)]: { status: "MASTERED", stage: 6 } },
  };
  assert.equal(selectNextSentence([a2Bus], data), null);
});

test("review selection is shared across duplicate cards and preserves its stage", () => {
  const data = {
    completedCount: 10,
    words: { [getLearningKey(a1Bus)]: { status: "REVIEW", stage: 1, dueAt: 5, order: 2 } },
  };
  assert.equal(selectNextSentence([a2Bus], data), a2Bus);
  assert.equal(data.words[getLearningKey(a2Bus)].stage, 1);
});
