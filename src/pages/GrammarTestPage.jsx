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


const VOCABULARY_BANK = [
  { level: "A1", word: "borrow", russian: "брать взаймы", options: ["borrow", "lend", "bring", "take"], query: "person borrowing a book from a library" },
  { level: "A1", word: "quiet", russian: "тихий / спокойный", options: ["quiet", "quite", "quick", "quit"], query: "quiet peaceful reading room in a library" },
  { level: "A1", word: "thirsty", russian: "испытывающий жажду", options: ["thirsty", "hungry", "tired", "sleepy"], query: "person drinking a glass of water after a walk" },
  { level: "A1", word: "cheap", russian: "дешёвый", options: ["cheap", "cheerful", "clean", "cheer"], query: "low price tag on an everyday product" },
  { level: "A1", word: "early", russian: "рано / ранний", options: ["early", "easily", "nearly", "always"], query: "sunrise over a town early in the morning" },

  { level: "A2", word: "crowded", russian: "переполненный / многолюдный", options: ["crowded", "empty", "busy", "narrow"], query: "crowded public bus during rush hour" },
  { level: "A2", word: "improve", russian: "улучшать", options: ["improve", "increase", "develop", "repair"], query: "student improving skills while studying" },
  { level: "A2", word: "instead", russian: "вместо этого", options: ["instead", "rather", "although", "unless"], query: "person choosing tea instead of coffee" },
  { level: "A2", word: "appointment", russian: "встреча / запись на приём", options: ["appointment", "application", "opportunity", "agreement"], query: "calendar showing a scheduled doctor appointment" },
  { level: "A2", word: "complain", russian: "жаловаться", options: ["complain", "explain", "contain", "compare"], query: "customer politely making a complaint at a service desk" },

  { level: "B1", word: "avoid", russian: "избегать", options: ["avoid", "prevent", "deny", "escape"], query: "person avoiding an obstacle on a path" },
  { level: "B1", word: "require", russian: "требовать / нуждаться", options: ["require", "request", "provide", "allow"], query: "workplace checklist of required documents" },
  { level: "B1", word: "maintain", russian: "поддерживать / сохранять", options: ["maintain", "remain", "repair", "obtain"], query: "mechanic maintaining a machine" },
  { level: "B1", word: "benefit", russian: "преимущество / польза", options: ["benefit", "feature", "purpose", "effort"], query: "person enjoying the benefits of exercise outdoors" },
  { level: "B1", word: "approach", russian: "подход / способ", options: ["approach", "attitude", "attempt", "outcome"], query: "team discussing a project strategy around a table" },

  { level: "B2", word: "reluctant", russian: "неохотно согласный", options: ["reluctant", "indifferent", "decisive", "enthusiastic"], query: "person hesitating before making a decision" },
  { level: "B2", word: "substantial", russian: "значительный / существенный", options: ["substantial", "superficial", "sufficient", "moderate"], query: "large stack of books and documents on a desk" },
  { level: "B2", word: "retain", russian: "сохранять / удерживать", options: ["retain", "regain", "obtain", "restrain"], query: "hand holding onto a rope firmly" },
  { level: "B2", word: "undermine", russian: "подрывать / ослаблять", options: ["undermine", "overlook", "overcome", "undergo"], query: "cracked foundation beneath a building" },
  { level: "B2", word: "compelling", russian: "убедительный / захватывающий", options: ["compelling", "predictable", "controversial", "comprehensive"], query: "speaker making a persuasive presentation to an audience" },
  { level: "B2", word: "feasible", russian: "осуществимый / выполнимый", options: ["feasible", "flexible", "reliable", "eligible"], query: "engineers planning a practical construction project" },
  { level: "B2", word: "inevitable", russian: "неизбежный", options: ["inevitable", "imminent", "unintentional", "inadequate"], query: "approaching storm clouds over a landscape" },
  { level: "B2", word: "distinguish", russian: "различать / отличать", options: ["distinguish", "determine", "demonstrate", "distribute"], query: "two similar objects being compared side by side" },

  { level: "C1", word: "ambiguous", russian: "двусмысленный / неоднозначный", options: ["ambiguous", "arbitrary", "explicit", "obsolete"], query: "unclear road sign with two possible directions" },
  { level: "C1", word: "discrepancy", russian: "расхождение / несоответствие", options: ["discrepancy", "distinction", "deficiency", "disruption"], query: "two business reports showing different figures" },
  { level: "C1", word: "alleviate", russian: "облегчать / смягчать", options: ["alleviate", "aggravate", "eliminate", "allocate"], query: "person receiving relief from back pain after treatment" },
  { level: "C1", word: "exacerbate", russian: "усугублять / обострять", options: ["exacerbate", "exaggerate", "accelerate", "exhaust"], query: "traffic congestion getting worse in a city" },
  { level: "C1", word: "scrutiny", russian: "тщательная проверка / пристальное внимание", options: ["scrutiny", "supervision", "speculation", "surveillance"], query: "magnifying glass examining a detailed document" },
  { level: "C1", word: "prevalent", russian: "широко распространённый", options: ["prevalent", "prominent", "persistent", "proficient"], query: "crowded city street showing a widespread trend" },
  { level: "C1", word: "coherent", russian: "логичный / связный", options: ["coherent", "consecutive", "comprehensive", "conspicuous"], query: "well organised notes and connected ideas on paper" }
];

function shuffleQuestions(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function createVocabularyQuestions() {
  const levelCounts = { A1: 4, A2: 4, B1: 4, B2: 4, C1: 4 };
  const selected = Object.entries(levelCounts).flatMap(([level, count]) =>
    shuffleQuestions(VOCABULARY_BANK.filter((item) => item.level === level)).slice(0, count)
  );
  return selected.map((item) => {
    const options = shuffleQuestions(item.options);
    return { ...item, options, correct: options.indexOf(item.word) };
  });
}

function VocabularyQuestionImage({ question }) {
  return <ContextQuestionImage word={question.word} context={question.query} />;
}

const contextImageCache = new Map();

function loadContextImage(word, context) {
  const key = JSON.stringify([word, context]);
  if (!contextImageCache.has(key)) {
    const request = fetch("/api/word-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word, context })
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Image request failed");
      if (!data?.src) throw new Error("No image returned");
      return data;
    }).catch((error) => {
      contextImageCache.delete(key);
      throw error;
    });
    contextImageCache.set(key, request);
  }
  return contextImageCache.get(key);
}

function ContextQuestionImage({ word, context }) {
  const [image, setImage] = useState(() => null);
  const [status, setStatus] = useState(() => "loading");

  useEffect(() => {
    let active = true;
    const key = JSON.stringify([word, context]);
    const cached = contextImageCache.get(key);
    if (cached && typeof cached.then !== "function") {
      setImage(cached);
      setStatus("ready");
    } else {
      setImage(null);
      setStatus("loading");
    }
    loadContextImage(word, context).then((data) => {
      if (!active) return;
      contextImageCache.set(key, data);
      setImage(data);
      setStatus("ready");
    }).catch(() => {
      if (active) setStatus("error");
    });
    return () => { active = false; };
  }, [word, context]);

  if (status === "loading") return <div className="word-image-placeholder">Подбираю изображение…</div>;
  if (status !== "ready" || !image) return <div className="word-image-placeholder is-empty">Иллюстрация пока не найдена</div>;
  return <figure className="word-image-card grammar-test-image-ready"><img src={image.src} alt="Иллюстрация к заданию" loading="eager" decoding="async" /></figure>;
}

function getQuestionImageRequest(question) {
  if (!question) return null;
  if (question.type === "vocabulary") return { word: question.word, context: question.query };
  if (question.type === "listening") return { word: "listening exercise scene", context: question.audioText };
  if (question.type === "reading") return { word: question.prompt, context: question.passage };
  return { word: question.russian, context: question.topic || question.note };
}

function preloadQuestionImage(question) {
  const request = getQuestionImageRequest(question);
  if (request) loadContextImage(request.word, request.context).catch(() => {});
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


const LISTENING_QUESTIONS = [
  {
    type: "listening",
    audioText: "The train to Manchester has been delayed by twenty minutes. Passengers should wait on platform three. We apologise for the inconvenience.",
    prompt: "How long is the train delayed?",
    options: ["Ten minutes", "Fifteen minutes", "Twenty minutes", "Thirty minutes"],
    correct: 2,
    note: "The announcement says the train has been delayed by twenty minutes."
  },
  {
    type: "listening",
    audioText: "Hi, this is Daniel. I'm calling about the apartment viewing on Thursday. Could we move it from six o'clock to half past six? Please call me back.",
    prompt: "What does Daniel want to change?",
    options: ["The day of the viewing", "The time of the viewing", "The address of the apartment", "The length of the viewing"],
    correct: 1,
    note: "Daniel asks to move the viewing from six to half past six."
  },
  {
    type: "listening",
    audioText: "We expected the hotel to be busy in August, but the biggest problem was not the number of guests. Several rooms were unavailable because the renovation had not been completed on time.",
    prompt: "What caused the main problem at the hotel?",
    options: ["There were too many guests", "The staff went on strike", "Some rooms were still being renovated", "The hotel had overbooked its restaurant"],
    correct: 2,
    note: "The renovation was not finished on time, so several rooms could not be used."
  },
  {
    type: "listening",
    audioText: "The council's new transport plan is often presented as an environmental measure. Yet its success will depend less on the number of electric buses purchased than on whether routes become frequent and reliable enough for people to leave their cars at home.",
    prompt: "According to the speaker, what will determine the plan's success?",
    options: ["The price of electric buses", "The reliability and frequency of services", "The number of new roads", "The age of the existing bus fleet"],
    correct: 1,
    note: "The speaker stresses frequent, reliable routes as the factor that could persuade people to stop using cars."
  },
  {
    type: "listening",
    audioText: "Some critics argue that remote work has weakened office culture. However, the evidence is mixed: employees report greater flexibility, while newer colleagues sometimes find it harder to build informal relationships. The question is not whether one model is universally better, but how organisations support different needs.",
    prompt: "What is the speaker's overall position on remote work?",
    options: ["It is clearly worse than office work", "It benefits every employee equally", "It has advantages and drawbacks that require different support", "It should be limited to experienced employees"],
    correct: 2,
    note: "The speaker presents both benefits and drawbacks and argues that organisations should respond to different needs."
  }
];

const TENSE_QUESTIONS = QUESTIONS.filter((question) => !question.type);

function createFullTestQuestions() {
  const vocabulary = createVocabularyQuestions().map((item) => ({
    ...item,
    type: "vocabulary",
    prompt: item.russian,
    note: item.word
  }));
  const grammar = QUESTIONS.filter((question) => !question.type);
  const reading = QUESTIONS.filter((question) => question.type === "reading");
  return [...vocabulary, ...grammar, ...reading, ...LISTENING_QUESTIONS];
}

export default function GrammarTestPage({ includeAllSections = false }) {
  const [questions, setQuestions] = useState(() => includeAllSections ? createFullTestQuestions() : TENSE_QUESTIONS);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);
  const [vocabularyFinished, setVocabularyFinished] = useState(false);
  const [sectionCheckpoint, setSectionCheckpoint] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(15 * 60);
  const question = questions[index];
  const correctCount = answers.filter((answer) => answer.correct).length;
  const vocabularyLevels = [
    { name: "A1", start: 0 },
    { name: "A2", start: 4 },
    { name: "B1", start: 8 },
    { name: "B2", start: 12 },
    { name: "C1", start: 16 }
  ];
  const vocabularyScores = vocabularyLevels.map((level) => ({
    ...level,
    score: answers.filter((answer) => answer.questionIndex >= level.start && answer.questionIndex < level.start + 4 && answer.correct).length
  }));
  let assessedVocabularyLevel = "Ниже A1";
  for (const level of vocabularyScores) {
    if (level.score >= 3) assessedVocabularyLevel = level.name;
    else break;
  }
  const getSectionScore = (start, end) => {
    const sectionAnswers = answers.filter((answer) => answer.questionIndex >= start && answer.questionIndex <= end);
    return { correct: sectionAnswers.filter((answer) => answer.correct).length, total: end - start + 1 };
  };
  const getCeLevel = (percent) => percent >= 90 ? "C1" : percent >= 75 ? "B2" : percent >= 60 ? "B1" : percent >= 40 ? "A2" : "A1";
  const sectionResults = [
    { key: "vocabulary", name: "Словарный запас", ...getSectionScore(0, 19) },
    { key: "grammar", name: "Грамматика", ...getSectionScore(20, 29) },
    { key: "reading", name: "Чтение", ...getSectionScore(30, 36) },
    { key: "listening", name: "Аудирование", ...getSectionScore(37, 41) }
  ].map((item) => ({ ...item, percent: Math.round(item.correct / item.total * 100) }))
    .map((item) => ({ ...item, level: getCeLevel(item.percent) }));
  const averagePercent = Math.round(sectionResults.reduce((sum, item) => sum + item.percent, 0) / sectionResults.length);
  const averageLevel = getCeLevel(averagePercent);

  useEffect(() => {
    if (!includeAllSections || finished) return undefined;
    const timer = window.setInterval(() => {
      setRemainingSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [includeAllSections, finished]);

  useEffect(() => {
    if (includeAllSections && !finished && remainingSeconds === 0) {
      setFinished(true);
    }
  }, [includeAllSections, finished, remainingSeconds]);

  function playListeningAudio() {
    if (!question?.audioText || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(question.audioText);
    const voices = window.speechSynthesis.getVoices().filter((voice) => /^en(-|_)/i.test(voice.lang));
    const voice = voices.find((item) => /microsoft.*jenny|jenny.*microsoft/i.test(item.name))
      || voices.find((item) => /aria|samantha|ava|zira|susan|karen|victoria/i.test(item.name))
      || voices.find((item) => /^en-US/i.test(item.lang))
      || voices[0];
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  function formatCountdown(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const seconds = (totalSeconds % 60).toString().padStart(2, "0");
    return minutes + ":" + seconds;
  }

  function answerQuestion(optionIndex) {
    const nextAnswers = [...answers, { correct: optionIndex === question.correct, selected: optionIndex, correctOption: question.correct, questionIndex: index }];
    setAnswers(nextAnswers);
    if (includeAllSections && index === 19) {
      setVocabularyFinished(true);
    } else if (includeAllSections && [29, 36].includes(index)) {
      setSectionCheckpoint(index === 29 ? "grammar" : "reading");
    } else if (index === questions.length - 1) {
      setFinished(true);
    } else {
      preloadQuestionImage(questions[index + 1]);
      setIndex((value) => value + 1);
    }
  }

  function continueAfterVocabulary() {
    setVocabularyFinished(false);
    preloadQuestionImage(questions[20]);
    setIndex(20);
  }

  function continueAfterSection() {
    const nextIndex = sectionCheckpoint === "grammar" ? 30 : 37;
    setSectionCheckpoint(null);
    preloadQuestionImage(questions[nextIndex]);
    setIndex(nextIndex);
  }

  function restart() {
    setQuestions(includeAllSections ? createFullTestQuestions() : TENSE_QUESTIONS);
    setIndex(0);
    setAnswers([]);
    setFinished(false);
    setVocabularyFinished(false);
    setSectionCheckpoint(null);
    setRemainingSeconds(15 * 60);
  }

  if (vocabularyFinished) {
    return (
      <section className="panel study-panel grammar-panel">
        <div className="grammar-vocabulary-study-card grammar-assessment-card">
          <div className="card-topline">
            <span>Слова · результат</span>
            <span className="level-badge">20 вопросов</span>
          </div>
          <p className="eyebrow">ТВОЙ СЛОВАРНЫЙ УРОВЕНЬ</p>
          <h2 className="grammar-vocabulary-assessed-level">{assessedVocabularyLevel}</h2>
          <p className="grammar-vocabulary-assessment-note">Для каждого уровня учитывается результат от 3 правильных ответов из 4.</p>
          <div className="grammar-vocabulary-level-results">
            {vocabularyScores.map((level) => (
              <div className="grammar-vocabulary-level-result" key={level.name}>
                <strong>{level.name}</strong>
                <span>{level.score} / 4</span>
                <span className={level.score >= 3 ? "is-passed" : "is-not-passed"}>{level.score >= 3 ? "Пройден" : "Не пройден"}</span>
              </div>
            ))}
          </div>
          <button type="button" className="button button-primary grammar-submit" onClick={continueAfterVocabulary}>Продолжить тест</button>
        </div>
      </section>
    );
  }

  if (sectionCheckpoint) {
    const result = sectionResults.find((item) => item.key === sectionCheckpoint);
    return (
      <section className="panel study-panel grammar-panel">
        <div className="grammar-vocabulary-study-card grammar-assessment-card">
          <div className="card-topline">
            <span>{result.name} · результат</span>
            <span className="level-badge">{result.correct} из {result.total}</span>
          </div>
          <p className="eyebrow">ТВОЙ УРОВЕНЬ В ЭТОМ РАЗДЕЛЕ</p>
          <h2 className="grammar-vocabulary-assessed-level">{result.level}</h2>
          <div className="grammar-section-score-track"><span style={{ width: result.percent + "%" }} /></div>
          <p className="grammar-vocabulary-assessment-note">{result.percent}% правильных ответов. Предварительная оценка по шкале CEFR.</p>
          <button type="button" className="button button-primary grammar-submit" onClick={continueAfterSection}>Продолжить тест</button>
        </div>
      </section>
    );
  }

  if (finished) {
    return (
      <section className="panel study-panel grammar-panel">
        <div className="grammar-vocabulary-study-card grammar-assessment-card">
          <div className="card-topline">
            <span>{includeAllSections ? "Итоговый тест" : "Грамматика"}</span>
            <span className="level-badge">Завершено</span>
          </div>
          <div className="answer-result-card is-correct grammar-finished-feedback" role="status" aria-live="polite">
            <strong className="known-result-message">✓ {includeAllSections ? "Тест завершён" : "Все упражнения выполнены"}</strong>
            {includeAllSections && <span className="grammar-test-score">Правильных ответов: {correctCount} из {questions.length}</span>}
          </div>
          {includeAllSections && (
            <>
              <p className="eyebrow grammar-final-eyebrow">ИТОГОВАЯ ОЦЕНКА ПО ВСЕМ РАЗДЕЛАМ</p>
              <div className="grammar-vocabulary-assessed-level">{averageLevel}</div>
              <div className="grammar-final-average">{averagePercent}% <span>средний результат</span></div>
              <div className="grammar-final-results">
                {sectionResults.map((item) => (
                  <div className="grammar-vocabulary-level-result" key={item.key}>
                    <strong>{item.name}</strong><span>{item.level}</span><span>{item.correct}/{item.total} · {item.percent}%</span>
                  </div>
                ))}
              </div>
              <p className="grammar-vocabulary-assessment-note">Средний уровень рассчитан по среднему проценту четырёх разделов: слова, грамматика, чтение и аудирование.</p>
              <p className="eyebrow grammar-final-eyebrow">СЛОВАРНЫЙ ЗАПАС ПО УРОВНЯМ</p>
              <div className="grammar-vocabulary-level-results">
                {vocabularyScores.map((level) => (
                  <div className="grammar-vocabulary-level-result" key={level.name}>
                    <strong>{level.name}</strong><span>{level.score}/4</span>
                    <span className={level.score >= 3 ? "is-passed" : "is-not-passed"}>{level.score >= 3 ? "Пройден" : "Не пройден"}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          <button type="button" className="button button-primary grammar-submit" onClick={restart}>Пройти ещё раз</button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel study-panel grammar-panel">
      <div className="grammar-vocabulary-study-card grammar-question-study-card">
        <div className="card-topline grammar-vocabulary-card-topline">
          <span>Вопрос {index + 1} из {questions.length}</span>
          <div className="grammar-test-meta">
            <span className="level-badge">Тест</span>
            {includeAllSections && <span className={remainingSeconds <= 60 ? "grammar-countdown is-warning" : "grammar-countdown"} aria-live="off">{formatCountdown(remainingSeconds)}</span>}
          </div>
        </div>
        {question.type === "listening" ? (
          <>
            <p className="eyebrow">ПРОСЛУШАЙ И ОТВЕТЬ НА ВОПРОС</p>
            <div className="study-card-image-slot">
              <ContextQuestionImage word="listening exercise scene" context={question.audioText} />
            </div>
            <div className="grammar-listening-player">
              <button type="button" className="button button-secondary grammar-listening-play" onClick={playListeningAudio}>
                ▶ Прослушать запись
              </button>
              <p>Можно прослушать запись несколько раз.</p>
            </div>
            <h2 className="grammar-question">{question.prompt}</h2>
          </>
        ) : question.type === "reading" ? (
          <>
            <p className="eyebrow">ПРОЧИТАЙ ТЕКСТ И ОТВЕТЬ НА ВОПРОС</p>
            <div className="study-card-image-slot">
              <ContextQuestionImage word={question.prompt} context={question.passage} />
            </div>
            <div className="grammar-reading-passage">{question.passage}</div>
            {question.source && <p className="grammar-source">Источник: <a href={question.sourceUrl} target="_blank" rel="noreferrer">{question.source}</a></p>}
            <h2 className="grammar-question">{question.prompt}</h2>
          </>
        ) : question.type === "vocabulary" ? (
          <>
            <p className="eyebrow">ВЫБЕРИ АНГЛИЙСКОЕ СЛОВО</p>
            <div className="study-card-image-slot">
              <VocabularyQuestionImage question={question} />
            </div>
            <h2 className="russian-sentence">{question.russian}</h2>
          </>
        ) : (
          <>
            <p className="eyebrow">ВЫБЕРИ ПРАВИЛЬНЫЙ ПЕРЕВОД</p>
            <div className="study-card-image-slot">
              <ContextQuestionImage word={question.russian} context={question.topic || question.note} />
            </div>
            <h2 className="grammar-question">{question.russian}</h2>
          </>
        )}
        {question.type !== "vocabulary" && (
          <div className="grammar-options">
            {question.options.map((option, optionIndex) => (
              <button type="button" key={option} className="grammar-option" onClick={() => answerQuestion(optionIndex)}>
                <span className="grammar-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                <span>{question.type === "reading" ? option : renderComparedSentence(option, getSharedWords(question.options))}</span>
              </button>
            ))}
          </div>
        )}
        {question.type === "vocabulary" && (
          <div className="grammar-options grammar-vocabulary-options">
            {question.options.map((option, optionIndex) => (
              <button type="button" key={option} className="grammar-option" onClick={() => answerQuestion(optionIndex)}>
                <span className="grammar-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                <span>{option}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {includeAllSections && <p className="grammar-test-footnote">В тест входят слова, грамматика, чтение и аудирование. На выполнение — 15 минут.</p>}
    </section>
  );
}
