import test from "node:test";
import assert from "node:assert/strict";
import { getWordImageKey, getLegacyWordImageQueries, shouldAllowLegacyImageMigration } from "../src/utils/wordImage.js";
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


test("legacy image queries include word and sentence pairs from every language", () => {
  const queries = getLegacyWordImageQueries({
    word: "Apfel",
    imageWord: "apple",
    englishTemplate: "Ich esse jeden Tag einen Apfel.",
    translations: {
      en: { word: "apple", sentence: "I eat an apple every day." },
      is: { word: "epli", sentence: "Ég borða epli á hverjum degi." },
      fr: { word: "pomme", sentence: "Je mange une pomme chaque jour." },
    },
  });

  assert.ok(queries.includes("Apfel Ich esse jeden Tag einen Apfel."));
  assert.ok(queries.includes("apple I eat an apple every day."));
  assert.ok(queries.includes("apple Ég borða epli á hverjum degi."));
  assert.ok(queries.includes("epli Ég borða epli á hverjum degi."));
  assert.ok(queries.includes("pomme Je mange une pomme chaque jour."));
  assert.ok(queries.includes("apple Ich esse jeden Tag einen Apfel."));
});

test("legacy image migration is disabled when the admin changes pixabayQuery", () => {
  const source = { id: "a1_001", pixabayQuery: "red fruit" };
  const edited = { ...source, pixabayQuery: "pear green fruit" };

  assert.equal(shouldAllowLegacyImageMigration(source, [source]), true);
  assert.equal(shouldAllowLegacyImageMigration(edited, [source]), false);
});
