import test from "node:test";
import assert from "node:assert/strict";
import { shuffleQuestionOptions } from "../src/utils/assessmentQuestions.js";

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
