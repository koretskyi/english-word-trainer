import test from "node:test";
import assert from "node:assert/strict";
import { formatWordCount, getCountCategory } from "../src/i18n/plurals.js";

test("Russian and Ukrainian use one/few/many forms", () => {
  assert.equal(formatWordCount("ru", 1), "1 слово");
  assert.equal(formatWordCount("ru", 2), "2 слова");
  assert.equal(formatWordCount("ru", 5), "5 слов");
  assert.equal(formatWordCount("ru", 21), "21 слово");
  assert.equal(formatWordCount("ru", 22), "22 слова");
  assert.equal(formatWordCount("uk", 21), "21 слово");
  assert.equal(formatWordCount("uk", 22), "22 слова");
});

test("English and other supported languages use Intl.PluralRules", () => {
  assert.equal(formatWordCount("en", 1), "1 word");
  assert.equal(formatWordCount("en", 2), "2 words");
  assert.equal(formatWordCount("de", 1), "1 Wort");
  assert.equal(formatWordCount("de", 2), "2 Wörter");
  assert.equal(formatWordCount("fr", 1), "1 mot");
  assert.equal(formatWordCount("fr", 2), "2 mots");
  assert.equal(getCountCategory("ru", 21), "one");
  assert.equal(getCountCategory("ru", 22), "few");
  assert.equal(getCountCategory("ru", 25), "many");
});
