import { useEffect, useState } from "react";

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
,

  {
    type: "reading", level: "A2",
    passage: "Emma started a new job on Monday. She usually takes the bus, but it was late that morning. She got off two stops early and walked to the office. She arrived at 8:45, just five minutes before her first meeting.",
    prompt: "Why did Emma walk to the office?",
    options: ["Her bus was late.", "She wanted to buy breakfast.", "The office was closed.", "She missed her meeting."],
    correct: 0,
    note: "The bus was late, so Emma got off early and walked the rest of the way."
  },
  {
    type: "reading", level: "A2",
    passage: "Tom went to the cinema with his sister on Saturday. Their film started at half past six. They bought popcorn and found their seats. Tom turned off his phone because he did not want to disturb the people around him. They both enjoyed the funny ending.",
    prompt: "Why did Tom turn off his phone?",
    options: ["The battery was empty.", "He did not want to disturb other people.", "His sister asked him to leave.", "The film was too long."],
    correct: 1,
    note: "Tom turned off his phone so that it would not disturb other people in the cinema."
  },
  {
    type: "reading", level: "B1",
    passage: "Maya had planned to take the earlier train, but a colleague called just as she was leaving. By the time she reached the station, the next train was the only realistic option.",
    prompt: "Why did Maya miss the train she had originally planned to take?",
    options: ["A colleague's call delayed her departure.", "The earlier train was cancelled unexpectedly.", "She deliberately changed her travel plans.", "The station was further away than she expected."],
    correct: 0,
    note: "The passage links the colleague's call with her late arrival. It does not say the train was cancelled or that she changed her mind."
  },
  {
    type: "reading", level: "B2",
    passage: "The council described the cycle-lane scheme as a success because weekday bicycle traffic had risen by 18%. However, the figures were collected during a month when roadworks had significantly restricted car access to the city centre.",
    prompt: "What is the main weakness in the council's conclusion?",
    options: ["The increase may have been influenced by a temporary change in car access.", "The figures measure weekend travel rather than weekday commuting.", "The scheme was evaluated before any cycle lanes were introduced.", "The council has ignored evidence that bicycle use declined overall."],
    correct: 0,
    note: "The roadworks are a confounding factor: they may partly explain the rise, so the figures alone do not establish the scheme's effect."
  },
  {
    type: "reading", level: "B2",
    passage: "Although the museum's new audio guide was praised for making the collection more accessible, several visitors complained that its detailed commentary encouraged them to follow a fixed route. The museum is now considering shorter, optional recordings.",
    prompt: "What problem are the proposed shorter recordings most likely intended to address?",
    options: ["Visitors feel less free to explore the collection at their own pace.", "The current recordings contain too little historical information.", "The audio guide is difficult to use for visitors with hearing loss.", "Visitors are unable to choose which language they listen to."],
    correct: 0,
    note: "The complaint concerns the guide directing visitors along a fixed route. Optional shorter recordings could give them more control over how they explore."
  },
  {
    type: "reading", level: "C1",
    source: "Adapted from Vox, “How a traffic-clogged city became a model for urban cycling”",
    sourceUrl: "https://www.vox.com/future-perfect/512185/urban-cycling-commuting-infrastructure-bogota",
    passage: "Bogotá has spent decades making cycling a normal part of city life. It now has more than 600 kilometres of cycle routes, and hundreds of thousands of people use them every day. But the progress has not made cycling completely safe: dozens of cyclists were killed in traffic in 2024. The city’s experience suggests that building bike lanes can change how people travel, but the routes also need to be safe, connected and properly maintained.",
    prompt: "What is the main point of the passage?",
    options: ["More people cycling does not remove the need to improve road safety.", "Bogotá has decided to replace all buses with bicycles.", "The city’s cycling network has reduced the number of daily journeys.", "Most people in Bogotá use bicycles only at weekends."],
    correct: 0,
    note: "The passage recognises the growth of cycling while stressing that safety and good infrastructure remain important."
  },
  {
    type: "reading", level: "C1",
    source: "Adapted from The Guardian, review of the film “Hamnet”",
    sourceUrl: "https://www.theguardian.com/film/2026/jan/06/hamnet-review-paul-mescal-jessie-buckley-shakespeare-hamlet",
    passage: "The film Hamnet imagines how the death of Shakespeare’s young son may have affected the writer and his family. It connects their private loss with the emotions later found in Hamlet. The idea gives the story a strong emotional centre, but it remains an interpretation: there is no clear historical proof that the death directly inspired the play.",
    prompt: "Why should the film’s central idea be treated as an interpretation rather than a proven fact?",
    options: ["The historical record does not confirm a direct link between the family tragedy and the play.", "Shakespeare wrote Hamlet before his son was born.", "The film is based entirely on a modern fictional character.", "The director has said that the events never took place."],
    correct: 0,
    note: "The film offers a possible emotional explanation, but the available historical evidence cannot prove that this event directly inspired Hamlet."
  }
];

const TOPICS = ["Present Simple", "Present Continuous", "Present Perfect", "Present Perfect Continuous", "Passive Voice"];

export default function GrammarTestPage() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);
  const [started, setStarted] = useState(false);
  const [startedAt, setStartedAt] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finalTime, setFinalTime] = useState(0);

  useEffect(() => {
    if (!started || finished || !startedAt) return undefined;
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, finished, startedAt]);

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const seconds = (totalSeconds % 60).toString().padStart(2, "0");
    return minutes + ":" + seconds;
  }

  function startTest() {
    const now = Date.now();
    setStartedAt(now);
    setElapsedSeconds(0);
    setStarted(true);
  }
  const question = QUESTIONS[index];
  const progress = Math.round((answers.length / QUESTIONS.length) * 100);

  function answerQuestion(optionIndex) {
    const nextAnswers = [...answers, { correct: optionIndex === question.correct, selected: optionIndex, correctOption: question.correct, questionIndex: index }];
    setAnswers(nextAnswers);
    if (index === QUESTIONS.length - 1) {
      setFinalTime(Math.floor((Date.now() - startedAt) / 1000));
      setFinished(true);
    }
    else setIndex((value) => value + 1);
  }
  function restart() { setIndex(0); setAnswers([]); setFinished(false); setStarted(false); setStartedAt(null); setElapsedSeconds(0); setFinalTime(0); }

  if (finished) {
    const score = answers.filter((answer) => answer.correct).length;
    return (
      <section className="panel grammar-panel">
        <p className="eyebrow">ПРОВЕРКА ЗНАНИЙ</p>
        <h2>Тест завершён</h2>
        <div className="grammar-result-score">{score} из {QUESTIONS.length}</div>
        <p className="grammar-result-caption">Правильных ответов</p>
        <div className="grammar-completion-time">Время прохождения: <strong>{formatTime(finalTime)}</strong></div>
        <div className="grammar-topic-results">
          {TOPICS.map((topic) => {
            const topicQuestions = QUESTIONS.map((item, questionIndex) => ({ ...item, questionIndex })).filter((item) => item.topic === topic);
            const topicCorrect = topicQuestions.filter((item) => answers[item.questionIndex]?.correct).length;
            return <div className="grammar-topic-result" key={topic}><span>{topic}</span><strong>{topicCorrect}/{topicQuestions.length}</strong></div>;
          })}
          <div className="grammar-topic-result"><span>Понимание текста</span><strong>{answers.filter((answer) => QUESTIONS[answer.questionIndex]?.type === "reading" && answer.correct).length}/7</strong></div>
        </div>
        <button className="button button-primary" type="button" onClick={restart}>Пройти ещё раз</button>
      </section>
    );
  }

  if (!started) {
    return (
      <section className="panel grammar-panel grammar-test-start">
        <p className="eyebrow">ГОТОВ К ПРАКТИКЕ?</p>
        <h2>{QUESTIONS.length} заданий</h2>
        <p className="grammar-intro-copy">10 заданий по грамматике и 7 текстов на понимание — от A2 до C1. Время будет засекаться с момента старта. Ограничения по времени нет.</p>
        <button className="button button-primary grammar-submit" type="button" onClick={startTest}>Начать тест</button>
      </section>
    );
  }

  return (
    <section className="panel grammar-panel">
      <div className="card-topline">
        <span>Вопрос {index + 1} из {QUESTIONS.length}</span>
        <span className="grammar-live-time">Время: <strong>{formatTime(elapsedSeconds)}</strong></span>
        <span className="level-badge">{question.type === "reading" ? question.level + " · Чтение" : question.topic}</span>
      </div>
      <div className="learning-progress-card" aria-label={"Прогресс теста: " + progress + "%"}>
        <div className="learning-progress-heading"><span>Прогресс</span><strong>{progress}%</strong></div>
        <div className="learning-progress-track"><div className="learning-progress-fill" style={{ width: progress + "%" }} /></div>
      </div>
      {question.type === "reading" ? (
        <>
          <p className="eyebrow">ПРОЧИТАЙ ТЕКСТ И ОТВЕТЬ НА ВОПРОС</p>
          <div className="grammar-reading-passage">{question.passage}</div>
          {question.source && <p className="grammar-source">Источник: <a href={question.sourceUrl} target="_blank" rel="noreferrer">{question.source}</a></p>}
          <h2 className="grammar-question">{question.prompt}</h2>
        </>
      ) : (
        <>
          <p className="eyebrow">ВЫБЕРИ ПРАВИЛЬНЫЙ ПЕРЕВОД</p>
          <h2 className="grammar-question">{question.russian}</h2>
        </>
      )}
      <div className="grammar-options">
        {question.options.map((option, optionIndex) => (
          <button type="button" key={option} className="grammar-option" onClick={() => answerQuestion(optionIndex)}>
            <span className="grammar-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
            <span>{question.type === "reading" ? option : renderComparedSentence(option, getSharedWords(question.options))}</span>
          </button>
        ))}
      </div>
      <p className="grammar-test-footnote">После ответа откроется следующий вопрос. Результат не влияет на прогресс в разделе «Слова».</p>
    </section>
  );
}
