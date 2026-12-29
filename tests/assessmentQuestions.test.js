import test from "node:test";
import assert from "node:assert/strict";
import { buildFullAssessmentQuestionList, shuffleQuestionListOptions, shuffleQuestionOptions } from "../src/utils/assessmentQuestions.js";
import { ASSESSMENT_CONTENT } from "../src/data/grammar/assessmentContent.js";
import { GRAMMAR_QUESTIONS } from "../src/data/grammar/languageQuestions.js";

test("shuffles reading/listening options while preserving the correct answer", () => {
  const question = {
    type: "reading",
    options: ["wrong A", "correct answer", "wrong B", "wrong C"],
    correct: 1,
  };
  const shuffled = shuffleQuestionOptions(question, () => 0);

  assert.notDeepEqual(shuffled.options, question.options);
  assert.deepEqual([...shuffled.options].sort(), [...question.options].sort());
  assert.equal(shuffled.options[shuffled.correct], "correct answer");
  assert.equal(question.options[question.correct], "correct answer");
});


test("shuffles every question in a list without passing the array index as random", () => {
  const questions = [
    { options: ["wrong", "right"], correct: 1 },
    { options: ["right", "wrong"], correct: 0 },
  ];
  const shuffled = shuffleQuestionListOptions(questions);

  assert.equal(shuffled.length, 2);
  assert.equal(shuffled[0].options[shuffled[0].correct], "right");
  assert.equal(shuffled[1].options[shuffled[1].correct], "right");
});


test("builds all 40 questions for every supported assessment language", () => {
  for (const language of ["en", "de", "is", "fr"]) {
    const content = ASSESSMENT_CONTENT[language];
    const questions = buildFullAssessmentQuestionList({
      vocabulary: content.vocabulary,
      grammar: GRAMMAR_QUESTIONS[language],
      reading: content.reading,
      listening: content.listening,
    });

    assert.equal(questions.length, 40, language);
    for (const question of [...questions.filter((item) => item.type === "reading" || item.type === "listening")]) {
      assert.equal(question.options[question.correct] != null, true, language);
    }
  }
});


test("shuffleQuestionOptions is safe when passed directly to Array.map", () => {
  const questions = [
    { options: ["wrong", "right"], correct: 1 },
    { options: ["right", "wrong"], correct: 0 },
  ];

  const shuffled = questions.map(shuffleQuestionOptions);

  assert.equal(shuffled.length, 2);
  assert.equal(shuffled[0].options[shuffled[0].correct], "right");
  assert.equal(shuffled[1].options[shuffled[1].correct], "right");
});
