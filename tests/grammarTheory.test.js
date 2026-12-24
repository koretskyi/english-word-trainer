import test from "node:test";
import assert from "node:assert/strict";
import { getGrammarTheoryText, translateGrammarFormulaLabels } from "../src/i18n/grammarTheory.js";

test("grammar explanations are available in all six interface languages", () => {
  for (const language of ["ru", "uk", "en", "is", "de", "fr"]) {
    for (const topicIndex of [0, 1, 2]) {
      const [description, tip] = getGrammarTheoryText(language, topicIndex);
      assert.ok(description.length > 10);
      assert.ok(tip.length > 10);
    }
  }
});

test("grammar formula labels follow the interface language", () => {
  assert.match(translateGrammarFormulaLabels("Positive: subject + verb\nNegative: do not + verb\nQuestion: do + subject?", "ru"), /^Утверждение:/);
  assert.match(translateGrammarFormulaLabels("Aussage: Subjekt + Verb", "de"), /^Aussage:/);
  assert.match(translateGrammarFormulaLabels("Affirmation : sujet + verbe", "fr"), /^Affirmation:/);
});
