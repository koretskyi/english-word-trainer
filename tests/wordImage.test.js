import test from "node:test";
import assert from "node:assert/strict";
import { getWordImageKey } from "../src/utils/wordImage.js";
import { WORD_COURSES } from "../src/data/courses/wordCourses.js";

test("uses the English source card ID for every translated vocabulary card", () => {
  const english = { id: "a1_001", word: "apple" };
  const icelandic = { id: "is_a1_001", sourceId: "a1_001", word: "epli" };
  const german = { id: "de_a1_001", sourceId: "a1_001", word: "Apfel" };
  const french = { id: "fr_a1_001", sourceId: "a1_001", word: "pomme" };

  assert.deepEqual(
    [english, icelandic, german, french].map(getWordImageKey),
    ["a1_001", "a1_001", "a1_001", "a1_001"]
  );
});


test("localized courses share the same canonical English image search context", () => {
  const cards = ["is", "de", "fr"].map((language) =>
    WORD_COURSES[language].find((card) => card.sourceId === "a1_001")
  );

  assert.ok(cards.every(Boolean));
  assert.equal(new Set(cards.map((card) => card.imageWord)).size, 1);
  assert.equal(new Set(cards.map((card) => card.pixabayQuery)).size, 1);
});
