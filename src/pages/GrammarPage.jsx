import { useState } from "react";

function normalizeWord(part) {
  return part.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9'-]+$/gi, "");
}
function getSharedWords(options) {
  const wordSets = options.map((option) => new Set(option.split(/\s+/).map(normalizeWord).filter(Boolean)));
  return new Set([...wordSets[0]].filter((word) => word && wordSets.every((set) => set.has(word))));
}
function renderComparedSentence(sentence, sharedWords) {
  return sentence.split(/(\s+)/).map((part, index) => {
    if (!part || /^\s+$/.test(part)) return part;
    const word = normalizeWord(part);
    return sharedWords.has(word) ? part : <span className="grammar-difference" key={index}>{part}</span>;
  });
}

const QUESTIONS = [
  {
    topic: "Present Simple",
    russian: "Она обычно ездит на работу на автобусе.",
    options: [
      "She usually goes to work by bus.",
      "She is usually going to work by bus.",
      "She has usually gone to work by bus.",
      "She usually go to work by bus."
    ],
    correct: 0,
    note: "Present Simple описывает привычки и регулярные действия. С he/she/it к глаголу обычно добавляется -s."
  },
  {
    topic: "Present Simple",
    russian: "Ты часто готовишь дома?",
    options: [
      "Are you often cooking at home?",
      "Do you often cook at home?",
      "Have you often cooked at home?",
      "Does you often cook at home?"
    ],
    correct: 1,
    note: "Вопрос в Present Simple строится с do/does, а основной глагол остаётся в начальной форме."
  },
  {
    topic: "Present Continuous",
    russian: "Сейчас они обсуждают новый проект.",
    options: [
      "They discuss a new project now.",
      "They have discussed a new project now.",
      "They are discussing a new project now.",
      "They were discussing a new project now."
    ],
    correct: 2,
    note: "Действие происходит прямо сейчас: am/is/are + глагол с окончанием -ing."
  },
  {
    topic: "Present Continuous",
    russian: "Я сейчас не смотрю телевизор.",
    options: [
      "I don't watch TV now.",
      "I haven't watched TV now.",
      "I'm not watching TV now.",
      "I not watching TV now."
    ],
    correct: 2,
    note: "Отрицание Present Continuous: am/is/are + not + глагол с -ing."
  },
  {
    topic: "Present Perfect",
    russian: "Мы уже закончили работу.",
    options: [
      "We already finished the work.",
      "We have already finished the work.",
      "We are already finishing the work.",
      "We have already been finishing the work."
    ],
    correct: 1,
    note: "Present Perfect связывает завершённое действие с настоящим результатом: have/has + третья форма глагола."
  },
  {
    topic: "Present Perfect",
    russian: "Она уже отправила отчёт?",
    options: [
      "Did she send the report yet?",
      "Is she sending the report yet?",
      "Has she sent the report yet?",
      "Has she send the report yet?"
    ],
    correct: 2,
    note: "В вопросе Present Perfect have/has ставится перед подлежащим, затем используется третья форма глагола."
  },
  {
    topic: "Present Perfect Continuous",
    russian: "Я жду автобус уже двадцать минут.",
    options: [
      "I wait for the bus for twenty minutes.",
      "I have waited for the bus twenty minutes ago.",
      "I have been waiting for the bus for twenty minutes.",
      "I am waiting for the bus since twenty minutes."
    ],
    correct: 2,
    note: "Подчеркни длительность действия, которое началось раньше и продолжается сейчас: have/has been + -ing."
  },
  {
    topic: "Present Perfect Continuous",
    russian: "Он работает здесь с января.",
    options: [
      "He works here since January.",
      "He has been working here since January.",
      "He is working here since January.",
      "He has working here from January."
    ],
    correct: 1,
    note: "Since указывает начальную точку периода; действие продолжается до настоящего момента."
  },
  {
    topic: "Passive Voice",
    russian: "Этот мост построили в 1998 году.",
    options: [
      "They built this bridge in 1998.",
      "This bridge has built in 1998.",
      "This bridge was built in 1998.",
      "This bridge is building in 1998."
    ],
    correct: 2,
    note: "В Passive Voice объект становится подлежащим. Для завершённого действия в прошлом используется was/were + третья форма."
  },
  {
    topic: "Passive Voice",
    russian: "Когда была основана эта компания?",
    options: [
      "When did this company found?",
      "When was this company founded?",
      "When has this company founded?",
      "When is this company found?"
    ],
    correct: 1,
    note: "Вопрос в Past Simple Passive: вопросительное слово + was/were + подлежащее + третья форма."
  }
];

export default function GrammarPage() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);
  const question = QUESTIONS[index];
  const correctCount = answers.filter((answer) => answer.correct).length;

  function answerQuestion(optionIndex) {
    const nextAnswers = [...answers, {
      correct: optionIndex === question.correct,
      selected: optionIndex,
      correctOption: question.correct
    }];
    setAnswers(nextAnswers);
    if (index === QUESTIONS.length - 1) {
      setFinished(true);
    } else {
      setIndex((value) => value + 1);
    }
  }

  function restart() {
    setIndex(0);
    setAnswers([]);
    setFinished(false);
  }

  if (finished) {
    const score = answers.filter((answer) => answer.correct).length;
    return (
      <section className="panel grammar-panel">
        <p className="eyebrow">ГРАММАТИЧЕСКИЙ ТЕСТ</p>
        <h2>Тест завершён</h2>
        <div className="grammar-result-score">{score} из {QUESTIONS.length}</div>
        <p className="grammar-result-caption">Правильных ответов</p>
        <div className="grammar-progress-track">
          <div className="grammar-progress-fill" style={{ width: `${(score / QUESTIONS.length) * 100}%` }} />
        </div>
        <div className="grammar-topic-results">
          {["Present Simple", "Present Continuous", "Present Perfect", "Present Perfect Continuous", "Passive Voice"].map((topic) => {
            const topicQuestions = QUESTIONS.map((item, questionIndex) => ({ ...item, questionIndex }))
              .filter((item) => item.topic === topic);
            const topicCorrect = topicQuestions.filter((item) => answers[item.questionIndex]?.correct).length;
            return (
              <div className="grammar-topic-result" key={topic}>
                <span>{topic}</span>
                <strong>{topicCorrect}/{topicQuestions.length}</strong>
              </div>
            );
          })}
        </div>
        <button className="button button-primary" type="button" onClick={restart}>Пройти ещё раз</button>
      </section>
    );
  }

  return (
    <section className="panel grammar-panel">
      <div className="card-topline">
        <span>Вопрос {index + 1} из {QUESTIONS.length}</span>
        <span className="level-badge">{question.topic}</span>
      </div>
      <div className="learning-progress-card" aria-label={`Прогресс теста: ${Math.round(((index + 1) / QUESTIONS.length) * 100)}%`}>
        <div className="learning-progress-heading">
          <span>Прогресс</span>
          <strong>{Math.round(((index + 1) / QUESTIONS.length) * 100)}%</strong>
        </div>
        <div className="learning-progress-track">
          <div className="learning-progress-fill" style={{ width: `${((index + 1) / QUESTIONS.length) * 100}%` }} />
        </div>
      </div>
      <p className="eyebrow">ВЫБЕРИ ПРАВИЛЬНЫЙ ПЕРЕВОД</p>
      <h2 className="grammar-question">{question.russian}</h2>
      <div className="grammar-options">
        {question.options.map((option, optionIndex) => (
          <button
            type="button"
            key={option}
            className="grammar-option"
            onClick={() => answerQuestion(optionIndex)}
          >
            <span className="grammar-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
            <span>{renderComparedSentence(option, getSharedWords(question.options))}</span>
          </button>
        ))}
      </div>
      <p className="grammar-test-footnote">После ответа откроется следующий вопрос. Результат не влияет на прогресс в разделе «Слова».</p>
    </section>
  );
}
