import { useEffect, useRef, useState } from "react";
import { useLanguage, getStoredInterfaceLanguage } from "../i18n/LanguageContext.jsx";
import { courseStorageKey } from "../utils/courseStorage.js";
import { GRAMMAR_QUESTIONS } from "../data/grammar/languageQuestions.js";
import { ASSESSMENT_CONTENT } from "../data/grammar/assessmentContent.js";
import { shuffleQuestionListOptions } from "../utils/assessmentQuestions.js";


function normalizeWord(part) {
  return part.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}'-]+$/giu, "");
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

function getAssessmentContent(language) {
  const content = ASSESSMENT_CONTENT[language];
  if (!content) {
    throw new Error(`Assessment content is unavailable for study language "${language}".`);
  }
  return content;
}

function createVocabularyQuestions(language = "en") {
  const content = getAssessmentContent(language);
  const rows = content.vocabulary;
  const prompts = {
    en: "Choose the correct meaning:",
    de: "Wähle die richtige Bedeutung:",
    is: "Veldu rétta merkingu:",
    fr: "Choisissez la bonne signification :"
  };
  return rows.map((item, index) => {
    const sameLevel = rows.filter((candidate) => candidate.level === item.level);
    const options = shuffleQuestions(sameLevel.map((candidate) => candidate.meaning));
    const canonical = getAssessmentContent("en").vocabulary[index] || item;
    return { ...item, russian: (prompts[language] || prompts.en) + " " + item.word, options, correct: options.indexOf(item.meaning), query: canonical.word, imageKey: "vocabulary-" + index };
  });
}

function VocabularyQuestionImage({ question }) {
  return <ContextQuestionImage imageKey={question.imageKey} word={question.word} context={question.query} />;
}

const contextImageCache = new Map();

function loadContextImage(imageKey, word, context) {
  const key = imageKey || JSON.stringify([word, context]);
  if (contextImageCache.has(key)) {
    const cached = contextImageCache.get(key);
    return cached && typeof cached.then === "function" ? cached : Promise.resolve(cached);
  }
  if (!contextImageCache.has(key)) {
    const request = fetch("/api/word-image", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Interface-Language": getStoredInterfaceLanguage() },
      body: JSON.stringify({ word, context, imageKey })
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

function ContextQuestionImage({ imageKey, word, context }) {
  const { t } = useLanguage();
  const [image, setImage] = useState(() => null);
  const [status, setStatus] = useState(() => "loading");

  useEffect(() => {
    let active = true;
    const key = imageKey || JSON.stringify([word, context]);
    const cached = contextImageCache.get(key);
    if (cached && typeof cached.then !== "function") {
      setImage(cached);
      setStatus("ready");
    } else {
      setImage(null);
      setStatus("loading");
    }
    loadContextImage(imageKey, word, context).then((data) => {
      if (!active) return;
      contextImageCache.set(key, data);
      setImage(data);
      setStatus("ready");
    }).catch(() => {
      if (active) setStatus("error");
    });
    return () => { active = false; };
  }, [imageKey, word, context]);

  if (status === "loading") return <div className="word-image-placeholder">{t("ui.test.imageLoading")}</div>;
  if (status !== "ready" || !image) return <div className="word-image-placeholder is-empty">{t("ui.test.imageMissing")}</div>;
  return <figure className="word-image-card grammar-test-image-ready"><img src={image.src} alt={t("ui.test.imageMissing")} loading="eager" decoding="async" /></figure>;
}

function getQuestionImageRequest(question) {
  if (!question || question.type !== "vocabulary") return null;
  return { imageKey: question.imageKey, word: question.word, context: question.query };
}

function preloadQuestionImage(question) {
  const request = getQuestionImageRequest(question);
  if (request) loadContextImage(request.imageKey, request.word, request.context).catch(() => {});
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
    instruction: "Выбери вариант в Present Perfect",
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
    instruction: "Выбери вопрос в Present Perfect",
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
    type: "reading", level: "A1",
    passage: "Lucy lives near the city centre. Every morning, she walks to the bus stop and takes the number 12 bus to work. She starts work at nine o'clock. On Fridays, she finishes early and meets her friend Anna for coffee.",
    prompt: "How does Lucy usually get to work?",
    options: ["By bus", "By train", "By car", "On foot"],
    correct: 0,
    note: "Lucy walks to the bus stop and then takes the number 12 bus to work."
  },
  {
    type: "reading", level: "A2",
    passage: "Emma started a new job on Monday. She usually takes the bus, but it was late that morning. She got off two stops early and walked to the office. She arrived at 8:45, just five minutes before her first meeting.",
    prompt: "Why did Emma walk to the office?",
    options: ["Her bus was late.", "She wanted to buy breakfast.", "The office was closed.", "She missed her meeting."],
    correct: 0,
    note: "The bus was late, so Emma got off early and walked the rest of the way."
  },
  {
    type: "reading", level: "B1",
    passage: "Maya had planned to take the earlier train, but a colleague called just as she was leaving. By the time she reached the station, the next train was the only realistic option.",
    prompt: "Why did Maya miss the train she had originally planned to take?",
    options: ["A colleague's call delayed her departure.", "The earlier train was cancelled unexpectedly.", "She deliberately changed her travel plans.", "The station was further away than she expected."],
    correct: 0,
    note: "The colleague's call delayed Maya, and she reached the station too late for the earlier train."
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
    type: "reading", level: "C1",
    passage: "When a city restricts traffic, fewer people may drive simply because their usual routes are blocked. A policy has a lasting effect only if people continue using public transport or cycling after the roads reopen.",
    prompt: "What distinction does the passage make about evaluating transport policies?",
    options: ["A short-term change in travel patterns does not necessarily demonstrate a lasting behavioural shift.", "A reduction in car journeys is sufficient evidence that a policy has achieved its long-term aims.", "Researchers should focus on immediate traffic figures rather than changes over time.", "People generally continue using alternative transport only while driving is restricted."],
    correct: 0,
    note: "The passage distinguishes a temporary response to disruption from a sustained change in people's travel choices."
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

const ENGLISH_TENSE_QUESTIONS = QUESTIONS.filter((question) => !question.type);

const ASSESSMENT_STORAGE_KEY = "english-word-trainer-assessment-v1";

function matchesExpectedQuestions(savedQuestions, expectedQuestions, type) {
  if (!Array.isArray(savedQuestions) || savedQuestions.length !== expectedQuestions.length) return false;
  const expectedById = new Map(expectedQuestions.map((item) => [item.id, item]));
  const fieldsByType = {
    vocabulary: ["word", "meaning", "level"],
    grammar: ["topic", "russian", "options", "correct", "note"],
    reading: ["passage", "prompt", "note"],
    listening: ["audioText", "prompt", "note"]
  };
  const fields = fieldsByType[type];
  if (!fields) return false;
  return savedQuestions.every((saved) => {
    if (saved?.type !== type || !saved.id || !expectedById.has(saved.id)) return false;
    const expected = expectedById.get(saved.id);
    const matchesFields = fields.every((field) => JSON.stringify(saved[field]) === JSON.stringify(expected[field]));
    if (!matchesFields) return false;
    if (type !== "reading" && type !== "listening") return true;
    const sameOptions = Array.isArray(saved.options)
      && saved.options.length === expected.options.length
      && JSON.stringify([...saved.options].sort()) === JSON.stringify([...expected.options].sort());
    return sameOptions
      && Number.isInteger(saved.correct)
      && saved.correct >= 0
      && saved.correct < saved.options.length
      && saved.options[saved.correct] === expected.options[expected.correct];
  });
}

function isValidAssessmentAttempt(attempt, language) {
  if (!attempt
    || attempt.schemaVersion !== 3
    || attempt.studyLanguage !== language
    || !Array.isArray(attempt.questions)
    || attempt.questions.length !== 40
    || !Number.isInteger(attempt.index)
    || attempt.index < 0
    || attempt.index >= 40
    || !Array.isArray(attempt.answers)
    || !attempt.answers.every((answer) =>
      Number.isInteger(answer.questionIndex)
      && answer.questionIndex >= 0
      && answer.questionIndex < 40
      && typeof answer.correct === "boolean"
    )) return false;

  const content = ASSESSMENT_CONTENT[language];
  const grammarRows = GRAMMAR_QUESTIONS[language];
  if (!content || !grammarRows) return false;
  const grammar = grammarRows.map((item, index) => ({
    ...item,
    type: "grammar",
    id: `grammar-${index}`
  }));
  const [vocabulary, savedGrammar, savedReading, savedListening] = [
    attempt.questions.slice(0, 20),
    attempt.questions.slice(20, 30),
    attempt.questions.slice(30, 35),
    attempt.questions.slice(35, 40)
  ];
  return matchesExpectedQuestions(vocabulary, content.vocabulary, "vocabulary")
    && matchesExpectedQuestions(savedGrammar, grammar, "grammar")
    && matchesExpectedQuestions(savedReading, content.reading, "reading")
    && matchesExpectedQuestions(savedListening, content.listening, "listening");
}

function readAssessmentStorage(language = "en") {
  try {
    const saved = JSON.parse(localStorage.getItem(courseStorageKey(ASSESSMENT_STORAGE_KEY, language)) || "{}");
    return {
      activeAttempt: isValidAssessmentAttempt(saved.activeAttempt, language) ? saved.activeAttempt : null,
      history: Array.isArray(saved.history) ? saved.history : []
    };
  } catch {
    return { activeAttempt: null, history: [] };
  }
}

function createFullTestQuestions(language = "en") {
  const content = getAssessmentContent(language);
  const grammarRows = GRAMMAR_QUESTIONS[language];
  if (!grammarRows) {
    throw new Error(`Grammar questions are unavailable for study language "${language}".`);
  }
  const vocabulary = createVocabularyQuestions(language);
  const grammar = shuffleQuestions(grammarRows.map((item, index) => ({
    ...item,
    type: "grammar",
    id: `grammar-${index}`
  })));
  const reading = shuffleQuestionListOptions(shuffleQuestions(content.reading));
  const listening = shuffleQuestionListOptions(shuffleQuestions(content.listening));
  return [...vocabulary, ...grammar, ...reading, ...listening];
}

export default function GrammarTestPage({ includeAllSections = false, onStartLearning, practiceQuestions }) {
  const { studyLanguage, interfaceLanguage, t } = useLanguage();
  const sectionName = (key) => t("ui.test.section." + key);
  const tenseQuestions = practiceQuestions || GRAMMAR_QUESTIONS[studyLanguage] || [];
  const [storedAssessment] = useState(() => readAssessmentStorage(studyLanguage));
  const [questions, setQuestions] = useState(() => includeAllSections
    ? storedAssessment.activeAttempt?.questions || createFullTestQuestions(studyLanguage)
    : tenseQuestions);
  const [index, setIndex] = useState(() => includeAllSections ? storedAssessment.activeAttempt?.index || 0 : 0);
  const [answers, setAnswers] = useState(() => includeAllSections ? storedAssessment.activeAttempt?.answers || [] : []);
  const [selectedOption, setSelectedOption] = useState(null);
  const [practiceFeedback, setPracticeFeedback] = useState(null);
  const [finished, setFinished] = useState(false);
  const [vocabularyFinished, setVocabularyFinished] = useState(() => includeAllSections ? storedAssessment.activeAttempt?.vocabularyFinished || false : false);
  const [sectionCheckpoint, setSectionCheckpoint] = useState(() => includeAllSections ? storedAssessment.activeAttempt?.sectionCheckpoint || null : null);
  const [remainingSeconds, setRemainingSeconds] = useState(() => includeAllSections ? storedAssessment.activeAttempt?.remainingSeconds ?? 10 * 60 : 10 * 60);
  const [testHistory, setTestHistory] = useState(() => includeAllSections ? storedAssessment.history : []);
  const completionSaved = useRef(false);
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
    return { correct: sectionAnswers.filter((answer) => answer.correct).length, answered: sectionAnswers.length, total: end - start + 1 };
  };
  const getCeLevel = (percent) => percent >= 90 ? "C1" : percent >= 75 ? "B2" : percent >= 60 ? "B1" : percent >= 40 ? "A2" : "A1";
  const getConfidence = (sampleSize) => sampleSize < 6
    ? { label: "Низкая", rank: 0 }
    : sampleSize < 12
      ? { label: "Средняя", rank: 1 }
      : { label: "Высокая", rank: 2 };
  const vocabularySectionScore = getSectionScore(0, 19);
  const sectionResults = [
    {
      key: "vocabulary",
      name: "Словарный запас",
      ...vocabularySectionScore,
      percent: Math.round(vocabularySectionScore.correct / vocabularySectionScore.total * 100),
      level: assessedVocabularyLevel
    },
    { key: "grammar", name: "Грамматика", ...getSectionScore(20, 29) },
    { key: "reading", name: "Чтение", ...getSectionScore(30, 34) },
    { key: "listening", name: "Аудирование", ...getSectionScore(35, 39) }
  ].map((item) => ({
    ...item,
    percent: item.percent ?? Math.round(item.correct / item.total * 100),
    level: item.level ?? getCeLevel(Math.round(item.correct / item.total * 100)),
    confidence: getConfidence(item.answered)
  }));
  const ceLevelRanks = { "Ниже A1": 0, A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };
  const weakestSection = [...sectionResults].sort((a, b) => ceLevelRanks[a.level] - ceLevelRanks[b.level])[0];
  const overallLevel = weakestSection?.level ?? "A1";
  const overallConfidence = sectionResults.reduce(
    (lowest, item) => item.confidence.rank < lowest.rank ? item.confidence : lowest,
    { label: "Высокая", rank: 2 }
  );
  const isOverallPreliminary = sectionResults.some((item) => item.answered < 6);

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

  useEffect(() => {
    if (!includeAllSections || finished) return;
    try {
      localStorage.setItem(courseStorageKey(ASSESSMENT_STORAGE_KEY, studyLanguage), JSON.stringify({
        activeAttempt: {
          schemaVersion: 3,
          studyLanguage,
          questions,
          index,
          answers,
          remainingSeconds,
          vocabularyFinished,
          sectionCheckpoint,
          updatedAt: new Date().toISOString()
        },
        history: testHistory
      }));
    } catch (error) {
      console.warn("Не удалось сохранить прогресс теста", error);
    }
  }, [includeAllSections, finished, questions, index, answers, remainingSeconds, vocabularyFinished, sectionCheckpoint, testHistory, studyLanguage]);

  useEffect(() => {
    if (!includeAllSections || !finished || completionSaved.current) return;
    completionSaved.current = true;
    const attempt = {
      id: Date.now(),
      completedAt: new Date().toISOString(),
      correct: answers.filter((answer) => answer.correct).length,
      total: questions.length,
      overallLevel,
      confidence: overallConfidence.label,
      preliminary: isOverallPreliminary,
      sections: sectionResults.map((item) => ({
        key: item.key,
        name: item.name,
        level: item.level,
        correct: item.correct,
        total: item.total
      }))
    };
    const nextHistory = [attempt, ...testHistory].slice(0, 20);
    setTestHistory(nextHistory);
    try {
      localStorage.setItem(courseStorageKey(ASSESSMENT_STORAGE_KEY, studyLanguage), JSON.stringify({
        activeAttempt: null,
        history: nextHistory
      }));
    } catch (error) {
      console.warn("Не удалось сохранить историю тестов", error);
    }
  }, [includeAllSections, finished]);

  function playListeningAudio() {
    if (!question?.audioText || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(question.audioText);
    const speechLocale = ({ en: "en", de: "de", is: "is", fr: "fr" })[studyLanguage] || "en";
    const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith(speechLocale));
    const voice = voices.find((item) => /microsoft.*jenny|jenny.*microsoft/i.test(item.name))
      || voices.find((item) => /aria|samantha|ava|zira|susan|karen|victoria/i.test(item.name))
      || voices[0];
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || ({ en: "en-US", de: "de-DE", is: "is-IS", fr: "fr-FR" })[studyLanguage] || "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  function formatCountdown(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const seconds = (totalSeconds % 60).toString().padStart(2, "0");
    return minutes + ":" + seconds;
  }

  function selectAnswer(optionIndex) {
    if (selectedOption !== null) return;
    setSelectedOption(optionIndex);
    if (!includeAllSections) {
      setPracticeFeedback(optionIndex);
      return;
    }
    window.setTimeout(() => {
      setSelectedOption(null);
      answerQuestion(optionIndex);
    }, 260);
  }

  function continuePractice() {
    if (practiceFeedback === null) return;
    const optionIndex = practiceFeedback;
    setPracticeFeedback(null);
    setSelectedOption(null);
    answerQuestion(optionIndex);
  }

  function answerQuestion(optionIndex) {
    const nextAnswers = [...answers, { correct: optionIndex === question.correct, selected: optionIndex, correctOption: question.correct, questionIndex: index }];
    setAnswers(nextAnswers);
    if (includeAllSections && index === 19) {
      setVocabularyFinished(true);
    } else if (includeAllSections && [29, 34].includes(index)) {
      setSectionCheckpoint(index === 29 ? "grammar" : "reading");
    } else if (index === questions.length - 1) {
      // Practice and full assessment both end with a visible result.
      // A low score must never silently replace a practice with the 40-question test.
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
    const nextIndex = sectionCheckpoint === "grammar" ? 30 : 35;
    setSectionCheckpoint(null);
    preloadQuestionImage(questions[nextIndex]);
    setIndex(nextIndex);
  }

  function restart() {
    completionSaved.current = false;
    setQuestions(includeAllSections ? createFullTestQuestions(studyLanguage) : tenseQuestions);
    setIndex(0);
    setAnswers([]);
    setFinished(false);
    setVocabularyFinished(false);
    setSectionCheckpoint(null);
    setRemainingSeconds(10 * 60);
  }

  if (vocabularyFinished) {
    return (
      <section className="panel study-panel grammar-panel">
        <div className="grammar-vocabulary-study-card grammar-assessment-card">
          <div className="card-topline">
            <span>{t("ui.test.wordsResult")}</span>
            <span className="level-badge">{t("ui.test.questions").replace("{count}", "20")}</span>
          </div>
          <p className="eyebrow">{t("ui.test.vocabularyLevel")}</p>
          <h2 className="grammar-vocabulary-assessed-level">{assessedVocabularyLevel === "Ниже A1" ? t("ui.test.belowA1") : assessedVocabularyLevel}</h2>
          <p className="grammar-vocabulary-assessment-note">{t("ui.test.threshold")}</p>
          <div className="grammar-vocabulary-level-results">
            {vocabularyScores.map((level) => (
              <div className="grammar-vocabulary-level-result" key={level.name}>
                <strong>{level.name}</strong>
                <span>{level.score} / 4</span>
                <span className={level.score >= 3 ? "is-passed" : "is-not-passed"}>{level.score >= 3 ? t("ui.test.passed") : t("ui.test.notPassed")}</span>
              </div>
            ))}
          </div>
          <button type="button" className="button button-primary grammar-submit" onClick={continueAfterVocabulary}>{t("ui.test.continue")}</button>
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
            <span>{sectionName(result.key)} · {t("ui.test.wordsResult").split("·").pop().trim()}</span>
            <span className="level-badge">{result.correct} {t("stats.of")} {result.total}</span>
          </div>
          <p className="eyebrow">{t("ui.test.sectionLevel")}</p>
          <h2 className="grammar-vocabulary-assessed-level">{result.level}</h2>
          <div className="grammar-section-score-track"><span style={{ width: result.percent + "%" }} /></div>
          <p className="grammar-vocabulary-assessment-note">{t("ui.test.preliminaryPercent").replace("{percent}", String(result.percent))}</p>
          <button type="button" className="button button-primary grammar-submit" onClick={continueAfterSection}>{t("ui.test.continue")}</button>
        </div>
      </section>
    );
  }

  if (finished) {
    return (
      <section className="panel study-panel grammar-panel">
        <div className="grammar-vocabulary-study-card grammar-assessment-card">
          <div className="card-topline">
            <span>{includeAllSections ? t("ui.test.final") : t("ui.test.grammar")}</span>
            <span className="level-badge">{t("ui.test.completed")}</span>
          </div>
          <div className={`answer-result-card ${correctCount / questions.length >= 0.8 ? "is-correct" : "is-incorrect"} grammar-finished-feedback`} role="status" aria-live="polite">
            <strong className="known-result-message">
              {correctCount / questions.length >= 0.8
                ? `✓ ${includeAllSections ? t("ui.test.finished") : t("ui.test.allExercises")}`
                : t("ui.test.notPassed")}
            </strong>
            <span className="grammar-test-score">{t("ui.test.correct").replace("{correct}", String(correctCount)).replace("{total}", String(questions.length))}</span>
          </div>
          {includeAllSections && (
            <>
              <p className="eyebrow grammar-final-eyebrow">{t("ui.test.finalScore")}</p>
              <div className="grammar-vocabulary-assessed-level">{overallLevel}</div>
              <div className="grammar-final-average">
                {isOverallPreliminary ? t("ui.test.preliminary") : t("ui.test.confirmed")}
              </div>
              <div className="grammar-final-results">
                {sectionResults.map((item) => (
                  <div className="grammar-vocabulary-level-result" key={item.key}>
                    <strong>{sectionName(item.key)}</strong>
                    <span>{item.level}</span>
                    <span>{item.correct}/{item.total}</span>
                  </div>
                ))}
              </div>
              <p className="grammar-vocabulary-assessment-note">
                {t("ui.test.weakest").replace("{skill}", sectionName(weakestSection?.key).toLowerCase())}
              </p>
              {testHistory.length > 0 && (
                <>
                  <p className="eyebrow grammar-final-eyebrow">{t("ui.test.history")}</p>
                  <div className="grammar-final-results">
                    {testHistory.slice(0, 5).map((attempt) => (
                      <div className="grammar-vocabulary-level-result" key={attempt.id}>
                        <strong>{new Date(attempt.completedAt).toLocaleDateString(interfaceLanguage)}</strong>
                        <span>{attempt.overallLevel}</span>
                        <span>{attempt.correct}/{attempt.total}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
              <p className="eyebrow grammar-final-eyebrow">{t("ui.test.vocabulary")}</p>
              <div className="grammar-vocabulary-level-results">
                {vocabularyScores.map((level) => (
                  <div className="grammar-vocabulary-level-result" key={level.name}>
                    <strong>{level.name}</strong><span>{level.score}/4</span>
                    <span className={level.score >= 3 ? "is-passed" : "is-not-passed"}>{level.score >= 3 ? t("ui.test.passed") : t("ui.test.notPassed")}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          {includeAllSections && <button type="button" className="button button-primary grammar-submit" onClick={() => onStartLearning?.(assessedVocabularyLevel === "Ниже A1" ? "A1" : assessedVocabularyLevel)}>{t("ui.test.startLearning")}</button>}
          <button type="button" className="button button-secondary grammar-submit" onClick={restart}>{t("ui.test.retry")}</button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel study-panel grammar-panel">
      <div className="grammar-vocabulary-study-card grammar-question-study-card">
        <div className="card-topline grammar-vocabulary-card-topline">
          <span>{t("ui.test.question").replace("{current}", String(index + 1)).replace("{total}", String(questions.length))}</span>
          <div className="grammar-test-meta">
            
            {includeAllSections && <span className={remainingSeconds <= 60 ? "grammar-countdown is-warning" : "grammar-countdown"} aria-live="off">{formatCountdown(remainingSeconds)}</span>}
          </div>
        </div>
        {question.type === "vocabulary" && <p className="eyebrow">{t("ui.test.chooseVocabulary")}</p>}
        {question.type === "listening" ? (
          <>
            <p className="eyebrow">{t("ui.test.listenPrompt")}</p>
            <div className="grammar-listening-player">
              <button type="button" className="button button-secondary grammar-listening-play" onClick={playListeningAudio}>
                ▶ {t("ui.test.listen")}
              </button>
              <p>{t("ui.test.listenAgain")}</p>
            </div>
            <h2 className="grammar-question">{question.prompt}</h2>
          </>
        ) : question.type === "reading" ? (
          <>
            <p className="eyebrow">{t("ui.test.readPrompt")}</p>
            <div className="grammar-reading-passage">{question.passage}</div>
            {question.source && <p className="grammar-source">{t("ui.test.source")} <a href={question.sourceUrl} target="_blank" rel="noreferrer">{question.source}</a></p>}
            <h2 className="grammar-question">{question.prompt}</h2>
          </>
        ) : question.type === "vocabulary" ? (
          <>
            <div className="study-card-image-slot">
              <VocabularyQuestionImage question={question} />
            </div>
            <h2 className="russian-sentence">{question.russian}</h2>
          </>
        ) : (
          <>
            <p className="eyebrow">{question.instruction || t("ui.test.chooseCorrect")}</p>
            <h2 className="grammar-question">{question.russian}</h2>
          </>
        )}
        {question.type !== "vocabulary" && (
          <div className="grammar-options">
            {question.options.map((option, optionIndex) => (
              <button type="button" key={option} onClick={() => selectAnswer(optionIndex)}  className={`grammar-option${selectedOption === optionIndex ? " selected" : ""}`} onMouseDown={(event) => { if (event.button === 0) event.preventDefault(); }}>
                <span className="grammar-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                <span>{question.type === "reading" ? option : renderComparedSentence(option, getSharedWords(question.options))}</span>
              </button>
            ))}
          </div>
        )}
        {question.type === "vocabulary" && (
          <div className="grammar-options grammar-vocabulary-options">
            {question.options.map((option, optionIndex) => (
              <button type="button" key={option} onClick={() => selectAnswer(optionIndex)}  className={`grammar-option${selectedOption === optionIndex ? " selected" : ""}`} onMouseDown={(event) => { if (event.button === 0) event.preventDefault(); }}>
                <span className="grammar-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                <span>{option}</span>
              </button>
            ))}
          </div>
        )}
        {!includeAllSections && practiceFeedback !== null && (
          <div className="answer-result-card grammar-practice-feedback" role="status" aria-live="polite">
            <strong>{practiceFeedback === question.correct ? t("ui.test.passed") : t("ui.test.notPassed")}</strong>
            {practiceFeedback !== question.correct && <p>{question.options[question.correct]}</p>}
            {question.note && <p>{question.note}</p>}
            <button type="button" className="button button-primary grammar-submit" onClick={continuePractice}>{t("ui.test.continue")}</button>
          </div>
        )}
      </div>
      {includeAllSections && <p className="grammar-test-footnote">{t("ui.test.footnote")}</p>}
    </section>
  );
}
