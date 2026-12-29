export function shuffleQuestionOptions(question, random = Math.random) {
  // Array.map passes its index as the second argument. Fall back safely if
  // this helper is ever used directly as a map callback.
  if (typeof random !== "function") random = Math.random;

  if (!question || !Array.isArray(question.options) || !Number.isInteger(question.correct)
    || question.correct < 0 || question.correct >= question.options.length) {
    return question;
  }

  const options = question.options.map((value, index) => ({
    value,
    correct: index === question.correct,
  }));
  for (let index = options.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [options[index], options[target]] = [options[target], options[index]];
  }

  return {
    ...question,
    options: options.map((item) => item.value),
    correct: options.findIndex((item) => item.correct),
  };
}

export function shuffleQuestionListOptions(questions) {
  return questions.map((question) => shuffleQuestionOptions(question));
}

export function buildFullAssessmentQuestionList(
  { vocabulary = [], grammar = [], reading = [], listening = [] },
  shuffleQuestions = (items) => [...items]
) {
  return [
    ...vocabulary,
    ...shuffleQuestions(grammar),
    ...shuffleQuestionListOptions(shuffleQuestions(reading)),
    ...shuffleQuestionListOptions(shuffleQuestions(listening)),
  ];
}
