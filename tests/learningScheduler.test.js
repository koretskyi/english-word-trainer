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
