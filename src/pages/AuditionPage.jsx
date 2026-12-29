import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import WordGap, { createWordGapOpenedPositions } from "../components/LetterGap.jsx";
import CorrectFeedback from "../components/CorrectFeedback.jsx";
import { startAutoVoiceCapture } from "../utils/autoVoice.js";
import { useLanguage, getStoredInterfaceLanguage } from "../i18n/LanguageContext.jsx";
import { getEnglishCardTranslations } from "../data/courses/english.js";
import { courseStorageKey } from "../utils/courseStorage.js";
import { getWordImageKey, getLegacyWordImageQueries, shouldAllowLegacyImageMigration } from "../utils/wordImage.js";
import { SENTENCES } from "../sentences.js";

// Та же загрузка иллюстрации через backend /api/word-image, что и на вкладке «Слова».
function AuditionWordImage({ sentence, t }) {
  const word = sentence?.word;
  const [image, setImage] = useState(null);
  const [status, setStatus] = useState("loading");
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    if (!word) {
      setImage(null);
      setStatus("empty");
      return undefined;
    }
    const controller = new AbortController();
    setImage(null);
    setImageLoaded(false);
    setStatus("loading");
    async function loadImage() {
      try {
        const response = await fetch("/api/word-image", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Interface-Language": getStoredInterfaceLanguage() },
          body: JSON.stringify({
            word: sentence?.imageWord || word,
            context: sentence?.pixabayQuery || String(sentence?.englishTemplate || "").replace("{word}", word),
            legacyContext: String(sentence?.englishTemplate || "").replace("{word}", word),
            legacyQueries: getLegacyWordImageQueries(sentence),
            allowLegacyMigration: shouldAllowLegacyImageMigration(sentence, SENTENCES),
            imageKey: getWordImageKey(sentence) || word,
          }),
          signal: controller.signal,
        });
        const contentType = response.headers.get("content-type") || "";
        const body = await response.text();
        let data = {};
        if (contentType.includes("application/json")) {
          try { data = JSON.parse(body); }
          catch { throw new Error("Повреждённый ответ сервера изображений"); }
        } else {
          throw new Error(`Сервер изображений вернул не JSON (HTTP ${response.status})`);
        }
        if (!response.ok) throw new Error(data.detail || `Image API HTTP ${response.status}`);
        setImage(data);
        setStatus("ready");
      } catch (error) {
        if (error.name !== "AbortError") {
          console.warn("Не удалось загрузить иллюстрацию аудирования:", error);
          setImage(null);
          setStatus("error");
        }
      }
    }
    loadImage();
    return () => controller.abort();
  }, [word, sentence?.imageWord, sentence?.pixabayQuery, sentence?.englishTemplate, sentence?.translations]);

  if (status === "loading") return <div className="word-image-placeholder" aria-live="polite">{t("card.imageLoading")}</div>;
  if (status !== "ready" || !image?.src) return <div className="word-image-placeholder is-empty">{t("card.imageMissing")}</div>;
  return <figure className={`word-image-card${imageLoaded ? " is-loaded" : ""}`}><img src={image.src} alt={t("card.imageAlt").replace("{word}", word)} loading="eager"
    onLoad={() => setImageLoaded(true)}
    onError={() => { setImage(null); setImageLoaded(false); setStatus("error"); }} /></figure>;
}

const AUDITION_PROGRESS_KEY = "english-word-trainer-audition-progress-v1";
const AUDITION_POSITION_KEY = "english-word-trainer-audition-position-v1";

function loadAuditionPosition(level, language = "en") {
  try {
    const saved = JSON.parse(localStorage.getItem(courseStorageKey(AUDITION_POSITION_KEY, language)) || "{}");
    return Number.isInteger(saved?.[level]) && saved[level] >= 0 ? saved[level] : 0;
  } catch {
    return 0;
  }
}

function loadAuditionCompletedWords(language = "en") {
  try {
    const saved = JSON.parse(localStorage.getItem(courseStorageKey(AUDITION_PROGRESS_KEY, language)) || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

function getSentenceText(sentence, language = "en") {
  if (!sentence) return "";
  if (language !== "en") {
    return String(sentence.translations?.[language]?.sentence || "").trim();
  }
  return (sentence.englishTemplate || "")
    .replace("{word}", sentence.word || "")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/\s*\.$/, "");
}

function getTargetWord(sentence, language = "en") {
  if (!sentence) return "";
  return language === "en"
    ? String(sentence.word || "").trim()
    : String(sentence.translations?.[language]?.word || "").trim();
}

// Маскируем каждое слово общим WordGap — тем же компонентом, что и в режиме «Слова».
function createAuditionMask(text) {
  return (text.match(/[\p{L}\p{M}]+|[^\p{L}\p{M}]+/gu) || []).map((part, tokenIndex) => ({
    id: `token-${tokenIndex}`,
    value: part,
    isWord: /^[\p{L}\p{M}]/u.test(part),
  }));
}

function normalizeSentence(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}'-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let auditionPiperAudio = null;
let auditionPiperAudioUrl = null;
let auditionSpeechRequestId = 0;

function stopAuditionPiperAudio() {
  if (auditionPiperAudio) {
    auditionPiperAudio.onended = null;
    auditionPiperAudio.onerror = null;
    auditionPiperAudio.pause();
    auditionPiperAudio.src = "";
    auditionPiperAudio = null;
  }
  if (auditionPiperAudioUrl) {
    URL.revokeObjectURL(auditionPiperAudioUrl);
    auditionPiperAudioUrl = null;
  }
}

function speakAuditionSentence(text, language, onStarted, onFinished, onError) {
  if (!text) return false;

  const requestId = ++auditionSpeechRequestId;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  stopAuditionPiperAudio();

  if (language === "is") {
    const speakWithPiper = async () => {
      try {
        const response = await fetch("/api/tts/is", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (!response.ok) throw new Error(`Icelandic TTS error: ${response.status}`);
        const blob = await response.blob();
        if (requestId !== auditionSpeechRequestId) return;

        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);
        auditionPiperAudio = audio;
        auditionPiperAudioUrl = audioUrl;
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          if (requestId === auditionSpeechRequestId) {
            stopAuditionPiperAudio();
            onFinished?.();
          }
        };
        audio.onended = finish;
        audio.onerror = (event) => {
          if (requestId !== auditionSpeechRequestId) return;
          stopAuditionPiperAudio();
          onError?.(event);
        };
        await audio.play();
        if (requestId === auditionSpeechRequestId) onStarted?.();
      } catch (error) {
        if (requestId === auditionSpeechRequestId) {
          stopAuditionPiperAudio();
          onError?.(error);
        }
      }
    };
    speakWithPiper();
    return true;
  }

  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return false;
  const utterance = new SpeechSynthesisUtterance(text);
  const locale = ({ en: "en-US", de: "de-DE", fr: "fr-FR" })[language] || "en-US";
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith(language));
  const preferredVoice = voices.find((voice) => /microsoft|natural|google/i.test(voice.name)) || voices[0];
  if (preferredVoice) utterance.voice = preferredVoice;
  utterance.lang = preferredVoice?.lang || locale;
  if (onStarted) utterance.onstart = onStarted;
  if (onFinished) {
    utterance.onend = onFinished;
    utterance.onerror = (event) => {
      if (event?.error === "canceled" || event?.error === "interrupted") return;
      onError?.(event);
    };
  }
  utterance.rate = 0.9;
  utterance.pitch = 1.08;
  window.speechSynthesis.speak(utterance);
  return true;
}

export default function AuditionPage({ sentences, selectedLevel, setSelectedLevel, levels, audioEnabled, levelProgress = [], reviewWords = [] }) {
  const { t, interfaceLanguage, studyLanguage } = useLanguage();
  const filteredSentences = useMemo(
    () => (Array.isArray(sentences) ? sentences : [])
      .filter((item) => item && item.level === selectedLevel && item.word && item.englishTemplate)
      .filter((item) => studyLanguage === "en" || (item.translations?.[studyLanguage]?.sentence && item.translations?.[studyLanguage]?.word)),
    [sentences, selectedLevel, studyLanguage]
  );
  const levelWords = useMemo(
    () => [...new Set(filteredSentences
      .map((item) => getTargetWord(item, studyLanguage).toLowerCase())
      .filter(Boolean))],
    [filteredSentences]
  );
  const levelWordCount = levelWords.length;
  const [auditionCompletedWords, setAuditionCompletedWords] = useState(() => loadAuditionCompletedWords(studyLanguage));
  const completedWordsForLevel = useMemo(
    () => Array.isArray(auditionCompletedWords[selectedLevel]) ? auditionCompletedWords[selectedLevel] : [],
    [auditionCompletedWords, selectedLevel]
  );
  const auditionProgressPercent = useMemo(() => {
    if (!levelWordCount) return 0;
    const completed = new Set(completedWordsForLevel);
    return Math.round((levelWords.filter((word) => completed.has(word)).length / levelWordCount) * 100);
  }, [levelWords, levelWordCount, completedWordsForLevel]);
  const [cardIndex, setCardIndex] = useState(() => loadAuditionPosition(selectedLevel, studyLanguage));
  const [voiceAnswer, setVoiceAnswer] = useState("");
  const [result, setResult] = useState("");
  const [speechError, setSpeechError] = useState("");
  const [dontKnowCountdown, setDontKnowCountdown] = useState(null);
  const [autoVoiceStatus, setAutoVoiceStatus] = useState("idle");
  const [micLevel, setMicLevel] = useState(0);
  const [voiceConfetti, setVoiceConfetti] = useState(false);
  const [voiceModeActive, setVoiceModeActive] = useState(false);
  const [voicePreparing, setVoicePreparing] = useState(false);
  const [replayPending, setReplayPending] = useState(false);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [voiceCountdown, setVoiceCountdown] = useState(0);
  const autoVoiceRef = useRef(null);
  const confettiTimerRef = useRef(null);
  const manualInputRef = useRef(false);
  const retryTimerRef = useRef(null);
  const countdownTimerRef = useRef(null);
  const voiceAttemptIdRef = useRef(0);
  const voiceModeActiveRef = useRef(false);
  const wordInputRefs = useRef([]);
  const wordLastInputRefs = useRef([]);
  const sentence = filteredSentences.length
    ? filteredSentences[cardIndex % filteredSentences.length]
    : null;
  const targetText = getSentenceText(sentence, studyLanguage);
  const interfaceSentence = sentence?.translations?.[interfaceLanguage]?.sentence || (studyLanguage === "en" ? getEnglishCardTranslations(sentence)?.[interfaceLanguage]?.sentence : "") || (interfaceLanguage === "ru" ? sentence?.russian : "");
  const [maskedTokens, setMaskedTokens] = useState(() => createAuditionMask(targetText));
  const [wordAnswers, setWordAnswers] = useState({});

  const wordTokens = maskedTokens.filter((token) => token.isWord);
  // В аудировании заранее создаём независимые подсказки для каждого слова карточки.
  const openedPositionsByToken = useMemo(
    () => Object.fromEntries(
      wordTokens.map((token) => [token.id, createWordGapOpenedPositions(token.value)])
    ),
    [sentence?.id, targetText, maskedTokens]
  );
  // При возврате на вкладку восстанавливаем последнюю карточку выбранного уровня.
  useEffect(() => {
    setCardIndex(loadAuditionPosition(selectedLevel, studyLanguage));
  }, [selectedLevel, studyLanguage]);

  // Полностью останавливаем аудирование при уходе со страницы:
  // микрофон, повторные попытки, обратный отсчёт и синтез речи.
  useEffect(() => {
    return () => {
      voiceModeActiveRef.current = false;
      voiceAttemptIdRef.current += 1;
      window.clearTimeout(retryTimerRef.current);
      window.clearTimeout(countdownTimerRef.current);
      window.clearTimeout(confettiTimerRef.current);
      retryTimerRef.current = null;
      countdownTimerRef.current = null;
      confettiTimerRef.current = null;
      autoVoiceRef.current?.stop();
      autoVoiceRef.current = null;
      auditionSpeechRequestId += 1;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      stopAuditionPiperAudio();
    };
  }, []);

  // Позиция сохраняется отдельно для каждого уровня и переживает переключение вкладок.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(courseStorageKey(AUDITION_POSITION_KEY, studyLanguage)) || "{}");
      localStorage.setItem(courseStorageKey(AUDITION_POSITION_KEY, studyLanguage), JSON.stringify({
        ...(saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {}),
        [selectedLevel]: cardIndex,
      }));
    } catch (error) {
      console.warn("Не удалось сохранить позицию аудирования:", error);
    }
  }, [cardIndex, selectedLevel, studyLanguage]);

  useLayoutEffect(() => {
    manualInputRef.current = false;
    voiceModeActiveRef.current = false;
    voiceAttemptIdRef.current += 1;
    window.clearTimeout(retryTimerRef.current);
    window.clearTimeout(countdownTimerRef.current);
    autoVoiceRef.current?.stop();
    autoVoiceRef.current = null;
    setAutoVoiceStatus("idle");
    setMicLevel(0);
    setVoiceConfetti(false);
    setVoiceModeActive(false);
    setVoicePreparing(false);
    setVoiceCountdown(0);
    setReplayPending(false);
    setReplayPlaying(false);
    window.clearTimeout(confettiTimerRef.current);
    setVoiceAnswer("");
    setResult("");
    setSpeechError("");
    setDontKnowCountdown(null);
    setWordAnswers({});
    setMaskedTokens(createAuditionMask(targetText));
    wordInputRefs.current = [];
  }, [sentence?.id, targetText]);

  // Автоматически озвучиваем предложение при открытии и каждой смене карточки.
  // Учитываем общий переключатель звука и отменяем старую фразу перед новой.
  useEffect(() => {
    if (!audioEnabled || !targetText || !("speechSynthesis" in window)) return undefined;

    speakAuditionSentence(targetText, studyLanguage);

    return () => {
      auditionSpeechRequestId += 1;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      stopAuditionPiperAudio();
    };
  }, [sentence?.id, targetText, studyLanguage, audioEnabled]);

  // «Подсказка» временно раскрывает все буквы на 3 секунды.
  // После исчезновения подсказки введённые пользователем буквы сохраняются.
  useEffect(() => {
    if (dontKnowCountdown === null) return undefined;
    const timer = window.setTimeout(() => {
      if (dontKnowCountdown <= 1) {
        setDontKnowCountdown(null);
      } else {
        setDontKnowCountdown((current) => current === null ? null : current - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [dontKnowCountdown]);

  useEffect(() => {
    try {
      localStorage.setItem(courseStorageKey(AUDITION_PROGRESS_KEY, studyLanguage), JSON.stringify(auditionCompletedWords));
    } catch (error) {
      console.warn("Не удалось сохранить прогресс аудирования:", error);
    }
  }, [auditionCompletedWords, studyLanguage]);

  // Автоматически переходим дальше после короткой паузы с правильным ответом.
  useEffect(() => {
    if (result !== "correct") return undefined;
    const timer = window.setTimeout(() => {
      setCardIndex((current) => (current + 1) % Math.max(1, filteredSentences.length));
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [result, sentence?.id, filteredSentences.length]);

  function beginVoiceCountdown(onComplete) {
    window.clearTimeout(countdownTimerRef.current);
    setVoicePreparing(true);
    setVoiceCountdown(3);
    let remaining = 3;
    const tick = () => {
      countdownTimerRef.current = window.setTimeout(() => {
        remaining -= 1;
        if (remaining > 0) {
          setVoiceCountdown(remaining);
          tick();
          return;
        }
        countdownTimerRef.current = null;
        setVoiceCountdown(0);
        setVoicePreparing(false);
        onComplete();
      }, 1000);
    };
    tick();
  }

  function scheduleVoiceRetry(message = t("card.voiceNotRecognized")) {
    if (!voiceModeActiveRef.current) return;
    setAutoVoiceStatus("idle");
    setMicLevel(0);
    setSpeechError(message);
    setVoicePreparing(false);
    setVoiceCountdown(0);
    window.clearTimeout(retryTimerRef.current);
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      if (!voiceModeActiveRef.current) return;
      beginVoiceCountdown(() => {
        if (voiceModeActiveRef.current) startVoiceInput();
      });
    }, 1000);
  }

  function startContinuousVoiceMode() {
    if (!targetText || result === "correct") return;
    manualInputRef.current = false;
    voiceModeActiveRef.current = true;
    setVoiceModeActive(true);
    setSpeechError("");
    setVoiceAnswer("");
    window.clearTimeout(retryTimerRef.current);
    window.clearTimeout(countdownTimerRef.current);
    voiceAttemptIdRef.current += 1;
    autoVoiceRef.current?.stop();
    autoVoiceRef.current = null;
    beginVoiceCountdown(startVoiceInput);
  }

  function stopContinuousVoiceMode() {
    voiceModeActiveRef.current = false;
    voiceAttemptIdRef.current += 1;
    setVoiceModeActive(false);
    setVoicePreparing(false);
    setVoiceCountdown(0);
    window.clearTimeout(retryTimerRef.current);
    window.clearTimeout(countdownTimerRef.current);
    retryTimerRef.current = null;
    countdownTimerRef.current = null;
    autoVoiceRef.current?.stop();
    autoVoiceRef.current = null;
    auditionSpeechRequestId += 1;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    stopAuditionPiperAudio();
    setAutoVoiceStatus("idle");
    setMicLevel(0);
  }

  function markCurrentWordCompleted() {
    if (!sentence?.word) return;
    const completedWord = getTargetWord(sentence, studyLanguage).toLowerCase();
    setAuditionCompletedWords((current) => {
      const levelWords = Array.isArray(current[selectedLevel]) ? current[selectedLevel] : [];
      if (!completedWord || levelWords.includes(completedWord)) return current;
      return { ...current, [selectedLevel]: [...levelWords, completedWord] };
    });
  }

  function startVoiceInput() {
    if (!targetText || !voiceModeActiveRef.current || result === "correct") return;
    window.clearTimeout(retryTimerRef.current);
    retryTimerRef.current = null;
    const attemptId = ++voiceAttemptIdRef.current;
    autoVoiceRef.current?.stop();
    setSpeechError("");
    setVoiceAnswer("");
    setVoicePreparing(false);
    setVoiceCountdown(0);
    setAutoVoiceStatus("listening");
    const capture = startAutoVoiceCapture({
      expectedWord: targetText,
      t,
      transcriptionMode: "sentence",
      language: studyLanguage,
      whisperModel: "medium",
      silenceMs: 900,
      maxRecordingMs: 20000,
      speechConfirmMs: 250,
      calibrationMs: 350,
      noSpeechTimeoutMs: 4000,
      onStatus: (status) => {
        if (attemptId !== voiceAttemptIdRef.current) return;
        setAutoVoiceStatus(status);
        if (status !== "listening") setMicLevel(0);
      },
      onLevel: (level) => {
        if (attemptId === voiceAttemptIdRef.current) setMicLevel(level);
      },
      onError: (message) => {
        if (attemptId !== voiceAttemptIdRef.current) return;
        if (/доступ к микрофону/i.test(message || "")) {
          // Permission errors will not resolve by retrying; stop the voice loop.
          stopContinuousVoiceMode();
          setSpeechError(t("ui.voice.permission"));
          return;
        }
        scheduleVoiceRetry(t("ui.voice.failed"));
      },
      onNoSpeech: () => {
        if (attemptId !== voiceAttemptIdRef.current) return;
        scheduleVoiceRetry(t("card.voiceNotRecognized"));
      },
      onText: (recognizedText) => {
        if (attemptId !== voiceAttemptIdRef.current || manualInputRef.current) return;
        const transcript = String(recognizedText || "").trim();
        setVoiceAnswer(transcript);
        setMicLevel(0);
        if (normalizeSentence(transcript) === normalizeSentence(targetText)) {
          setVoiceConfetti(true);
          window.clearTimeout(confettiTimerRef.current);
          confettiTimerRef.current = window.setTimeout(() => setVoiceConfetti(false), 1400);
          setWordAnswers(Object.fromEntries(wordTokens.map((token) => [token.id, [...token.value]])));
          setSpeechError("");
          markCurrentWordCompleted();
          setResult("correct");
          voiceModeActiveRef.current = false;
          setVoiceModeActive(false);
          setVoicePreparing(false);
          setVoiceCountdown(0);
          setAutoVoiceStatus("idle");
        } else {
          voiceModeActiveRef.current = false;
          setVoiceModeActive(false);
          setVoicePreparing(false);
          setVoiceCountdown(0);
          setAutoVoiceStatus("idle");
          setSpeechError(t("card.sentenceRecognitionFailed"));
          setResult("incorrect");
        }
      },
    });
    autoVoiceRef.current = capture;
    capture.start();
  }

  function playSentenceAndListen() {
    if (!targetText || result === "correct") return;
    // Playback is independent: the replay button must never activate the microphone.
    window.clearTimeout(retryTimerRef.current);
    window.clearTimeout(countdownTimerRef.current);
    retryTimerRef.current = null;
    countdownTimerRef.current = null;
    voiceAttemptIdRef.current += 1;
    autoVoiceRef.current?.stop();
    autoVoiceRef.current = null;
    voiceModeActiveRef.current = false;
    setVoiceModeActive(false);
    setVoicePreparing(false);
    setVoiceCountdown(0);
    setAutoVoiceStatus("speaking");
    setReplayPending(true);
    setReplayPlaying(false);
    setSpeechError("");
    const ok = speakAuditionSentence(targetText, studyLanguage,
      () => {
        setReplayPending(false);
        setReplayPlaying(true);
      },
      () => {
        setReplayPending(false);
        setReplayPlaying(false);
        setAutoVoiceStatus("idle");
      },
      () => {
        setReplayPending(false);
        setReplayPlaying(false);
        setAutoVoiceStatus("idle");
        setSpeechError(t("card.speechPlaybackFailed"));
      }
    );
    if (!ok) {
      setReplayPending(false);
      setReplayPlaying(false);
      setAutoVoiceStatus("idle");
      setSpeechError(t("card.speechUnsupported"));
    }
  }

  function updateWordAnswer(token, nextValue) {
    manualInputRef.current = true;
    stopContinuousVoiceMode();
    const nextAnswers = { ...wordAnswers, [token.id]: nextValue };
    setWordAnswers(nextAnswers);
    setVoiceAnswer("");
    setResult("");
    window.clearTimeout(retryTimerRef.current);

    const assembled = maskedTokens.map((part) => {
      if (!part.isWord) return part.value;
      return (nextAnswers[part.id] || []).join("");
    }).join("");

    const complete = wordTokens.every((word) => {
      const letters = nextAnswers[word.id] || [];
      return letters.length === [...word.value].length && letters.every(Boolean);
    });

    if (complete) {
      const isCorrect = normalizeSentence(assembled) === normalizeSentence(targetText);
      if (isCorrect) markCurrentWordCompleted();
      setResult(isCorrect ? "correct" : "incorrect");
    }
  }

  function handleDontKnow() {
    stopContinuousVoiceMode();
    manualInputRef.current = false;
    setVoiceAnswer("");
    setResult("");
    setSpeechError("");
    setDontKnowCountdown(3);
  }

  function nextCard() {
    setCardIndex((current) => (current + 1) % Math.max(1, filteredSentences.length));
  }

  if (!sentence) {
    return (
      <section className="panel audition-panel">
        <h2>{t("nav.listening")}</h2>
        <p>{t("card.noSentences")}</p>
      </section>
    );
  }

  let wordIndex = 0;

  return (
    <section className={"panel audition-panel study-panel" + (result === "correct" ? " answer-correct" : "")}>
      <div className="review-progress-meta audition-level-meta">
        <div className="level-selector">
          <div className="level-label-group">
            <label htmlFor="audition-level">{t("card.level")}</label>
  
          </div>
          <select id="audition-level" value={selectedLevel} onChange={(event) => setSelectedLevel(event.target.value)}>
            {levels.map((level) => <option key={level} value={level}>{level}</option>)}
          </select>
          <div className="learning-progress-card learning-progress-card-compact" aria-label={`${t("card.progress")}: ${auditionProgressPercent}%`}>
            <div className="learning-progress-heading">
              <span>{t("card.progress")}</span>
              <strong>{auditionProgressPercent}%</strong>
            </div>
            <div className="learning-progress-track">
              <div className="learning-progress-fill" style={{ width: `${auditionProgressPercent}%` }} />
            </div>
          </div>
          <span className="audition-counter audition-counter-uppercase">{t("card.sentenceCounter").replace("{current}", String(cardIndex + 1)).replace("{total}", String(filteredSentences.length))}</span>
        </div>
      </div>

      <div className={`study-card-shell audition-card-shell${result === "correct" ? " is-answered is-success" : ""}`}>
        <p className="eyebrow audition-card-heading">{t("card.listenPrompt")}</p>
        <div className="study-card-image-slot audition-image-slot">
          <AuditionWordImage key={sentence.id} sentence={sentence} t={t} />
        </div>
        <div className="audition-mask" aria-label={t("card.listenPrompt")}>
          {maskedTokens.map((token) => {
            if (!token.isWord) return <span key={token.id}>{token.value}</span>;

            const currentWordIndex = wordIndex++;
            if (!wordInputRefs.current[currentWordIndex]) {
              wordInputRefs.current[currentWordIndex] = { current: null };
            }
            if (!wordInputRefs.current[currentWordIndex + 1]) {
              wordInputRefs.current[currentWordIndex + 1] = { current: null };
            }
            const thisWordRef = wordInputRefs.current[currentWordIndex];
            const nextWordRef = wordInputRefs.current[currentWordIndex + 1];
            const thisWordLastRef = wordLastInputRefs.current[currentWordIndex] ||
              (wordLastInputRefs.current[currentWordIndex] = { current: null });
            const previousWordToken = wordTokens[currentWordIndex - 1];
            const previousWordLastRef = currentWordIndex > 0
              ? wordLastInputRefs.current[currentWordIndex - 1]
              : null;

            return (
              <WordGap
                key={`${sentence.id}-${token.id}`}
                sentence={{ id: `${sentence.id}-${token.id}`, word: token.value }}
                value={wordAnswers[token.id] || Array([...token.value].length).fill("")}
                onChange={(nextValue) => updateWordAnswer(token, nextValue)}
                disabled={result === "correct" || dontKnowCountdown !== null}
                autoFocus={currentWordIndex === 0}
                firstInputRef={thisWordRef}
                lastInputRef={thisWordLastRef}
                nextInputRef={nextWordRef}
                previousWordValue={previousWordToken
                  ? (wordAnswers[previousWordToken.id] || Array([...previousWordToken.value].length).fill(""))
                  : null}
                previousWordOnChange={previousWordToken
                  ? (nextValue) => updateWordAnswer(previousWordToken, nextValue)
                  : null}
                previousWordLastInputRef={previousWordLastRef}
                showMistakes={result === "incorrect"}
                openedPositions={openedPositionsByToken[token.id]}
                revealAll={dontKnowCountdown !== null}
                soundEnabled={audioEnabled}
              />
            );
          })}
        </div>

        {interfaceSentence && (
          <p className="russian-sentence audition-success-translation audition-interface-translation">
            {interfaceSentence}
          </p>
        )}

        {result === "correct" ? (
          <>
            <div className="study-card-review-progress audition-success-progress"
              role="progressbar"
              aria-label={t("ui.audition.levelProgress").replace("{level}", selectedLevel).replace("{percent}", String(auditionProgressPercent))}
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={auditionProgressPercent}>
              <div className="study-card-review-progress-heading">
                <span>{t("card.levelProgress")} {selectedLevel}</span>
                <strong>{auditionProgressPercent}%</strong>
              </div>
              <div className="study-card-review-progress-track audition-level-progress-track">
                <span className="is-filled" style={{ width: `${auditionProgressPercent}%` }} />
              </div>
            </div>
            
            <p className="study-result-english audition-success-english">{targetText}</p>
            <div className="answer-result-card is-correct" role="status" aria-live="polite">
              <CorrectFeedback message={t("card.correctFeedback")} />
            </div>
          </>
        ) : (
          <div className="study-card-footer">
            {voiceModeActive && (
              <p className="word-voice-status" role="status" aria-live="polite">
                <span className={`voice-speaking-indicator${autoVoiceStatus === "listening" ? " is-visible" : ""}`} aria-hidden="true">
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="3"/><path d="M5 20c.7-3.4 3.1-5 7-5s6.3 1.6 7 5"/><path d="M3 10v4m18-4v4"/></svg>
                </span>
                <span className={`voice-status-label${autoVoiceStatus === "listening" ? " is-speaking" : voicePreparing && voiceCountdown > 0 ? " is-countdown" : ""}`}>
                  {autoVoiceStatus === "listening" ? t("card.voiceSpeak") :
                    autoVoiceStatus === "transcribing" ? t("card.voiceTranscribing") :
                    autoVoiceStatus === "speaking" ? t("card.listenPrompt") :
                    voicePreparing ? (speechError
                      ? `${speechError}. ${t("card.voiceRetryCountdown").replace("{count}", String(voiceCountdown))}`
                      : t("card.voiceRetryCountdown").replace("{count}", String(voiceCountdown))) :
                    speechError || t("card.voiceEnabled")}
                </span>
              </p>
            )}

            <div className="form-actions word-answer-actions">
              <button className={`button button-secondary word-microphone-button${voiceModeActive ? " is-preparing" : ""}${autoVoiceStatus === "listening" ? " is-listening" : ""}${autoVoiceStatus === "transcribing" ? " is-transcribing" : ""}`}
                type="button"
                onClick={voiceModeActive ? stopContinuousVoiceMode : startContinuousVoiceMode}
                disabled={result === "correct"}
                aria-label={voiceModeActive ? t("card.voiceExit") : t("card.voiceStart")}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z"/><path d="M19 11a7 7 0 0 1-14 0M12 18v4m-4 0h8"/></svg>
                <span className="voice-button-label">{voiceModeActive ? t("card.voiceExit") : t("card.voiceStart")}</span>
              </button>
              <button className={`button audition-replay-button${replayPending ? " is-pending" : ""}${replayPlaying ? " is-playing" : ""}`} type="button" onClick={playSentenceAndListen} disabled={result === "correct"} aria-pressed={replayPlaying}>
                {replayPlaying ? t("card.playing") : replayPending ? t("card.preparingAudio") : t("card.listenAgain")}
              </button>
              <button className="button button-secondary button-dont-know" type="button" onClick={handleDontKnow}
                disabled={dontKnowCountdown !== null}>
                {t("card.hint")}
              </button>
            </div>

            {dontKnowCountdown !== null && (
              <div className="audition-countdown" role="status" aria-live="assertive">
                {t("card.hintDisappears").replace("{count}", String(dontKnowCountdown))}
              </div>
            )}
            {speechError && <p className="audition-speech-error" role="status">{speechError}</p>}
            {voiceAnswer && (
              <p className={`audition-voice-answer${normalizeSentence(voiceAnswer) !== normalizeSentence(targetText) ? " is-incorrect" : ""}`}>
                {t("card.recognized")} {voiceAnswer}
              </p>
            )}
            {result === "incorrect" && (
              <div className="audition-feedback audition-feedback-incorrect" role="alert">
                <strong>{t("card.mistakesMade")}</strong>
                <span>{t("card.fixToContinue")}</span>
                {voiceAnswer && (
                  <button className="button button-primary voice-retry-button" type="button" onClick={startContinuousVoiceMode}>
                    {t("card.tryAgain")}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
