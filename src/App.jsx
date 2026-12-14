import { SENTENCES } from "./sentences.js";
import WordGap from "./components/LetterGap.jsx";
import CorrectFeedback from "./components/CorrectFeedback.jsx";
import AuditionPage from "./pages/AuditionPage.jsx";
import VideoPage from "./pages/VideoPage.jsx";
import GrammarPage from "./pages/GrammarPage.jsx";
import GrammarTestPage from "./pages/GrammarTestPage.jsx";
import LanguageSettings from "./components/LanguageSettings.jsx";
import { useLanguage } from "./i18n/LanguageContext.jsx";
import { getEnglishCardTranslations, toEnglishCourseCard } from "./data/courses/english.js";
import { WORD_COURSES } from "./data/courses/wordCourses.js";
import { STUDY_LANGUAGES } from "./i18n/languages.js";
import { readCourseProgress, writeCourseProgress } from "./utils/courseProgress.js";
import { courseStorageKey } from "./utils/courseStorage.js";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { startAutoVoiceCapture } from "./utils/autoVoice.js";




const STORAGE_KEY = "english-word-trainer-v1";



function isValidSentence(sentence) {
  return Boolean(
    sentence &&
    typeof sentence === "object" &&
    sentence.id != null &&
    typeof sentence.level === "string" &&
    LEVELS.includes(sentence.level) &&
    typeof sentence.word === "string" &&
    sentence.word.trim() &&
    typeof sentence.russian === "string" &&
    typeof sentence.englishTemplate === "string" &&
    sentence.englishTemplate.includes("{word}") &&
    (sentence.revealIndices == null || Array.isArray(sentence.revealIndices))
  );
}

function loadSentenceState(language = "en") {
  const courseSentences = language === "en" ? SENTENCES : (WORD_COURSES[language] || []);
  const storageKey = courseStorageKey(STORAGE_KEY, language);
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      const deletedBuiltInIds = Array.isArray(parsed?.deletedBuiltInIds)
        ? parsed.deletedBuiltInIds.filter((id) => typeof id === "string")
        : [];
      const builtInById = new Map(courseSentences.map((sentence) => [sentence.id, sentence]));
      const builtInIds = new Set(builtInById.keys());
      let overrides = {};
      let userCreated = [];

      if (!Array.isArray(parsed) && parsed?.version === 2 && parsed.overrides && typeof parsed.overrides === "object") {
        overrides = parsed.overrides;
        userCreated = Array.isArray(parsed.userCreated) ? parsed.userCreated.filter(isValidSentence) : [];
      } else {
        // Migrate the previous full-card array into field-level overrides.
        const savedSentences = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.sentences) ? parsed.sentences : [];
        const validParsed = savedSentences.filter((sentence) =>
          isValidSentence(sentence) &&
          !/^(?:a1|a2|b1|b2|c1)_(?:0*(?:5[1-9]|[6-7]\d|80))$/i.test(String(sentence.id))
        );
        for (const savedSentence of validParsed) {
          const base = builtInById.get(savedSentence.id);
          if (!base) {
            userCreated.push(savedSentence);
            continue;
          }
          const changedFields = Object.fromEntries(
            Object.entries(savedSentence).filter(([key, value]) =>
              key !== "id" && JSON.stringify(value) !== JSON.stringify(base[key])
            )
          );
          if (Object.keys(changedFields).length) overrides[savedSentence.id] = changedFields;
        }
      }

      const deletedIds = new Set(deletedBuiltInIds);
      const mergedBuiltIn = courseSentences
        .filter((sentence) => !deletedIds.has(sentence.id))
        .map((sentence) => {
          const savedOverrides = overrides[sentence.id] || {};
          const merged = {
            ...sentence,
            ...savedOverrides,
            // Russian card text is canonical source data. Older localStorage
            // overrides may contain a translated sentence in these fields.
            russian: sentence.russian,
            russianWord: sentence.russianWord,
            // Preserve canonical locale entries when an older localStorage
            // override contains only a partial translations object.
            translations: savedOverrides.translations
              ? { ...(sentence.translations || {}), ...savedOverrides.translations }
              : sentence.translations,
          };
          return isValidSentence(merged) ? merged : sentence;
        });
      const validUserCreated = userCreated.filter((sentence) =>
        isValidSentence(sentence) && !builtInIds.has(sentence.id)
      );
      return {
        sentences: [...mergedBuiltIn, ...validUserCreated],
        overrides,
        userCreated: validUserCreated,
        deletedBuiltInIds,
      };
    }
  } catch (error) {
    console.error("Ошибка загрузки предложений:", error);
  }
  return {
    sentences: courseSentences.filter(isValidSentence),
    overrides: {},
    userCreated: [],
    deletedBuiltInIds: [],
  };
}


const REVIEW_INTERVALS = [5, 10, 20, 40, 80, 160];
const LEVELS = ["A1", "A2", "B1", "B2", "C1"];

function normalizeWord(word) {
  return String(word || "").trim().toLowerCase();
}

function renderRussianSentence(sentence, targetWord) {
  sentence = String(sentence || "").replace(/\.+\s*$/, "");
  const normalize = (value) => String(value || "").toLocaleLowerCase().replace(/[^\p{L}]/gu, "");
  const target = normalize(targetWord);
  if (!target) return sentence;

  return String(sentence || "").split(/(\p{L}+)/u).map((part, index) => {
    if (!/\p{L}/u.test(part)) return part;
    const token = normalize(part);
    const matches = token.length > 0 && token === target;
    return matches
      ? <span className="target-translation" key={index}>{part}</span>
      : part;
  });
}

function getLocalDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadLearningData(language = "en") {
  const emptyStats = {
    totalAnswers: 0,
    correctAnswers: 0,
    streak: 0,
    daily: { date: getLocalDateKey(), count: 0 },
  };
  try {
    const parsed = readCourseProgress(language);
    if (parsed && parsed.version === 1 && parsed.words) {
      return {
        version: 1,
        completedCount: Number(parsed.completedCount) || 0,
        words: parsed.words,
        stats: {
          ...emptyStats,
          ...(parsed.stats || {}),
          daily: parsed.stats?.daily || emptyStats.daily,
        },
      };
    }
  } catch (error) {
    console.error("Ошибка загрузки прогресса:", error);
  }
  return { version: 1, completedCount: 0, words: {}, stats: emptyStats };
}

function selectNextSentence(sentences, learningData) {
  const unique = new Map();
  sentences.forEach((sentence) => {
    const key = normalizeWord(sentence.word);
    if (key && !unique.has(key)) unique.set(key, sentence);
  });

  const entries = Array.from(unique.entries());
  const due = entries
    .filter(([key]) => {
      const state = learningData.words[key];
      return state && state.status === "REVIEW" &&
        state.dueAt <= learningData.completedCount;
    })
    .sort((a, b) => {
      const left = learningData.words[a[0]];
      const right = learningData.words[b[0]];
      return (left.dueAt - right.dueAt) || ((left.order || 0) - (right.order || 0));
    });

  if (due.length) return due[0][1];

  const fresh = entries.find(([key]) => {
    const state = learningData.words[key];
    return !state || state.status === "NEW";
  });
  if (fresh) return fresh[1];

  // No new words and no review item due yet: continue with the nearest review.
  const soonest = entries
    .filter(([key]) => learningData.words[key]?.status === "REVIEW")
    .sort((a, b) =>
      (learningData.words[a[0]].dueAt - learningData.words[b[0]].dueAt) ||
      ((learningData.words[a[0]].order || 0) - (learningData.words[b[0]].order || 0))
    )[0];
  return soonest ? soonest[1] : null;
}

function recordWordAnswer(previous, word, isCorrect) {
  const key = normalizeWord(word);
  const completedCount = previous.completedCount + 1;
  const old = previous.words[key] || { status: "NEW", stage: 0 };
  const words = { ...previous.words };

  if (!isCorrect) {
    words[key] = {
      status: "REVIEW",
      stage: 1,
      dueAt: completedCount + REVIEW_INTERVALS[0],
      order: completedCount,
    };
  } else if (old.status === "NEW") {
    words[key] = { status: "MASTERED", stage: 6, masteredAt: completedCount };
  } else if (old.status === "REVIEW") {
    if (old.stage >= REVIEW_INTERVALS.length) {
      words[key] = { status: "MASTERED", stage: 6, masteredAt: completedCount };
    } else {
      const nextStage = old.stage + 1;
      words[key] = {
        status: "REVIEW",
        stage: nextStage,
        dueAt: completedCount + REVIEW_INTERVALS[nextStage - 1],
        order: completedCount,
      };
    }
  }

  const previousStats = previous.stats || {
    totalAnswers: 0,
    correctAnswers: 0,
    streak: 0,
    daily: { date: getLocalDateKey(), count: 0 },
  };
  const today = getLocalDateKey();
  const dailyCount = previousStats.daily?.date === today
    ? (Number(previousStats.daily.count) || 0) + 1
    : 1;
  const stats = {
    totalAnswers: (Number(previousStats.totalAnswers) || 0) + 1,
    correctAnswers: (Number(previousStats.correctAnswers) || 0) + (isCorrect ? 1 : 0),
    streak: isCorrect ? (Number(previousStats.streak) || 0) + 1 : 0,
    daily: { date: today, count: dailyCount },
  };

  return { version: 1, completedCount, words, stats };
}

const VIDEO_LIBRARY_KEY = "english-word-trainer-video-library-v1";
const VIDEO_PROGRESS_KEY = "english-word-trainer-video-progress-v1";

function loadCompletedVideoIds(language = "en") {
  try {
    const saved = JSON.parse(localStorage.getItem(courseStorageKey(VIDEO_PROGRESS_KEY, language)) || "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function loadVideos(language = "en") {
  try {
    const saved = localStorage.getItem(courseStorageKey(VIDEO_LIBRARY_KEY, language));
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && item.id && item.url).map((item) => Object.fromEntries(Object.entries(item).filter(([key]) => key !== "transcript")))
      : [];
  } catch {
    return [];
  }
}

function getYouTubeVideoId(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.split("/").filter(Boolean)[0] || "";
    if (parsed.searchParams.get("v")) return parsed.searchParams.get("v");
    const parts = parsed.pathname.split("/").filter(Boolean);
    const marker = parts.findIndex((part) => ["embed", "shorts", "live"].includes(part));
    return marker >= 0 ? parts[marker + 1] || "" : "";
  } catch {
    return "";
  }
}

function VideoTimeFields({ label, value, onSave, allowEmpty = false }) {
  const { t } = useLanguage();
  const initial = String(value || "").split(":");
  const [minutes, setMinutes] = useState(initial.length > 1 ? initial[initial.length - 2] : (initial[0] || ""));
  const [seconds, setSeconds] = useState(initial.length > 1 ? initial[initial.length - 1] : "00");

  useEffect(() => {
    const parts = String(value || "").split(":");
    setMinutes(value ? (parts.length > 1 ? parts[parts.length - 2] : parts[0]) : "");
    setSeconds(value ? (parts.length > 1 ? parts[parts.length - 1] : "00") : "");
  }, [value]);

  function saveParts() {
    if (allowEmpty && !minutes.trim() && !seconds.trim()) {
      onSave("");
      return;
    }
    const mins = Math.max(0, Number.parseInt(minutes || "0", 10) || 0);
    const secs = Math.min(59, Math.max(0, Number.parseInt(seconds || "0", 10) || 0));
    onSave(`${mins}:${String(secs).padStart(2, "0")}`);
  }

  return (
    <div className="admin-video-time-field">
      <span>{label}</span>
      <div className="admin-video-time-inputs" onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) saveParts();
      }}>
        <label><input type="number" min="0" step="1" value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
          placeholder="0" aria-label={`${label}: ${t("admin.minutes")}`} /> <small>{t("admin.minutes")}</small></label>
        <label><input type="number" min="0" max="59" step="1" value={seconds}
          onChange={(event) => setSeconds(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
          placeholder="0" aria-label={`${label}: ${t("admin.seconds")}`} /> <small>{t("admin.seconds")}</small></label>
      </div>
    </div>
  );
}

function createId() {

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;

}



// Открытые буквы сразу помещаются на свои места.


function getSentenceTargetWord(sentence, studyLanguage) {
  const target = String(sentence?.word || "").trim();
  const source = String(sentence?.englishTemplate || "");
  if (!target || !source || source.includes("{word}")) return target;

  const characters = [...source];
  const targetCharacters = [...target];
  const targetIndex = source.toLocaleLowerCase().indexOf(target.toLocaleLowerCase());

  if (targetIndex >= 0) {
    let start = targetIndex;
    let end = targetIndex + targetCharacters.length;
    const isLetter = (character) => Boolean(character) && /\p{L}/u.test(character);
    while (start > 0 && isLetter(characters[start - 1])) start--;
    while (end < characters.length && isLetter(characters[end])) end++;
    return characters.slice(start, end).join("");
  }

  // Icelandic words can change their stem when declined (e.g. gluggi → gluggann).
  // If the lemma is not a literal substring, locate the sentence token with the
  // strongest shared beginning so the complete declined form can still be masked.
  if (studyLanguage === "is") {
    const tokens = [...source.matchAll(/\p{L}+/gu)].map((match) => match[0]);
    const lemma = target.toLocaleLowerCase();
    let bestToken = "";
    let bestPrefix = 0;
    for (const token of tokens) {
      const candidate = token.toLocaleLowerCase();
      let prefix = 0;
      while (prefix < lemma.length && prefix < candidate.length && lemma[prefix] === candidate[prefix]) prefix++;
      if (prefix > bestPrefix) {
        bestPrefix = prefix;
        bestToken = token;
      }
    }
    if (bestPrefix >= Math.min(3, Math.ceil([...lemma].length * 0.4))) return bestToken;
  }

  return target;
}

function createInitialAnswer(sentence, studyLanguage) {
  if (!sentence) return [];

  const inputWord = studyLanguage === "is"
    ? String(sentence.word || "").trim()
    : getSentenceTargetWord(sentence, studyLanguage);
  const letters = [...inputWord];

  // Все поля изначально пустые, включая открытые буквы.
  // Открытые буквы остаются подсказками, но пользователь вводит их сам.
  return letters.map(() => "");
}




// Каждая буква слова находится в отдельном поле ввода.





// Озвучивание предложений: Piper Salka для исландского, browser TTS для остальных языков.
let speechRequestId = 0;
let currentPiperAudio = null;
let currentPiperAudioUrl = null;

function stopPiperAudio() {
  if (currentPiperAudio) {
    currentPiperAudio.onended = null;
    currentPiperAudio.onerror = null;
    currentPiperAudio.pause();
    currentPiperAudio.src = "";
    currentPiperAudio = null;
  }

  if (currentPiperAudioUrl) {
    URL.revokeObjectURL(currentPiperAudioUrl);
    currentPiperAudioUrl = null;
  }
}

function getStudyLanguageSentenceText(sentence, language) {
  if (!sentence) return "";

  // Built-in cards must always speak the canonical text for the selected course.
  // This prevents stale/localStorage overrides from leaking another language's sentence.
  const courseCards = language === "en" ? SENTENCES : (WORD_COURSES[language] || []);
  const canonicalCard = courseCards.find((card) =>
    card.id === sentence.id || (sentence.sourceId && card.sourceId === sentence.sourceId)
  );
  const source = canonicalCard || sentence;
  return String(source.englishTemplate || "").replace("{word}", source.word || "");
}

function speakEnglish(text, onFinished, language = "en") {
  if (!text) return false;

  const requestId = ++speechRequestId;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  stopPiperAudio();

  // Icelandic: use the local Piper voice Salka.
  if (language === "is") {
    const speakWithPiper = async () => {
      try {
        const response = await fetch("/api/tts/is", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });

        if (!response.ok) {
          throw new Error(`Icelandic TTS error: ${response.status}`);
        }

        const blob = await response.blob();
        if (requestId !== speechRequestId) return;

        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);
        currentPiperAudio = audio;
        currentPiperAudioUrl = audioUrl;

        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;

          if (requestId === speechRequestId) {
            stopPiperAudio();
            onFinished?.();
          }
        };

        audio.onended = finish;
        audio.onerror = finish;
        await audio.play();
      } catch (error) {
        if (requestId === speechRequestId) {
          console.error("Icelandic Piper TTS failed:", error);
          stopPiperAudio();
          onFinished?.();
        }
      }
    };

    speakWithPiper();
    return true;
  }

  // Keep the existing browser speech synthesis for English, German and French.
  if (
    !("speechSynthesis" in window) ||
    !("SpeechSynthesisUtterance" in window)
  ) {
    return false;
  }

  const startSpeaking = () => {
    if (requestId !== speechRequestId) return;
    const voices = window.speechSynthesis.getVoices();
    const languagePrefixes = { en: "en", de: "de", fr: "fr" };
    const courseVoices = voices.filter((voice) =>
      voice.lang.toLowerCase().startsWith(languagePrefixes[language] || "en")
    );
    const preferredVoice =
      courseVoices.find((voice) =>
        voice.lang.toLowerCase().startsWith(
          ({ en: "en-us", de: "de-de", fr: "fr-fr" })[language] || "en-us"
        )
      ) || courseVoices[0];

    const utterance = new SpeechSynthesisUtterance(text);
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.lang =
      preferredVoice?.lang ||
      ({ en: "en-US", de: "de-DE", fr: "fr-FR" })[language] ||
      "en-US";
    utterance.rate = 0.9;
    utterance.pitch = 1.08;

    let finished = false;
    const finish = () => {
      if (requestId === speechRequestId && !finished) {
        finished = true;
        onFinished?.();
      }
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
  };

  if (window.speechSynthesis.getVoices().length) {
    startSpeaking();
  } else {
    let fallbackTimer = window.setTimeout(() => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", onVoicesChanged);
      startSpeaking();
    }, 500);
    const onVoicesChanged = () => {
      window.clearTimeout(fallbackTimer);
      window.speechSynthesis.removeEventListener?.("voiceschanged", onVoicesChanged);
      startSpeaking();
    };
    window.speechSynthesis.addEventListener?.("voiceschanged", onVoicesChanged);
  }
  return true;
}

const REVIEW_STAGE_ICONS = ["🌱", "🌿", "🌳", "⭐", "🏆", "👑"];

const STUDY_LANGUAGE_LABELS = {
  ru: { en: "английском", is: "исландском", de: "немецком", fr: "французском" },
  uk: { en: "англійською", is: "ісландською", de: "німецькою", fr: "французькою" },
  en: { en: "English", is: "Icelandic", de: "German", fr: "French" },
  is: { en: "ensku", is: "íslensku", de: "þýsku", fr: "frönsku" },
  de: { en: "Englisch", is: "Isländisch", de: "Deutsch", fr: "Französisch" },
  fr: { en: "anglais", is: "islandais", de: "allemand", fr: "français" },
};

function ReviewLadder({ stage = 1, compact = false }) {
  const { t } = useLanguage();
  // Stage 6 is the final interval still waiting for a successful answer.
  // Keep the last icon empty until that final review is passed.
  const currentStage = Math.min(5, Math.max(1, Number(stage) || 1));
  return (
    <div
      className={compact ? "review-ladder review-ladder-compact" : "review-ladder"}
      role="progressbar"
      aria-label={t("review.stage").replace("{stage}", String(currentStage))}
      aria-valuemin={1}
      aria-valuemax={6}
      aria-valuenow={currentStage}
    >
      <div className="review-ladder-steps">
        {REVIEW_STAGE_ICONS.map((icon, index) => (
          <span
            key={icon}
            className={index < currentStage ? "review-ladder-step reached" : "review-ladder-step"}
            aria-hidden="true"
            title={t("review.stageTitle").replace("{stage}", String(index + 1))}
          >
            {icon}
          </span>
        ))}
      </div>
    </div>
  );
}

// Загружает локальную иллюстрацию, а при её отсутствии ищет подходящую в Openverse.
// Загружает локальное изображение слова или получает его с Pixabay и сохраняет на диск.
const WordImage = ({ sentence, onReady, t }) => {
  const word = sentence?.word;
  const [image, setImage] = useState(null);
  const [status, setStatus] = useState("loading");
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    if (!word) {
      setImage(null);
      setStatus("empty");
      onReady?.();
      return undefined;
    }

    const controller = new AbortController();
    setImage(null);
    setImageLoaded(false);
    setStatus("loading");

    async function loadWordImage() {
      const key = String(word).toLowerCase().trim();
      try {
        // Send the target vocabulary word and its prepared visual context to the backend.
        const response = await fetch("/api/word-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            // All language versions of one vocabulary card use the original English
            // image query, so the backend finds the already downloaded local file.
            word: sentence?.imageWord || word,
            context: sentence?.pixabayQuery || String(sentence?.englishTemplate || "").replace("{word}", word),
          }),
          signal: controller.signal,
        });
        const responseType = response.headers.get("content-type") || "";
        const responseBody = await response.text();
        let responseData = {};
        if (responseType.includes("application/json")) {
          try {
            responseData = JSON.parse(responseBody);
          } catch {
            throw new Error("Сервер изображений вернул повреждённый JSON.");
          }
        } else {
          const preview = responseBody.slice(0, 120).replace(/\s+/g, " ");
          throw new Error(
            `Вместо JSON получен HTML/текст (HTTP ${response.status}). Проверь, что запущен актуальный backend на 127.0.0.1:8001 и открыт Vite на 5173. Ответ: ${preview}`
          );
        }
        if (!response.ok) {
          throw new Error(responseData.detail || `Image API HTTP ${response.status}`);
        }
        const savedImage = responseData;
        setImage(savedImage);
        setStatus("ready");
      } catch (error) {
        if (error.name !== "AbortError") {
          console.warn("Не удалось сохранить иллюстрацию слова:", error);
          setImage(null);
          setStatus("error");
          onReady?.();
        }
      }
    }

    loadWordImage();
    return () => controller.abort();
  }, [word, sentence?.imageWord, sentence?.pixabayQuery, sentence?.englishTemplate, onReady]);

  if (status === "loading") {
    return <div className="word-image-placeholder" aria-live="polite">{t ? t("card.imageLoading") : "Подбираю изображение…"}</div>;
  }
  if (status !== "ready" || !image) {
    return <div className="word-image-placeholder is-empty">{t ? t("card.imageMissing") : "Иллюстрация пока не найдена"}</div>;
  }

  return (
    <figure className={`word-image-card${imageLoaded ? " is-loaded" : ""}`}>
      <img src={image.src} alt={t ? t("card.imageAlt").replace("{word}", word) : word} loading="eager" decoding="async"
        onLoad={() => { setImageLoaded(true); onReady?.(); }}
        onError={() => { setImage(null); setStatus("error"); onReady?.(); }} />
    </figure>
  );
};

// Визуальная замена фотографии на экранах результата.
function StudyFeedbackVisual({ correct, markedKnown }) {
  const { t } = useLanguage();
  const visual = markedKnown
    ? { icon: "🧑‍🎓", title: t("card.alreadyKnown"), tone: "known" }
    : correct
      ? { icon: "🏆", title: t("card.greatWork"), tone: "correct" }
      : { icon: "📖", title: t("card.review"), tone: "review" };

  return (
    <div className={`study-feedback-visual is-${visual.tone}`} role="img" aria-label={visual.title}>
      <span className="study-feedback-visual-icon" aria-hidden="true">{visual.icon}</span>
      <span className="study-feedback-visual-title">{visual.title}</span>
    </div>
  );
}
// Страница обучения с интервальным повторением.
function StudyPage({
  sentence,
  audioEnabled,
  selectedLevel,
  setSelectedLevel,
  levels,
  levelWordCount,
  onComplete,
  onAdvance,
  masteredCount,
  totalWords,
  completedCount,
  reviewWords,
  stats,
  levelProgress,
  showStats,
  setShowStats,
  statsLevel,
  setStatsLevel,
  isReview,
  reviewStage,
  onKnow,
  cardSession,
}) {
  const { t, interfaceLanguage, studyLanguage } = useLanguage();
  const [answer, setAnswer] = useState(() => createInitialAnswer(sentence, studyLanguage));
  const [checked, setChecked] = useState(false);
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false);
  const [lastWrongAnswer, setLastWrongAnswer] = useState("");
  const [audioFinished, setAudioFinished] = useState(false);
  const [markedKnown, setMarkedKnown] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("idle");
  const [voiceError, setVoiceError] = useState("");
  const [voiceRecognizedText, setVoiceRecognizedText] = useState("");
  const [voiceSuccessConfetti, setVoiceSuccessConfetti] = useState(false);
  const [continuousVoiceMode, setContinuousVoiceMode] = useState(false);
  const [voicePreparing, setVoicePreparing] = useState(false);
  const [voiceCountdown, setVoiceCountdown] = useState(0);
  const [voiceWrongAttempt, setVoiceWrongAttempt] = useState(false);
  const [voiceImageReady, setVoiceImageReady] = useState(false);
  const markVoiceImageReady = useCallback(() => setVoiceImageReady(true), []);
  const continuousVoiceModeRef = useRef(false);
  const voiceHasStartedRef = useRef(false);
  const voiceRetryTimerRef = useRef(null);
  const voicePrepareTimerRef = useRef(null);
  const studyCardRef = useRef(null);
  const studyCardShellRef = useRef(null);
  const voiceCaptureRef = useRef(null);
  const voiceAttemptIdRef = useRef(0);
  const answerRecordedRef = useRef(false);
  const [wasReviewAtStart, setWasReviewAtStart] = useState(isReview);
  const voiceActiveRef = useRef(false);
  const micStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserFrameRef = useRef(null);
  const sentenceFormWord = getSentenceTargetWord(sentence, studyLanguage);
  const targetWord = studyLanguage === "is" ? String(sentence?.word || "").trim() : sentenceFormWord;
  const targetLetters = [...targetWord];
  const completeCardTranslations = studyLanguage === "en" ? getEnglishCardTranslations(sentence) : {};
  const cardTranslation = completeCardTranslations[interfaceLanguage] || sentence?.translations?.[interfaceLanguage] || {};
  // Russian is the default interface locale; always use the canonical
  // Russian fields rather than a possibly stale saved locale override.
  const interfaceSentence = interfaceLanguage === "ru"
    ? sentence?.russian
    : cardTranslation.sentence || "";
  const interfaceWord = interfaceLanguage === "ru"
    ? sentence?.russianWord
    : cardTranslation.word || "";
  const hasCardTranslation = Boolean(String(interfaceSentence || "").trim());
  const studyLanguageName = STUDY_LANGUAGE_LABELS[interfaceLanguage]?.[studyLanguage] || STUDY_LANGUAGES.find((item) => item.code === studyLanguage)?.nativeName || "English";

  function stopMicrophoneMeter() {
    if (analyserFrameRef.current) cancelAnimationFrame(analyserFrameRef.current);
    analyserFrameRef.current = null;
    micStreamRef.current?.getTracks().forEach((track) => track.stop());
    micStreamRef.current = null;
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
    }
    audioContextRef.current = null;
  }

  useEffect(() => () => {
    voiceAttemptIdRef.current += 1;
    if (voiceRetryTimerRef.current) window.clearTimeout(voiceRetryTimerRef.current);
    voiceCaptureRef.current?.stop();
    setVoiceListening(false);
  }, [sentence?.id]);

  // Keep StudyPage mounted between levels. Reset card-local state before the
  // browser paints the newly selected sentence to avoid a one-frame flash.
  useLayoutEffect(() => {
    voiceAttemptIdRef.current += 1;
    answerRecordedRef.current = false;
    setWasReviewAtStart(isReview);
    voiceCaptureRef.current?.stop();
    voiceCaptureRef.current = null;
    stopMicrophoneMeter();
    setAnswer(createInitialAnswer(sentence, studyLanguage));
    setChecked(false);
    setShowCorrectAnswer(false);
    setLastWrongAnswer("");
    setAudioFinished(false);
    setMarkedKnown(false);
    setVoiceListening(false);
    setVoiceStatus("idle");
    setVoiceError("");
    setVoiceRecognizedText("");
    setVoiceSuccessConfetti(false);
    setVoicePreparing(false);
    setVoiceCountdown(0);
    setVoiceWrongAttempt(false);
    setVoiceImageReady(false);
  }, [selectedLevel, sentence?.id, cardSession]);

  // Keep the lower edge of the active card (including its action buttons or result)
  // in view whenever a new card appears or the answer state changes.
  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      studyCardShellRef.current?.scrollIntoView({
        block: "end",
        inline: "nearest",
        behavior: "smooth",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [sentence?.id, selectedLevel, cardSession, checked]);

  function beginVoiceCountdown(timerRef, onComplete) {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setVoicePreparing(true);
    setVoiceCountdown(3);
    let remaining = 3;
    const tick = () => {
      timerRef.current = window.setTimeout(() => {
        remaining -= 1;
        if (remaining > 0) {
          setVoiceCountdown(remaining);
          tick();
          return;
        }
        timerRef.current = null;
        setVoiceCountdown(0);
        setVoicePreparing(false);
        onComplete();
      }, 1000);
    };
    tick();
  }

  function scheduleContinuousVoiceRetry() {
    if (!continuousVoiceModeRef.current) return;
    setVoiceListening(false);
    setVoiceStatus("idle");
    setVoiceError(t("card.voiceNotRecognized"));
    setVoicePreparing(false);
    setVoiceCountdown(0);
    if (voiceRetryTimerRef.current) window.clearTimeout(voiceRetryTimerRef.current);
    voiceRetryTimerRef.current = window.setTimeout(() => {
      voiceRetryTimerRef.current = null;
      if (!continuousVoiceModeRef.current) return;
      setVoicePreparing(true);
      beginVoiceCountdown(voiceRetryTimerRef, () => {
        if (continuousVoiceModeRef.current) startVoiceInput();
      });
    }, 1000);
  }

  function startContinuousVoiceMode() {
    voiceHasStartedRef.current = false;
    continuousVoiceModeRef.current = true;
    setContinuousVoiceMode(true);
    setVoiceError("");
    setVoicePreparing(true);
  }

  function stopContinuousVoiceMode() {
    continuousVoiceModeRef.current = false;
    setContinuousVoiceMode(false);
    if (voiceRetryTimerRef.current) window.clearTimeout(voiceRetryTimerRef.current);
    if (voicePrepareTimerRef.current) window.clearTimeout(voicePrepareTimerRef.current);
    voiceRetryTimerRef.current = null;
    voicePrepareTimerRef.current = null;
    voiceAttemptIdRef.current += 1;
    setVoicePreparing(false);
    setVoiceCountdown(0);
    voiceCaptureRef.current?.stop();
    voiceCaptureRef.current = null;
    setVoiceListening(false);
    setVoiceStatus("idle");
    setVoiceSuccessConfetti(false);
    stopMicrophoneMeter();
  }

  function startVoiceInput() {
    if (voiceRetryTimerRef.current) window.clearTimeout(voiceRetryTimerRef.current);
    voiceRetryTimerRef.current = null;
    const attemptId = ++voiceAttemptIdRef.current;
    voiceCaptureRef.current?.stop();
    setVoiceError("");
    setVoiceRecognizedText("");
    setVoiceListening(true);
    const capture = startAutoVoiceCapture({
      expectedWord: sentence.word,
      // TEST MODE: use the smaller model on vocabulary cards; VideoPage stays on Medium.
      whisperModel: "small",
      // Whisper must use the selected study language (en/is/de/fr).
      language: studyLanguage,
      // Short, responsive capture for a single vocabulary word.
      silenceMs: 2000,
      maxRecordingMs: 8000,
      speechConfirmMs: 0,
      calibrationMs: 0,
      noSpeechTimeoutMs: 2000,
      onStatus: (status) => {
        if (attemptId !== voiceAttemptIdRef.current) return;
        setVoiceStatus(status);
        if (status === "transcribing") setVoiceSuccessConfetti(false);
        const active = status === "listening";
        setVoiceListening(active);
      },
      onText: (recognizedText, recognitionData) => {
        if (attemptId !== voiceAttemptIdRef.current || !sentence) return;
        const transcript = String(recognizedText || "").trim();
        if (recognitionData?.is_correct === true) {
          setVoiceError("");
          handleAnswerChange(targetLetters.map((letter) => letter));
          window.setTimeout(() => {
            setVoiceSuccessConfetti(false);
          }, 1300);
          return;
        }
        // Reveal a wrong voice answer, then keep the normal input open for retry.
        setLastWrongAnswer(transcript);
        setAnswer(createInitialAnswer(sentence, studyLanguage));
        setShowCorrectAnswer(true);
        setVoiceRecognizedText(transcript);
        setVoiceError("");
        setVoiceListening(false);
        setVoiceStatus("idle");
        setVoiceWrongAttempt(false);
        setChecked(false);
        recordAnswerOnce(sentence.word, false);
        if (audioEnabled) speakEnglish(sentence.word, undefined, studyLanguage);
      },
      onError: (message) => {
        if (attemptId !== voiceAttemptIdRef.current) return;
        setVoiceRecognizedText("");
        scheduleContinuousVoiceRetry();
      },
      onNoSpeech: () => {
        if (attemptId !== voiceAttemptIdRef.current) return;
        setVoiceRecognizedText("");
        scheduleContinuousVoiceRetry();
      },
    });
    voiceCaptureRef.current = capture;
    capture.start();
  }

  const correct = Boolean(sentence) && targetLetters.length > 0 &&
    targetLetters.every((letter, position) =>
      (answer[position] || "").toLowerCase() === letter.toLowerCase()
    );

  useEffect(() => {
    if (!continuousVoiceMode || !voiceImageReady || !sentence || checked) return undefined;
    beginVoiceCountdown(voicePrepareTimerRef, () => {
      voiceHasStartedRef.current = true;
      startVoiceInput();
    });
    return () => {
      if (voicePrepareTimerRef.current) window.clearTimeout(voicePrepareTimerRef.current);
      voicePrepareTimerRef.current = null;
    };
  }, [continuousVoiceMode, voiceImageReady, sentence?.id, checked]);

  useEffect(() => {
    if (!checked || voiceWrongAttempt || (correct && !audioFinished)) return undefined;
    const timer = setTimeout(onAdvance, correct ? 1500 : 4000);
    return () => clearTimeout(timer);
  }, [checked, correct, audioFinished, onAdvance, voiceWrongAttempt]);

  const englishText = getStudyLanguageSentenceText(sentence, studyLanguage);

  const displayTemplate = sentence
    ? (() => {
        const source = String(sentence.englishTemplate || "").replace(/[.!?]+\\s*$/, "");
        if (source.includes("{word}")) return source;
        const target = sentenceFormWord;
        if (!target) return source;
        const characters = [...source];
        const targetIndex = source.toLocaleLowerCase().indexOf(target.toLocaleLowerCase());
        if (targetIndex < 0) return source;
        let wordStart = targetIndex;
        let wordEnd = targetIndex + [...target].length;
        const isLetter = (character) => Boolean(character) && /\p{L}/u.test(character);
        while (wordStart > 0 && isLetter(characters[wordStart - 1])) wordStart--;
        while (wordEnd < characters.length && isLetter(characters[wordEnd])) wordEnd++;
        return characters.slice(0, wordStart).join("") + "{word}" + characters.slice(wordEnd).join("");
      })()
    : "";
  const parts = sentence ? displayTemplate.split("{word}") : [];
  const selectedLevelReviewCount = reviewWords.filter(
    (item) => item.level === selectedLevel
  ).length;
  const selectedLevelProgressPercent = totalWords
    ? Math.round((masteredCount / totalWords) * 100)
    : 0;
  const levelSelector = (
    <div className="review-progress-meta">
      <div className="level-selector">
        <div className="level-label-group">
          <label htmlFor="study-level">{t("card.level")}</label>
          <span className="level-word-count">{levelWordCount} {t("card.words")}</span>
        </div>
        <select id="study-level" value={selectedLevel}
          onChange={(event) => setSelectedLevel(event.target.value)}>
          {levels.map((level) => <option key={level} value={level}>{level}</option>)}
        </select>
        <div className="learning-progress-card learning-progress-card-compact" aria-label={t("review.levelProgress").replace("{percent}", String(selectedLevelProgressPercent))}>
          <div className="learning-progress-heading">
            <span>{t("card.progress")}</span>
            <strong>{selectedLevelProgressPercent}%</strong>
          </div>
          <div className="learning-progress-track">
            <div className="learning-progress-fill" style={{ width: `${selectedLevelProgressPercent}%` }} />
          </div>
        </div>
        <button type="button" className={`level-review-shortcut${isReview ? " is-review-active" : ""}`}
          onClick={() => { setStatsLevel(selectedLevel); setShowStats(true); }}
          aria-label={t("stats.open").replace("{count}", String(selectedLevelReviewCount)).replace("{level}", selectedLevel)}
          title={`${t("stats.reviewTitle")} — ${selectedLevel}`}>
          <strong>{selectedLevelReviewCount}</strong>
          <span>{t("card.reviewCount")}</span>
        </button>
      </div>
    </div>
  );

  const statsLevelWords = reviewWords.filter((item) => item.level === statsLevel);

  const accuracy = stats.totalAnswers
    ? Math.round((stats.correctAnswers / stats.totalAnswers) * 100)
    : 0;

  const statsPanel = showStats ? (
    <div className="panel review-words-panel stats-panel">
      <h3>{t("stats.title")}</h3>
      <div className="stats-grid">
        <div className="stat-card">
          <span>{t("stats.today")}</span>
          <strong>{stats.daily?.date === getLocalDateKey() ? stats.daily.count : 0}</strong>
        </div>
        <div className="stat-card">
          <span>{t("stats.streak")}</span>
          <strong>{stats.streak}</strong>
        </div>
        <div className="stat-card">
          <span>{t("stats.accuracy")}</span>
          <strong>{accuracy}%</strong>
          <small>{stats.correctAnswers} {t("stats.of")} {stats.totalAnswers}</small>
        </div>
        <div className="stat-card">
          <span>{t("stats.reviewWords")}</span>
          <strong>{reviewWords.length}</strong>
        </div>
      </div>

      <h4>{t("stats.levelProgress")}</h4>
      <div className="level-progress-list">
        {levelProgress.map((item) => (
          <div className="level-progress-item" key={item.level}>
            <div className="level-progress-heading">
              <strong>{item.level}</strong>
              <span>{item.mastered} / {item.total} ({item.percent}%)</span>
            </div>
            <div className="level-progress-track">
              <div className="level-progress-fill" style={{ width: `${item.percent}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="stats-review-title-row">
        <h4>{t("stats.wordsOnReview").replace("{level}", statsLevel)}</h4>
        <span className="stats-review-total">{t("stats.reviewTotal").replace("{count}", String(statsLevelWords.length))}</span>
      </div>
      <div className="stats-level-tabs" role="tablist" aria-label={t("stats.levelAria")}>
        {levels.map((level) => {
          const count = reviewWords.filter((item) => item.level === level).length;
          return (
            <button
              key={level}
              type="button"
              role="tab"
              aria-selected={statsLevel === level}
              className={statsLevel === level ? "stats-level-tab active" : "stats-level-tab"}
              onClick={() => setStatsLevel(level)}
            >
              {level} <span>{count}</span>
            </button>
          );
        })}
      </div>
      {statsLevelWords.length === 0 ? (
        <p>{t("stats.none").replace("{level}", statsLevel)}</p>
      ) : (
        <section className="stats-review-level" key={statsLevel}>
          <ol className="stats-review-list">
            {statsLevelWords.map((item, index) => (
              <li key={item.key} className="review-word-item">
                <div className="review-word-heading">
                  <span className="review-word-number">{index + 1}</span>
                  <strong className="review-word-name">{item.word}</strong>
                  <span className="review-word-level">{item.level}</span>
                </div>
                <ReviewLadder stage={item.stage} compact />
                <span className="review-word-due">
                  {t("stats.due")} <strong>{Math.max(1, item.remaining)}</strong>{" "}
                  {Math.max(1, item.remaining) === 1
                    ? t("stats.card")
                    : Math.max(1, item.remaining) >= 2 && Math.max(1, item.remaining) <= 4
                      ? t("stats.cards")
                      : t("stats.cardsMany")}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  ) : null;

  // В режиме статистики не показываем карточку обучения.
  if (showStats) {
    return (
      <section className="stats-only-view">
        {statsPanel}
      </section>
    );
  }

  function recordAnswerOnce(word, isCorrect) {
    if (answerRecordedRef.current) return;
    answerRecordedRef.current = true;
    onComplete(word, isCorrect);
  }

  function handleAnswerChange(nextAnswer) {
    if (checked) return;
    setAnswer(nextAnswer);
    const complete = targetLetters.every((_, position) => Boolean(nextAnswer[position]));
    if (complete) {
      const isRight = targetLetters.every((letter, position) =>
        (nextAnswer[position] || "").toLowerCase() === letter.toLowerCase()
      );
      recordAnswerOnce(sentence.word, isRight);
      if (isRight) {
        setChecked(true);
        setShowCorrectAnswer(false);
        // Экран результата показывается сразу; озвучка завершится отдельно.
        if (audioEnabled) {
          const started = speakEnglish(sentence.word, () => setAudioFinished(true), studyLanguage);
          if (!started) setAudioFinished(true);
        } else {
          setAudioFinished(true);
        }
      } else {
        // Reveal the answer, clear the gap, and require the learner to type it.
        setLastWrongAnswer(nextAnswer.join(""));
        setAnswer(createInitialAnswer(sentence, studyLanguage));
        setShowCorrectAnswer(true);
        if (audioEnabled) speakEnglish(sentence.word, undefined, studyLanguage);
      }
    }
  }

  function dontKnow() {
    if (!sentence || checked) return;
    voiceAttemptIdRef.current += 1;
    voiceCaptureRef.current?.stop();
    voiceCaptureRef.current = null;
    setVoiceListening(false);
    setVoiceStatus("idle");
    setAnswer(createInitialAnswer(sentence, studyLanguage));
    setLastWrongAnswer("");
    setShowCorrectAnswer(true);
    recordAnswerOnce(sentence.word, false);
    if (audioEnabled) speakEnglish(sentence.word, undefined, studyLanguage);
  }

  function knowWord() {
    if (!sentence || checked) return;
    setMarkedKnown(true);
    setChecked(true);
    onKnow();
  }

  function retryVoiceAnswer() {
    if (!voiceWrongAttempt) return;
    setAnswer(targetLetters.map(() => ""));
    setVoiceWrongAttempt(false);
    setVoiceError("");
    setVoiceRecognizedText("");
    setChecked(false);
  }

  if (!sentence) {
    return (
      <section className="panel">
        {levelSelector}
        {statsPanel}
        <h2>{t("card.noSentences")}</h2>
      </section>
    );
  }

  const resultState = markedKnown ? "is-known" : correct ? "is-correct" : "is-incorrect";

  return (
    <section ref={studyCardRef} className="panel study-panel">
      <div className="level-switch-content">
        {levelSelector}
        {statsPanel}
      <div ref={studyCardShellRef} className={`study-card-shell${checked ? " is-answered" : ""}${checked && (correct || markedKnown) ? " is-success" : ""}`}>
        {(isReview || checked) && (
          <div className="study-card-review-progress"
            role="progressbar"
            aria-label={t("review.wordProgress").replace("{stage}", String(Math.min(6, Math.max(1, reviewStage))))}
            aria-valuemin={1} aria-valuemax={6}
            aria-valuenow={Math.min(6, Math.max(1, reviewStage))}>
{checked && !correct && !markedKnown && wasReviewAtStart ? (
              <div className="study-card-review-reset" role="status">{t("card.progressReset")}</div>
            ) : (
              <>
                <div className="study-card-review-progress-heading">
                  <span>{t("card.reviewProgress")}</span>
                  <strong>{Math.min(6, Math.max(1, reviewStage))}/6</strong>
                </div>
                <div className="study-card-review-progress-track">
                  {Array.from({ length: 6 }, (_, index) => (
                    <span key={index} className={index < Math.min(6, Math.max(1, reviewStage)) ? "is-filled" : ""} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
        <div className="study-card-image-slot">
          <WordImage key={sentence.id} sentence={sentence} onReady={markVoiceImageReady} t={t} />
        </div>
        <div className={`study-card-english${checked ? " is-result" : ""}`}>
          {hasCardTranslation ? (
            <p className="russian-sentence">{renderRussianSentence(interfaceSentence, interfaceWord)}</p>
          ) : (
            <p className="study-instruction translation-unavailable">{t("card.translationMissing")}</p>
          )}
          {checked ? (
            <p className="study-result-english">
              {parts[0]}<strong>{sentenceFormWord}</strong>{parts.slice(1).join("{word}")}
            </p>
          ) : (
            <div className="english-section">
              <div className="answer-area">
                <div className="english-sentence">
                  <span>{parts[0]}</span>
                  <WordGap key={`${sentence.id}-${targetWord}`} sentence={{ ...sentence, word: targetWord }} value={answer}
                    onChange={handleAnswerChange} disabled={false} autoFocus
                    showMistakes={false} />
                  <span>{parts.slice(1).join("{word}")}</span>
                </div>
                <p className="study-instruction">{t("card.writeWord")} <strong className="target-translation">{interfaceWord || "—"}</strong> {t("card.inStudyLanguage").replace("{language}", studyLanguageName)}:</p>
                {showCorrectAnswer && (
                  <div className="word-answer-comparison" role="status" aria-live="polite">
                    <div className="word-answer-comparison-row is-wrong">
                      <span>{t("card.yourAnswer")}</span>
                      <strong>{lastWrongAnswer || voiceRecognizedText || "—"}</strong>
                    </div>
                    <div className="word-answer-comparison-row is-correct">
                      <span>{t("card.correct")}</span>
                      <strong>{sentence.word}</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        {checked ? (
          <>
            <div className={`answer-result-card ${resultState}`} role="status" aria-live="polite">
              {markedKnown ? (
                <strong className="known-result-message">{t("card.known")}</strong>
              ) : correct ? (
                <CorrectFeedback message={t("card.correctFeedback")} />
              ) : (
                <div className="incorrect-result-content">
                  <div className="incorrect-word-pair is-compact">
                    <div className="answer-value-item">
                      <span className="answer-value-label is-correct-label"><strong>{sentence.word}</strong></span>
                      <small className="answer-value-caption">{t("card.correct")}</small>
                    </div>
                    <div className="answer-value-item">
                      <span className="answer-value-label is-wrong-label"><strong>{answer.join("").trim() || "—"}</strong></span>
                      <small className="answer-value-caption">{t("card.yourAnswer")}</small>
                    </div>
                  </div>
                </div>
              )}
            </div>
            {voiceWrongAttempt && (
              <div className="voice-retry-actions">
                <button className="button button-primary voice-retry-button" type="button" onClick={retryVoiceAnswer}>
                  {t("card.tryAgain")}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="study-card-footer">
            {continuousVoiceMode && (
              <p className="word-voice-status" role="status" aria-live="polite">
                <span className={`voice-speaking-indicator${voiceListening ? " is-visible" : ""}`} aria-hidden="true">
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="3"/><path d="M5 20c.7-3.4 3.1-5 7-5s6.3 1.6 7 5"/><path d="M3 10v4m18-4v4"/></svg>
                </span>
                <span className={`voice-status-label${voiceListening ? " is-speaking" : voicePreparing && voiceCountdown > 0 ? " is-countdown" : ""}`}>
                  {voiceListening ? t("card.voiceSpeak") :
                    voiceStatus === "transcribing" ? t("card.voiceTranscribing") :
                    voicePreparing ? (voiceError
                      ? `${voiceError}. ${voiceCountdown > 0 ? t("card.voiceRetryCountdown").replace("{count}", String(voiceCountdown)) : t("card.voicePreparing")}`
                      : (voiceCountdown > 0 ? t("card.voiceRetryCountdown").replace("{count}", String(voiceCountdown)) : t("card.voicePreparing"))) :
                    voiceError || t("card.voiceEnabled")}
                </span>
              </p>
            )}
            <div className="form-actions word-answer-actions">
              {["en", "is", "de", "fr"].includes(studyLanguage) && <button className={`button button-secondary word-microphone-button${voiceListening ? " is-listening" : ""}${voicePreparing ? " is-preparing" : ""}${voiceStatus === "transcribing" ? " is-transcribing" : ""}` }
                type="button" onClick={continuousVoiceMode ? stopContinuousVoiceMode : startContinuousVoiceMode}
                aria-label={continuousVoiceMode ? t("card.voiceExit") : t("card.voiceStart")}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z"/><path d="M19 11a7 7 0 0 1-14 0M12 18v4m-4 0h8"/></svg>
                <span className="voice-button-label">
                  {continuousVoiceMode ? t("card.voiceExit") : t("card.voiceStart")}
                </span>
              </button>}
              {!showCorrectAnswer && <>
                <button className="button button-secondary button-dont-know" type="button"
                  onClick={dontKnow}>{t("card.dontKnow")}</button>
                <button className="button button-primary" type="button"
                  onClick={knowWord}>{t("card.iKnow")}</button>
              </>}
            </div>
          </div>
        )}
      </div>
      </div>
    </section>
  );
}



// Начальные значения формы админки.

const EMPTY_FORM = {
  russian: "",
  russianWord: "",
  englishTemplate: "",
  word: "",
  pixabayQuery: "",
  level: "A1",
};



// Локальная админка.

function AdminPage({ sentences, onSave, onDelete, videos, onSaveVideo, onDeleteVideo }) {
  const { t, studyLanguage, interfaceLanguage } = useLanguage();
  const studyLanguageName = STUDY_LANGUAGE_LABELS[interfaceLanguage]?.[studyLanguage] || STUDY_LANGUAGES.find((item) => item.code === studyLanguage)?.nativeName || "English";
  const safeSentences = Array.isArray(sentences)
    ? sentences.filter((sentence) => sentence && typeof sentence === "object")
    : [];


  const [form, setForm] = useState({ ...EMPTY_FORM });

  const [editingId, setEditingId] = useState(null);

  const [error, setError] = useState("");
  const [activeLevel, setActiveLevel] = useState("A1");
  const adminLevels = ["A1", "A2", "B1", "B2", "C1"];
  const [subtitleJobs, setSubtitleJobs] = useState({});
  const [subtitleErrors, setSubtitleErrors] = useState({});

  async function fetchVideoSubtitles(video) {
    const source = {
      url: video.url,
      startTime: video.startTime || "00:00",
      endTime: video.endTime || "",
    };
    setSubtitleErrors((current) => ({ ...current, [video.id]: "" }));
    setSubtitleJobs((current) => ({ ...current, [video.id]: "loading" }));
    try {
      const response = await fetch("/api/youtube-subtitles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(source),
      });
      const raw = await response.text();
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(t("admin.serverJson"));
      }
      if (!response.ok) throw new Error(data.detail || data.error || t("admin.subtitleError"));
      const transcript = String(data.text || "").trim();
      if (!transcript) throw new Error(t("admin.englishSubtitles"));
      onSaveVideo({
        id: video.id,
        _sourceUrl: source.url,
        _sourceStartTime: source.startTime,
        _sourceEndTime: source.endTime,
        subtitleCues: Array.isArray(data.cues) ? data.cues : [],
      });
      setSubtitleJobs((current) => ({ ...current, [video.id]: "done" }));
    } catch (error) {
      setSubtitleErrors((current) => ({ ...current, [video.id]: error.message || t("admin.subtitleLoadError") }));
      setSubtitleJobs((current) => ({ ...current, [video.id]: "error" }));
    }
  }



  function update(field, value) {

    setForm((current) => ({

      ...current,

      [field]: value,

    }));

  }



  function resetForm() {

    setForm({ ...EMPTY_FORM });

    setEditingId(null);

    setError("");

  }



  function editSentence(sentence) {

    setEditingId(sentence.id);



    setForm({

      russian: sentence.russian,

      russianWord: sentence.russianWord || "",
      englishTemplate: sentence.englishTemplate,

      word: sentence.word,
      pixabayQuery: sentence.pixabayQuery || "",
      level: sentence.level || "A1",

    });



    setError("");

    window.scrollTo({ top: 0, behavior: "smooth" });

  }



  function submit(event) {

    event.preventDefault();

    setError("");



    const russian = form.russian.trim();
    const russianWord = form.russianWord.trim();
    const englishTemplate = form.englishTemplate.trim();

    const word = form.word.trim();



    if (!russian || !russianWord || !englishTemplate || !word) {

      setError(t("admin.fillRequired"));

      return;

    }



    if (/\s/.test(word)) {

      setError(t("admin.oneWord"));

      return;

    }

    const duplicate = safeSentences.find((sentence) =>
      sentence.id !== editingId &&
      sentence.level === form.level &&
      normalizeWord(sentence.word) === normalizeWord(word)
    );
    if (duplicate) {
      setError(t("admin.duplicate").replace("{word}", word).replace("{level}", form.level));
      return;
    }

    const placeholderCount = (

      englishTemplate.match(/\{word\}/g) || []

    ).length;



    if (placeholderCount !== 1) {

      setError(

        t("admin.placeholderCount").replace("{word}", "{word}")

      );

      return;

    }



    onSave({

      id: editingId || createId(),

      russian,

      russianWord,
      englishTemplate,

      word,
      pixabayQuery: form.pixabayQuery.trim(),
      level: form.level,

    });



    resetForm();

  }



  return (

    <div className="admin-layout">

      <section className="panel admin-video-panel">
        <h2>{t("admin.videoLibrary")}</h2>
        <p className="muted">{t("admin.videoIntro")}</p>
        <form className="admin-form" onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          const title = String(formData.get("videoTitle") || "").trim();
          const url = String(formData.get("videoUrl") || "").trim();
          const level = String(formData.get("videoLevel") || "B1");
          if (!title || !url) return;
          try {
            const parsedUrl = new URL(url);
            const host = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");
            if (!["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"].includes(host)) {
              window.alert(t("admin.onlyYoutube"));
              return;
            }
          } catch {
            window.alert(t("admin.invalidYoutube"));
            return;
          }
          onSaveVideo({ id: createId(), title, url, level });
          event.currentTarget.reset();
        }}>
          <label>{t("admin.videoTitle")}
            <input name="videoTitle" required placeholder="" />
          </label>
          <label>{t("admin.videoUrl")}
            <input name="videoUrl" type="url" required placeholder="https://www.youtube.com/watch?v=..." />
          </label>
          <label>{t("admin.level")}
            <select name="videoLevel" defaultValue="B1">
              {["A1", "A2", "B1", "B2", "C1"].map((level) => <option key={level}>{level}</option>)}
            </select>
          </label>
          <div className="form-actions">
            <button className="button button-primary" type="submit">{t("admin.addVideo")}</button>
          </div>
        </form>
        <div className="sentence-list">
          {videos.length === 0 ? <p className="muted">{t("admin.noVideos")}</p> : videos.map((video) => (
            <article className="admin-video-item" key={video.id}>
              <div className="admin-video-preview-column">
                <div className="admin-video-preview">
                  {getYouTubeVideoId(video.url) ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${getYouTubeVideoId(video.url)}?rel=0`}
                      title={t("admin.preview").replace("{title}", video.title)}
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : <span>{t("admin.previewFailed")}</span>}
                </div>
                <strong>{video.title}</strong>
                <span className="muted">{video.level || "B1"}</span>
              </div>
              <div className="admin-video-settings">
                <div className="admin-video-range">
                  <VideoTimeFields label={t("admin.start")} value={video.startTime || "0:00"}
                    onSave={(startTime) => onSaveVideo({
                      ...video,
                      startTime,
                      ...(startTime !== (video.startTime || "0:00") ? { subtitleCues: [] } : {}),
                    })} />
                  <VideoTimeFields label={t("admin.end")} value={video.endTime || ""}
                    allowEmpty onSave={(endTime) => onSaveVideo({
                      ...video,
                      endTime,
                      ...(endTime !== (video.endTime || "") ? { subtitleCues: [] } : {}),
                    })} />
                  <small className="muted">{t("admin.endHint")}</small>
                </div>
                <div className="admin-video-actions">
                  <button type="button" className="button button-primary"
                    disabled={subtitleJobs[video.id] === "loading"}
                    onClick={() => fetchVideoSubtitles(video)}>
                    {subtitleJobs[video.id] === "loading"
                      ? t("admin.loadingSubtitles")
                      : (video.subtitleCues?.length || video.transcript) ? t("admin.updateSubtitles") : t("admin.getSubtitles")}
                  </button>
                  {Boolean(video.subtitleCues?.length || video.transcript) && <span className="muted">{t("admin.subtitlesLoaded")}</span>}
                  {Array.isArray(video.subtitleCues) && video.subtitleCues.length > 0 && (
                    <details className="admin-subtitle-debug">
                      <summary>{t("admin.showSubtitles").replace("{count}", String(video.subtitleCues.length))}</summary>
                      <div style={{ maxHeight: "320px", overflowY: "auto", marginTop: "10px" }}>
                        {video.subtitleCues.map((cue, cueIndex) => (
                          <div key={cueIndex} style={{ padding: "7px 0", borderBottom: "1px solid var(--border-color, #ddd)" }}>
                            <small className="muted">
                              {Number(cue.start).toFixed(2)}–{Number(cue.end).toFixed(2)} {t("admin.seconds")}
                            </small>
                            <div>{cue.text}</div>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                  {subtitleErrors[video.id] && <p className="form-error" role="alert">{subtitleErrors[video.id]}</p>}
                  <button type="button" className="button button-danger" onClick={() => {
                    if (window.confirm(t("admin.deleteVideoConfirm"))) onDeleteVideo(video.id);
                  }}>{t("admin.delete")}</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">

        <h2>

          {editingId

            ? t("admin.editSentence")

             : t("admin.addSentence")}

        </h2>



        <p className="muted">

          {t("admin.placeholderHelp").replace("{word}", "{word}")}

        </p>



        <form className="admin-form" onSubmit={submit}>

          <label>

            {t("admin.promptLabel")}

            <textarea

              rows={2}

              required

              value={form.russian}

              onChange={(event) =>

                update("russian", event.target.value)

              }

              placeholder=""

            />

          </label>          <label>
            {t("admin.meaningLabel")}
            <input required value={form.russianWord}
              onChange={(event) => update("russianWord", event.target.value)}
              placeholder="" />
          </label>

          <label>

            {t("admin.templateLabel").replace("{language}", studyLanguageName)}

            <input

              required

              value={form.englishTemplate}

              onChange={(event) =>

                update("englishTemplate", event.target.value)

              }

              placeholder="{word}"

            />

          </label>



          <label>

            {t("admin.missingWord")}

            <input

              required

              value={form.word}

              onChange={(event) =>

                update("word", event.target.value)

              }

              placeholder=""

            />

          </label>



          

            <label>
            {t("admin.imageQuery")}
            <input
              value={form.pixabayQuery}
              onChange={(event) => update("pixabayQuery", event.target.value)}
              placeholder=""
            />
            <small className="muted">{t("admin.imageHelp")}</small>
          </label>

          <label>

            {t("admin.levelFor").replace("{language}", studyLanguageName)}

            <select

              value={form.level}

              onChange={(event) =>

                update("level", event.target.value)

              }

            >

              {["A1", "A2", "B1", "B2", "C1"].map((level) => (

                <option key={level} value={level}>

                  {level}

                </option>

              ))}

            </select>

          </label>



          {error && (

            <p className="form-error" role="alert">

              {error}

            </p>

          )}



          <div className="form-actions">

            <button className="button button-primary" type="submit">

              {editingId

                ? t("admin.save")

                 : t("admin.add")}

            </button>



            {editingId && (

              <button

                type="button"

                className="button button-secondary"

                onClick={resetForm}

              >

                {t("admin.cancel")}

              </button>

            )}

          </div>

        </form>

      </section>



      <section className="panel">

        <h2>{t("admin.cards").replace("{count}", String(safeSentences.length))}</h2>

        <div className="admin-level-tabs" role="tablist" aria-label={t("admin.levelAria")}>
          {adminLevels.map((level) => {
            const count = safeSentences.filter(
              (sentence) => (sentence.level || "B1") === level
            ).length;
            return (
              <button
                key={level}
                type="button"
                role="tab"
                aria-selected={activeLevel === level}
                className={activeLevel === level ? "admin-level-tab active" : "admin-level-tab"}
                onClick={() => setActiveLevel(level)}
              >
                {level} <span>({count})</span>
              </button>
            );
          })}
        </div>

        {(() => {
          const levelSentences = safeSentences.filter(
            (sentence) => (sentence.level || "B1") === activeLevel
          );
          if (levelSentences.length === 0) {
            return <p className="muted">{t("admin.noneOnLevel").replace("{level}", activeLevel)}</p>;
          }
          return (
            <div className="admin-level-group">
              {levelSentences.map((sentence) => (
                <article className="sentence-item" key={sentence.id}>
                  <div>
                    <strong>{String(
                    (studyLanguage === "en"
                      ? getEnglishCardTranslations(sentence)[interfaceLanguage]?.sentence
                      : sentence.translations?.[interfaceLanguage]?.sentence) ||
                    (interfaceLanguage === "ru" ? sentence.russian || "" : t("card.translationMissing"))
                  ).replace(/\.+\s*$/, "")}</strong>
                    <p className="sentence-item-english">
                      {(sentence.englishTemplate || "").replace(/\.+\s*$/, "").replace("{word}", `[${sentence.word || ""}]`)}
                    </p>
                  </div>
                  <div className="sentence-item-actions">
                    <button className="button button-secondary" onClick={() => editSentence(sentence)}>
                      {t("admin.edit")}
                    </button>
                    <button
                      className="button button-danger"
                      onClick={() => {
                        if (window.confirm(t("admin.deleteCardConfirm"))) {
                          onDelete(sentence.id);
                          if (editingId === sentence.id) resetForm();
                        }
                      }}
                    >
                      {t("admin.delete")}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          );
        })()}
      </section>



    </div>

  );

}



// Главный компонент приложения.
function AppContent({ studyLanguage }) {
  const { t } = useLanguage();
  const [sentenceState, setSentenceState] = useState(() => loadSentenceState(studyLanguage));
  const sentences = useMemo(
    () => sentenceState.sentences.map((sentence) => toEnglishCourseCard(sentence, studyLanguage)),
    [sentenceState.sentences, studyLanguage]
  );
  const [videos, setVideos] = useState(() => loadVideos(studyLanguage));
  const [completedVideoIds, setCompletedVideoIds] = useState(() => loadCompletedVideoIds(studyLanguage));
  const [page, setPage] = useState("study");
  const [showStats, setShowStats] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("A1");
  const [statsLevel, setStatsLevel] = useState("A1");
  const [learningData, setLearningData] = useState(() => loadLearningData(studyLanguage));
  const [activeWordKey, setActiveWordKey] = useState(null);
  const [cardSession, setCardSession] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(() => {
    try {
      return localStorage.getItem(courseStorageKey("english-word-trainer-audio", studyLanguage)) !== "off";
    } catch {
      return true;
    }
  });
  const levels = LEVELS;

  function toggleAudio() {
    setAudioEnabled((enabled) => {
      const next = !enabled;
      try {
        localStorage.setItem(courseStorageKey("english-word-trainer-audio", studyLanguage), next ? "on" : "off");
      } catch (error) {
        console.error("Не удалось сохранить настройку звука:", error);
      }
      if (!next) {
        speechRequestId += 1;
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        stopPiperAudio();
      }
      return next;
    });
  }

  // Build the level index once per sentence-data change. All five levels stay
  // resident in memory, so switching levels does not filter the full dataset again.
  const sentencesByLevel = useMemo(() => {
    const grouped = Object.fromEntries(LEVELS.map((level) => [level, []]));
    sentences.forEach((item) => {
      if (item && grouped[item.level]) grouped[item.level].push(item);
    });
    return grouped;
  }, [sentences]);

  const filteredSentences = sentencesByLevel[selectedLevel] || [];
  const candidate = useMemo(
    () => selectNextSentence(filteredSentences, learningData),
    [filteredSentences, learningData]
  );
  const sentence = useMemo(() => activeWordKey
    ? filteredSentences.find((item) => normalizeWord(item.word) === activeWordKey) || candidate
    : candidate, [filteredSentences, activeWordKey, candidate]);

  const levelWords = useMemo(
    () => new Set(filteredSentences.map((item) => normalizeWord(item.word)).filter(Boolean)),
    [filteredSentences]
  );
  const totalWords = levelWords.size;
  const masteredCount = useMemo(
    () => Array.from(levelWords).filter((word) => learningData.words[word]?.status === "MASTERED").length,
    [levelWords, learningData.words]
  );
  const sentenceByWord = useMemo(() => {
    const index = new Map();
    sentences.forEach((item) => {
      if (!item || typeof item !== "object") return;
      const key = normalizeWord(item.word);
      if (!key) return;
      if (!index.has(key)) index.set(key, { word: item.word, levels: [] });
      const entry = index.get(key);
      if (!entry.levels.includes(item.level)) entry.levels.push(item.level);
    });
    return index;
  }, [sentences]);
  const levelProgress = useMemo(() => LEVELS.map((level) => {
    const words = new Set((sentencesByLevel[level] || [])
      .map((item) => normalizeWord(item.word)).filter(Boolean));
    const mastered = Array.from(words).filter((word) =>
      learningData.words[word]?.status === "MASTERED"
    ).length;
    return {
      level,
      total: words.size,
      mastered,
      percent: words.size ? Math.round((mastered / words.size) * 100) : 0,
    };
  }), [sentencesByLevel, learningData.words]);
  const reviewQueue = useMemo(() => Object.entries(learningData.words)
    .filter(([key, state]) => state.status === "REVIEW" && sentenceByWord.has(key))
    .map(([key, state]) => ({
      key,
      word: sentenceByWord.get(key)?.word || key,
      level: sentenceByWord.get(key)?.levels?.join(", ") || "—",
      stage: state.stage,
      dueAt: state.dueAt,
      order: state.order || 0,
    }))
    .sort((a, b) => (a.dueAt - b.dueAt) || (a.order - b.order)),
  [learningData.words, sentenceByWord]);
  const readyReviewCount = useMemo(
    () => reviewQueue.filter((item) => item.dueAt <= learningData.completedCount).length,
    [reviewQueue, learningData.completedCount]
  );
  const reviewWords = useMemo(() => reviewQueue.map((item, index, items) => {
    const readyBefore = items.slice(0, index).filter(
      (previous) => previous.dueAt <= learningData.completedCount
    ).length;
    const sameFutureDueBefore = items.slice(0, index).filter(
      (previous) => previous.dueAt === item.dueAt &&
        previous.dueAt > learningData.completedCount
    ).length;
    const remaining = item.dueAt <= learningData.completedCount
      ? readyBefore + 1
      : item.dueAt - learningData.completedCount + readyReviewCount + sameFutureDueBefore;
    return { ...item, remaining };
  }), [reviewQueue, learningData.completedCount, readyReviewCount]);

  useEffect(() => {
    if (page !== "study" || showStats) {
      setActiveWordKey(null);
      setCardSession((current) => current + 1);
    }
  }, [page, showStats]);

  useEffect(() => {
    try {
      localStorage.setItem(courseStorageKey(STORAGE_KEY, studyLanguage), JSON.stringify({
        version: 2,
        overrides: sentenceState.overrides,
        userCreated: sentenceState.userCreated,
        deletedBuiltInIds: sentenceState.deletedBuiltInIds,
      }));
      setStorageWarning("");
    } catch (error) {
      console.error("Не удалось сохранить предложения:", error);
      setStorageWarning(t("app.storageCardsError"));
    }
  }, [sentenceState, studyLanguage, t]);

  useEffect(() => {
    try {
      localStorage.setItem(courseStorageKey(VIDEO_LIBRARY_KEY, studyLanguage), JSON.stringify(videos));
      setStorageWarning("");
    } catch (error) {
      console.error("Не удалось сохранить библиотеку видео:", error);
      setStorageWarning(t("app.storageVideoLibraryError"));
    }
  }, [videos, studyLanguage, t]);

  useEffect(() => {
    try {
      localStorage.setItem(courseStorageKey(VIDEO_PROGRESS_KEY, studyLanguage), JSON.stringify(completedVideoIds));
      setStorageWarning("");
    } catch (error) {
      console.error("Не удалось сохранить прогресс по видео:", error);
      setStorageWarning(t("app.storageVideoProgressError"));
    }
  }, [completedVideoIds, studyLanguage, t]);

  useEffect(() => {
    try {
      writeCourseProgress(studyLanguage, learningData);
      setStorageWarning("");
    } catch (error) {
      console.error("Не удалось сохранить прогресс:", error);
      setStorageWarning(t("app.storageLearningError"));
    }
  }, [learningData, studyLanguage, t]);

  function completeWord(word, isCorrect) {
    const key = normalizeWord(word);
    setActiveWordKey(key);
    setLearningData((previous) => recordWordAnswer(previous, word, isCorrect));
  }

  function markWordKnown(word) {
    const key = normalizeWord(word);
    setActiveWordKey(key);
    setLearningData((previous) => {
      const old = previous.words[key];
      return {
        ...previous,
        words: {
          ...previous.words,
          [key]: { status: "MASTERED", stage: 6, masteredAt: previous.completedCount, markedKnown: true },
        },
      };
    });
  }

  const advanceCard = useCallback(() => {
    setActiveWordKey(null);
    setCardSession((current) => current + 1);
  }, []);

  // Keep the study layout mounted; only replace the selected level's data.
  function changeLevel(level) {
    if (level === selectedLevel) return;
    setActiveWordKey(null);
    setCardSession((current) => current + 1);
    setSelectedLevel(level);
  }

  function saveSentence(sentence) {
    const base = SENTENCES.find((item) => item.id === sentence.id);
    const savedSentence = base ? { ...base, ...sentence } : sentence;
    setSentenceState((current) => {
      const exists = current.sentences.some((item) => item.id === sentence.id);
      const sentencesNext = exists
        ? current.sentences.map((item) => item.id === sentence.id ? savedSentence : item)
        : [...current.sentences, savedSentence];
      if (!base) {
        const userExists = current.userCreated.some((item) => item.id === sentence.id);
        return {
          ...current,
          sentences: sentencesNext,
          userCreated: userExists
            ? current.userCreated.map((item) => item.id === sentence.id ? savedSentence : item)
            : [...current.userCreated, savedSentence],
        };
      }
      const changedFields = Object.fromEntries(
        Object.entries(savedSentence).filter(([key, value]) =>
          key !== "id" && JSON.stringify(value) !== JSON.stringify(base[key])
        )
      );
      const overrides = { ...current.overrides };
      if (Object.keys(changedFields).length) overrides[sentence.id] = changedFields;
      else delete overrides[sentence.id];
      return {
        ...current,
        sentences: sentencesNext,
        overrides,
        deletedBuiltInIds: current.deletedBuiltInIds.filter((deletedId) => deletedId !== sentence.id),
      };
    });
  }

  function deleteSentence(id) {
    const isBuiltIn = SENTENCES.some((item) => item.id === id);
    setSentenceState((current) => {
      const overrides = { ...current.overrides };
      delete overrides[id];
      return {
        ...current,
        sentences: current.sentences.filter((item) => item.id !== id),
        overrides,
        userCreated: current.userCreated.filter((item) => item.id !== id),
        deletedBuiltInIds: isBuiltIn && !current.deletedBuiltInIds.includes(id)
          ? [...current.deletedBuiltInIds, id]
          : current.deletedBuiltInIds,
      };
    });
  }

  function saveVideo(video) {
    setVideos((current) => {
      const { _sourceUrl, _sourceStartTime, _sourceEndTime, ...updates } = video;
      const exists = current.some((item) => item.id === video.id);
      if (!exists) return _sourceUrl ? current : [...current, updates];
      return current.map((item) => {
        if (item.id !== video.id) return item;
        if (_sourceUrl && (
          item.url !== _sourceUrl ||
          (item.startTime || "00:00") !== _sourceStartTime ||
          (item.endTime || "") !== _sourceEndTime
        )) return item;
        return { ...item, ...updates };
      });
    });
  }

  function deleteVideo(id) {
    setVideos((current) => current.filter((item) => item.id !== id));
    setCompletedVideoIds((current) => current.filter((itemId) => itemId !== id));
  }

  const completeVideo = useCallback((id) => {
    if (!id) return;
    setCompletedVideoIds((current) => current.includes(id) ? current : [...current, id]);
  }, []);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon">Aa</div>
          <div>
            <h1>English Word Trainer</h1>
            <p>{t("app.tagline")}</p>
          </div>
        </div>
        <div className="header-actions">
          <nav className="main-nav">
            <button
              type="button"
              className={page === "study" && !showStats ? "nav-button nav-main-button active" : "nav-button nav-main-button"}
              onClick={() => {
                setPage("study");
                setShowStats(false);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5c2.8-.9 5.5-.4 8 1.5v13c-2.5-1.9-5.2-2.4-8-1.5zM20 5.5c-2.8-.9-5.5-.4-8 1.5v13c2.5-1.9 5.2-2.4 8-1.5z" /></svg>
              <span>{t("nav.words")}</span>
            </button>
            <button
              type="button"
              className={page === "audition" ? "nav-button nav-main-button active" : "nav-button nav-main-button"}
              onClick={() => {
                setPage("audition");
                setShowStats(false);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v-2a8 8 0 0 1 16 0v2M4 13h3v7H6a2 2 0 0 1-2-2zM20 13h-3v7h1a2 2 0 0 0 2-2z" /></svg>
              <span>{t("nav.listening")}</span>
            </button>
            <button
              type="button"
              className={page === "grammar" ? "nav-button nav-main-button active" : "nav-button nav-main-button"}
              onClick={() => {
                setPage("grammar");
                setShowStats(false);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 10h10M4 15h16M4 20h10" /></svg>
              <span>{t("nav.grammar")}</span>
            </button>
            <button
              type="button"
              className={page === "test" ? "nav-button nav-main-button active" : "nav-button nav-main-button"}
              onClick={() => {
                setPage("test");
                setShowStats(false);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" /></svg>
              <span>{t("nav.test")}</span>
            </button>
            <button
              type="button"
              className={page === "video" ? "nav-button nav-main-button active" : "nav-button nav-main-button"}
              onClick={() => {
                setPage("video");
                setShowStats(false);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="14" height="12" rx="3" /><path d="m17 10 4-2v8l-4-2z" /></svg>
              <span>{t("nav.video")}</span>
            </button>
          </nav>
          <div className="header-utility-controls">
            <button
              type="button"
              className={page === "admin" ? "nav-button nav-utility-button active" : "nav-button nav-utility-button"}
              onClick={() => {
                setPage("admin");
                setShowStats(false);
              }}
            >{t("nav.admin")}</button>
            <button
              type="button"
              className={page === "study" && showStats ? "nav-button nav-utility-button active" : "nav-button nav-utility-button"}
              onClick={() => {
                if (page === "study" && showStats) {
                  setShowStats(false);
                } else {
                  setPage("study");
                  setShowStats(true);
                }
              }}
            >{t("nav.stats")}</button>
            <button
              className={"sound-toggle" + (audioEnabled ? "" : " sound-toggle-off")}
              type="button"
              onClick={toggleAudio}
              aria-label={audioEnabled ? t("app.soundOff") : t("app.soundOn")}
              aria-pressed={audioEnabled}
              title={audioEnabled ? t("app.soundOff") : t("app.soundOn")}
            >
              {audioEnabled ? "🔊" : "🔇"}
            </button>
            <LanguageSettings />
          </div>
        </div>
      </header>
      {storageWarning && <div className="storage-warning" role="alert">{storageWarning}</div>}
      <main className="main-content">
        <div key={`${page}-${page === "study" ? (showStats ? "stats" : "words") : "screen"}`} className="app-screen-transition">
        {page === "study" ? (
          <div className="study-level-transition">
          <StudyPage
            sentence={sentence}
            audioEnabled={audioEnabled}
            selectedLevel={selectedLevel}
            setSelectedLevel={changeLevel}
            levels={levels}
            levelWordCount={totalWords}
            onComplete={completeWord}
            onKnow={() => markWordKnown(sentence?.word)}
            isReview={Boolean(sentence && learningData.words[normalizeWord(sentence.word)]?.status === "REVIEW")}
            reviewStage={learningData.words[normalizeWord(sentence?.word)]?.stage || 1}
            cardSession={cardSession}
            onAdvance={advanceCard}
            masteredCount={masteredCount}
            totalWords={totalWords}
            completedCount={learningData.completedCount}
            reviewWords={reviewWords}
            stats={learningData.stats || { totalAnswers: 0, correctAnswers: 0, streak: 0, daily: { date: getLocalDateKey(), count: 0 } }}
            levelProgress={levelProgress}
            showStats={showStats}
            setShowStats={setShowStats}
            statsLevel={statsLevel}
            setStatsLevel={setStatsLevel}
          />
          </div>
        ) : page === "audition" ? (
          <AuditionPage
            sentences={studyLanguage === "en" ? sentences : SENTENCES.map((item) => toEnglishCourseCard(item, "en"))}
            selectedLevel={selectedLevel}
            setSelectedLevel={changeLevel}
            levels={levels}
            audioEnabled={audioEnabled}
            levelProgress={levelProgress}
            reviewWords={reviewWords}
            wordLearningData={learningData.words}
          />
        ) : page === "grammar" ? (
          <GrammarPage />
        ) : page === "test" ? (
          <GrammarTestPage includeAllSections onStartLearning={(level) => { changeLevel(level); setShowStats(false); setPage("study"); }} />
        ) : page === "video" ? (
          <VideoPage videos={videos} completedVideoIds={completedVideoIds} onCompleteVideo={completeVideo} />
        ) : (
          <AdminPage sentences={sentences} onSave={saveSentence} onDelete={deleteSentence} videos={videos} onSaveVideo={saveVideo} onDeleteVideo={deleteVideo} />
        )}
        </div>
      </main>
      <footer className="app-footer">English Word Trainer · MVP v1</footer>
    </div>
  );
}


// Remount the course workspace when the study language changes. This resets
// transient component state while each course reloads only its own persisted data.
export default function App() {
  const { studyLanguage } = useLanguage();
  return <AppContent key={studyLanguage} studyLanguage={studyLanguage} />;
}
