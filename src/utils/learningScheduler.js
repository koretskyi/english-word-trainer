export const REVIEW_INTERVALS = Object.freeze([5, 10, 20, 40, 80, 160]);

/**
 * Normalizes a vocabulary word for matching and shared SRS identity.
 * @param {string} word Vocabulary word.
 * @returns {string} Trimmed lowercase word; empty string when no word is supplied.
 * @sideEffects None; pure string transformation.
 */
export function normalizeWord(word) {
  return String(word || "").trim().toLowerCase();
}

/**
 * Returns one SRS identity for a vocabulary word, independent of card ID and level.
 * @param {{id?: string|number, word?: string}} card Course card.
 * @returns {string} word:<normalized word>, or an empty string for a card without a word.
 * @sideEffects None; pure key generation.
 */
export function getLearningKey(card) {
  const word = normalizeWord(card?.word);
  return word ? `word:${word}` : "";
}

/**
 * Groups cards by level while keeping only the first course-wide occurrence of each word.
 * @param {Array<object>} sentences Course cards in canonical source order.
 * @param {string[]} levels Supported level names.
 * @returns {Record<string, Array<object>>} Level buckets with no repeated vocabulary words.
 * @sideEffects None; creates new arrays and does not mutate source cards.
 * @specialCases Cards with missing words or unsupported levels are skipped; first occurrence wins.
 */
export function groupUniqueCardsByLevel(sentences, levels) {
  const grouped = Object.fromEntries((levels || []).map((level) => [level, []]));
  const seenWords = new Set();
  for (const card of sentences || []) {
    if (!card || !Object.prototype.hasOwnProperty.call(grouped, card.level)) continue;
    const key = getLearningKey(card);
    if (!key || seenWords.has(key)) continue;
    seenWords.add(key);
    grouped[card.level].push(card);
  }
  return grouped;
}

/**
 * Migrates legacy and card-scoped SRS entries to one shared normalized-word record.
 * @param {object} progress Stored course progress.
 * @param {Array<object>} cards Current course cards, used to resolve old card IDs.
 * @returns {object} Progress with shared word keys, or the original object if unchanged.
 * @sideEffects None; pure in-memory transformation.
 * @specialCases Duplicate records merge with MASTERED over REVIEW; higher REVIEW stage wins,
 * then earlier dueAt. Unknown old card IDs and unmatched word records are preserved.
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
  const rank = (state) =>
    state?.status === "MASTERED" ? 3 :
    state?.status === "REVIEW" ? 2 :
    state?.status === "NEW" ? 1 : 0;

  const merge = (current, incoming) => {
    if (!current) return incoming;
    if (rank(incoming) !== rank(current)) {
      return rank(incoming) > rank(current) ? incoming : current;
    }
    if (incoming?.status === "REVIEW") {
      const stageDiff = (Number(incoming.stage) || 1) - (Number(current.stage) || 1);
      if (stageDiff) return stageDiff > 0 ? incoming : current;
      return (Number(incoming.dueAt) || 0) < (Number(current.dueAt) || 0)
        ? incoming
        : current;
    }
    return current;
  };

  for (const [storedKey, state] of Object.entries(progress.words)) {
    let word = "";
    let destinationKey = "";

    if (storedKey.startsWith("word:")) {
      word = normalizeWord(storedKey.slice(5));
    } else if (storedKey.startsWith("card:")) {
      const cardId = storedKey.slice(5);
      word = wordByCardId.get(cardId) || "";
      if (!word) destinationKey = storedKey;
    } else {
      word = normalizeWord(storedKey);
    }

    if (word) destinationKey = `word:${word}`;
    if (!destinationKey) continue;
    words[destinationKey] = merge(words[destinationKey], state);
  }

  const previousKeys = Object.keys(progress.words);
  const nextKeys = Object.keys(words);
  const unchanged = previousKeys.length === nextKeys.length &&
    previousKeys.every((key) => Object.prototype.hasOwnProperty.call(words, key) && words[key] === progress.words[key]);
  return unchanged ? progress : { ...progress, words };
}

/**
 * Records an answer against the shared word record and updates course-wide statistics.
 * @param {object} previous Existing learning data.
 * @param {object} card Course card being answered.
 * @param {boolean} isCorrect Whether the answer is correct.
 * @param {boolean} updateSchedule Whether to change the word's SRS stage.
 * @param {Date} date Date used for daily statistics.
 * @returns {object} Updated learning data with shared word progress.
 * @sideEffects None; returns a new state object.
 * @specialCases Early repeats pass updateSchedule=false and update statistics only.
 */
export function recordWordAnswer(previous, card, isCorrect, updateSchedule = true, date = new Date()) {
  const key = getLearningKey(card);
  const completedCount = (Number(previous.completedCount) || 0) + 1;
  const old = previous.words?.[key] || { status: "NEW", stage: 0 };
  const words = { ...(previous.words || {}) };

  if (key && updateSchedule && !isCorrect) {
    words[key] = {
      status: "REVIEW",
      stage: 1,
      dueAt: completedCount + REVIEW_INTERVALS[0],
      order: completedCount,
    };
  } else if (key && updateSchedule && old.status === "NEW") {
    words[key] = { status: "MASTERED", stage: 6, masteredAt: completedCount };
  } else if (key && updateSchedule && old.status === "REVIEW") {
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
 * Selects due reviews first, then NEW words, then one upcoming review per session.
 * @param {Array<object>} sentences Cards available in the selected level after global de-duplication.
 * @param {object} learningData Persisted shared SRS data.
 * @param {string[]} earlyRepeatSeen Word keys already repeated early this session.
 * @returns {object|null} Next card, or null when this level has no remaining work.
 * @sideEffects None; reads inputs and returns a selected card.
 * @specialCases Shared word keys prevent the same vocabulary item being scheduled twice.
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
    .filter(([key]) => words[key]?.status === "REVIEW" &&
      Number.isFinite(Number(words[key].dueAt)) && !earlyRepeatSeen.includes(key))
    .sort((a, b) =>
      (Number(words[a[0]].dueAt) - Number(words[b[0]].dueAt)) ||
      ((words[a[0]].order || 0) - (words[b[0]].order || 0))
    );
  return upcoming.length ? upcoming[0][1] : null;
}
