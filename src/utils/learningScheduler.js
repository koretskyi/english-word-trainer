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
 * Returns the stable SRS identity for one course card. Card IDs keep identical
 * words on different levels independent; the word fallback supports old/custom
 * cards that do not yet have an ID.
 * @param {{id?: string|number, word?: string}} card Course card.
 * @returns {string} Stable progress key.
 */
export function getLearningKey(card) {
  const id = card?.id == null ? "" : String(card.id).trim();
  return id ? `card:${id}` : `word:${normalizeWord(card?.word)}`;
}

/**
 * Migrates legacy word-keyed SRS entries to card-keyed entries without losing
 * progress. When a legacy word occurs on multiple levels, its existing state
 * is assigned to the first matching card in course order; other cards start NEW.
 * @param {object} progress Stored course progress.
 * @param {Array<object>} cards Current course cards in canonical order.
 * @returns {object} Progress with card-scoped keys.
 */
export function migrateLearningProgress(progress, cards = []) {
  if (!progress || typeof progress !== "object" || !progress.words) return progress;
  const cardsByWord = new Map();
  for (const card of cards || []) {
    const word = normalizeWord(card?.word);
    if (!word) continue;
    if (!cardsByWord.has(word)) cardsByWord.set(word, []);
    cardsByWord.get(word).push(card);
  }

  const words = { ...progress.words };
  let changed = false;
  for (const [legacyKey, state] of Object.entries(progress.words)) {
    if (legacyKey.startsWith("card:") || legacyKey.startsWith("word:")) continue;
    const matches = cardsByWord.get(normalizeWord(legacyKey));
    if (!matches?.length) continue;
    const destinationKey = getLearningKey(matches[0]);
    if (!words[destinationKey]) words[destinationKey] = state;
    delete words[legacyKey];
    changed = true;
  }

  return changed ? { ...progress, words } : progress;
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
 * All lookups use card IDs so same-spelled cards on different levels stay separate.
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
