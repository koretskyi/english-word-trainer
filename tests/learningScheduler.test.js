import test from "node:test";
import assert from "node:assert/strict";
import { normalizeWord, selectNextSentence, REVIEW_INTERVALS } from "../src/utils/learningScheduler.js";

const cards = [
  { id: "new-1", word: "apple" },
  { id: "review-1", word: "banana" },
  { id: "review-2", word: "cherry" },
];

test("normalizes words consistently", () => {
  assert.equal(normalizeWord("  APPLE "), "apple");
});

test("selects a due review before a new word", () => {
  const selected = selectNextSentence(cards, {
    completedCount: 12,
    words: {
      banana: { status: "REVIEW", dueAt: 10, order: 4 },
      cherry: { status: "REVIEW", dueAt: 12, order: 5 },
    },
  });
  assert.equal(selected.id, "review-1");
});

test("allows an early practice repeat of the nearest upcoming review", () => {
  const selected = selectNextSentence(cards.slice(1), {
    completedCount: 9,
    words: {
      banana: { status: "REVIEW", dueAt: 10, order: 1 },
      cherry: { status: "REVIEW", dueAt: 14, order: 2 },
    },
  });
  assert.equal(selected.id, "review-1");
});

test("selects a new word when no review is due", () => {
  const selected = selectNextSentence(cards, {
    completedCount: 9,
    words: { banana: { status: "REVIEW", dueAt: 10, order: 1 } },
  });
  assert.equal(selected.id, "new-1");
});

test("keeps the configured spaced-repetition intervals", () => {
  assert.deepEqual([...REVIEW_INTERVALS], [5, 10, 20, 40, 80, 160]);
});


test("does not immediately repeat an early review already practiced this session", () => {
  const selected = selectNextSentence(cards.slice(1), {
    completedCount: 9,
    words: {
      banana: { status: "REVIEW", dueAt: 10, order: 1 },
      cherry: { status: "REVIEW", dueAt: 14, order: 2 },
    },
  }, ["banana"]);
  assert.equal(selected.id, "review-2");
});


test("early repeats advance the global count without changing the word's SRS stage", async () => {
  const { recordWordAnswer } = await import("../src/utils/learningScheduler.js");
  const previous = {
    version: 1,
    completedCount: 9,
    words: {
      banana: { status: "REVIEW", stage: 2, dueAt: 15, order: 4 },
    },
    stats: {
      totalAnswers: 8,
      correctAnswers: 6,
      streak: 2,
      daily: { date: "2026-12-30", count: 2 },
    },
  };

  const next = recordWordAnswer(previous, "banana", true, false, new Date(2026, 11, 30));

  assert.equal(next.completedCount, 10);
  assert.deepEqual(next.words.banana, previous.words.banana);
  assert.equal(next.stats.totalAnswers, 9);
  assert.equal(next.stats.correctAnswers, 7);
  assert.equal(next.stats.daily.count, 3);
});

test("an early repeat can make a scheduled review due", async () => {
  const { recordWordAnswer } = await import("../src/utils/learningScheduler.js");
  const previous = {
    completedCount: 9,
    words: { banana: { status: "REVIEW", stage: 2, dueAt: 10, order: 1 } },
    stats: {},
  };
  const next = recordWordAnswer(previous, "banana", true, false, new Date(2026, 11, 30));
  const selected = selectNextSentence(cards.slice(1), next);
  assert.equal(next.completedCount, 10);
  assert.equal(selected.id, "review-1");
});
