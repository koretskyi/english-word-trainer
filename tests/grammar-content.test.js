import test from "node:test";
import assert from "node:assert/strict";
import { SIMPLE_TENSES, SIMPLE_TENSE_QUESTIONS } from "../src/data/grammar/simpleTenses.js";
import { GRAMMAR_QUESTIONS } from "../src/data/grammar/languageQuestions.js";
import { ASSESSMENT_CONTENT } from "../src/data/grammar/assessmentContent.js";

const LANGUAGES = ["en", "is", "de", "fr"];

test("all study languages have localized simple grammar theory and practice", () => {
  for (const language of LANGUAGES) {
    assert.equal(SIMPLE_TENSES[language]?.length, 3, language + ": expected 3 theory topics");
    assert.equal(SIMPLE_TENSE_QUESTIONS[language]?.length, 6, language + ": expected 6 practice questions");
    for (const topic of SIMPLE_TENSES[language]) {
      assert.ok(topic.title?.trim(), language + ": empty topic title");
      assert.ok(topic.description?.trim(), language + ": empty topic description");
      assert.ok(topic.formula?.trim(), language + ": empty formula");
      assert.ok(topic.examples?.length >= 2, language + ": missing examples");
      assert.ok(topic.tip?.trim(), language + ": empty tip");
    }
    for (const question of SIMPLE_TENSE_QUESTIONS[language]) {
      assert.ok(question.russian?.trim(), language + ": missing localized prompt");
      assert.equal(question.options?.length, 4, language + ": expected four answer options");
      assert.ok(question.correct >= 0 && question.correct < question.options.length, language + ": invalid correct answer");
      assert.ok(question.note?.trim(), language + ": missing explanation");
    }
  }
});

test("all study languages have complete localized grammar assessment questions", () => {
  for (const language of LANGUAGES) {
    const questions = GRAMMAR_QUESTIONS[language];
    assert.equal(questions?.length, 10, language + ": expected 10 grammar assessment questions");
    for (const question of questions) {
      assert.ok(question.topic?.trim(), language + ": missing grammar topic");
      assert.ok(question.russian?.trim(), language + ": missing localized question");
      assert.equal(question.options?.length, 4, language + ": expected four answer options");
      assert.ok(question.correct >= 0 && question.correct < question.options.length, language + ": invalid correct answer");
      assert.ok(question.note?.trim(), language + ": missing explanation");
    }
  }
});

test("each full assessment has exactly 40 questions with the expected section sizes", () => {
  for (const language of LANGUAGES) {
    const content = ASSESSMENT_CONTENT[language];
    assert.ok(content, language + ": missing assessment content");
    assert.equal(content.vocabulary?.length, 20, language + ": expected 20 vocabulary questions");
    assert.equal(content.reading?.length, 5, language + ": expected 5 reading questions");
    assert.equal(content.listening?.length, 5, language + ": expected 5 listening questions");
    for (const question of [...content.vocabulary, ...content.reading, ...content.listening]) {
      assert.ok(question.id, language + ": missing stable question id");
      assert.ok(question.note?.trim(), language + ": missing answer explanation");
      if (question.type !== "vocabulary") {
        assert.ok(question.prompt?.trim(), language + ": missing localized prompt");
        assert.equal(question.options?.length, 4, language + ": expected four answer options");
        assert.ok(question.correct >= 0 && question.correct < question.options.length, language + ": invalid correct answer");
      } else {
        assert.ok(question.word?.trim() && question.meaning?.trim(), language + ": incomplete vocabulary item");
      }
    }
    assert.equal(content.vocabulary.length + GRAMMAR_QUESTIONS[language].length + content.reading.length + content.listening.length, 40);
  }
});
