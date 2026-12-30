export const REVIEW_INTERVALS = Object.freeze([5, 10, 20, 40, 80, 160]);

/**
 * Normalizes a vocabulary word for text matching and legacy progress migration.
 * @param {string} word Vocabulary word.
 * @returns {string} Trimmed lowercase word.
 */
export function normalizeWord(word) {
  return String(word || "").trim().toLowerCase();
}

/**
 * Returns a shared SRS identity based on the normalized vocabulary word.
 * Identical words on different levels intentionally share one progress record.
 * @param {{id?: string|number, word?: string}} card Course card.
 * @returns {string} Shared word progress key.
 */
export function getLearningKey(card) {
  const word = normalizeWord(card?.word);
  return word ? `word:${word}` : "";
}

/**
 * Migrates plain-word and card-scoped progress into one shared word record.
 * Duplicate cards across levels are consolidated to prevent duplicate reviews.
 * @param {object} progress Stored course progress.
 * @param {Array<object>} cards Current course cards.
 * @returns {object} Progress keyed by normalized vocabulary word.
 */
export function migrateLearningProgress(progress, cards = []) {
  if (!progress || typeof progress !== "object" || !progress.words) return progress;
  const wordByCardId = new Map();
  for (const card of cards || []) {
    const id = card?.id == null ? "" : String(card.id).trim();
    const word = normalizeWord(card?.word);
    if (id && word) wordByCardId.set(id, word);
  }
  const words = {};
  const rank = (state) => state?.status === "MASTERED" ? 3 : state?.status === "REVIEW" ? 2 : state?.status === "NEW" ? 1 : 0;
  const merge = (current, incoming) => {
    if (!current) return incoming;
    if (rank(incoming) !== rank(current)) return rank(incoming) > rank(current) ? incoming : current;
    if (incoming?.status === "REVIEW") {
      const stageDiff = (Number(incoming.stage) || 1) - (Number(current.stage) || 1);
      if (stageDiff) return stageDiff > 0 ? incoming : current;
      return (Number(incoming.dueAt) || 0) < (Number(current.dueAt) || 0) ? incoming : current;
    }
    return current;
  };
  for (const [storedKey, state] of Object.entries(progress.words)) {
    let word = "";
    if (storedKey.startsWith("word:")) word = normalizeWord(storedKey.slice(5));
    else if (storedKey.startsWith("card:")) word = wordByCardId.get(storedKey.slice(5)) || "";
    else word = normalizeWord(storedKey);
    if (!word) continue;
    const key = `word:${word}`;
    words[key] = merge(words[key], state);
  }
  const unchanged = Object.keys(words).length === Object.keys(progress.words).length &&
    Object.keys(words).every((key) => progress.words[key] === words[key]);
  return unchanged ? progress : { ...progress, words };
}

/**
 * Records one answer against a specific card while updating course-wide answer
 * statistics. Failed answers enter REVIEW at stage 1; successful reviews advance
 * one interval. Early repeats can update statistics without changing the SRS state.
 * @param {object} previous Existing learning data.
 * @param {object} card Course card being answered.
 * @param {boolean} isCorrect Whether the answer is correct.
 * @param {boolean} updateSchedule Whether to change the card's SRS stage.
 * @param {Date} date Date used for daily statistics.
 * @returns {object} Updated learning data.
 */
export function recordWordAnswer(previous, card, isCorrect, updateSchedule = true, date = new Date()) {
  const key = getLearningKey(card);
  const completedCount = (Number(previous.completedCount) || 0) + 1;
  const old = previous.words?.[key] || { status: "NEW", stage: 0 };
  const words = { ...(previous.words || {}) };

  if (updateSchedule && !isCorrect) {
    words[key] = {
      status: "REVIEW",
      stage: 1,
      dueAt: completedCount + REVIEW_INTERVALS[0],
      order: completedCount,
    };
  } else if (updateSchedule && old.status === "NEW") {
    words[key] = { status: "MASTERED", stage: 6, masteredAt: completedCount };
  } else if (updateSchedule && old.status === "REVIEW") {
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

  const today = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  const previousStats = previous.stats || {};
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

/**
 * Selects due reviews first, then NEW cards, then one upcoming review per session.
 * Identical words share one key across levels and are scheduled only once.
 * @param {Array<object>} sentences Cards available on the selected level.
 * @param {object} learningData Persisted SRS data.
 * @param {string[]} earlyRepeatSeen Card keys already repeated early this session.
 * @returns {object|null} Next card, or null when the level is complete.
 */
export function selectNextSentence(sentences, learningData, earlyRepeatSeen = []) {
  const unique = new Map();
  for (const sentence of sentences || []) {
    const key = getLearningKey(sentence);
    if (key && !unique.has(key)) unique.set(key, sentence);
  }

  const entries = Array.from(unique.entries());
  const words = learningData?.words || {};
  const completedCount = Number(learningData?.completedCount) || 0;

  const due = entries
    .filter(([key]) => {
      const state = words[key];
      return state?.status === "REVIEW" && Number(state.dueAt) <= completedCount;
    })
    .sort((a, b) => {
      const left = words[a[0]];
      const right = words[b[0]];
      return (left.dueAt - right.dueAt) || ((left.order || 0) - (right.order || 0));
    });

  if (due.length) return due[0][1];

  const fresh = entries.find(([key]) => {
    const state = words[key];
    return !state || state.status === "NEW";
  });
  if (fresh) return fresh[1];

  const upcoming = entries
    .filter(([key]) => words[key]?.status === "REVIEW" && Number.isFinite(Number(words[key].dueAt)) && !earlyRepeatSeen.includes(key))
    .sort((a, b) => (Number(words[a[0]].dueAt) - Number(words[b[0]].dueAt)) || ((words[a[0]].order || 0) - (words[b[0]].order || 0)));
  return upcoming.length ? upcoming[0][1] : null;
}
