export const REVIEW_INTERVALS = Object.freeze([5, 10, 20, 40, 80, 160]);

export function normalizeWord(word) {
  return String(word || "").trim().toLowerCase();
}

export function recordWordAnswer(previous, word, isCorrect, updateSchedule = true, date = new Date()) {
  const key = normalizeWord(word);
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
 * Select a due review first, otherwise a new word. When only future reviews
 * remain, allow one early practice repeat per word and session. The answer
 * advances the global completedCount but does not change that word's SRS stage.
 */
export function selectNextSentence(sentences, learningData, earlyRepeatSeen = []) {
  const unique = new Map();
  for (const sentence of sentences || []) {
    const key = normalizeWord(sentence?.word);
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

  // When no new or due words remain, allow an early practice repeat of the
  // soonest upcoming review. The caller must keep this repeat out of SRS updates.
  const upcoming = entries
    .filter(([key]) => words[key]?.status === "REVIEW" && Number.isFinite(Number(words[key].dueAt)) && !earlyRepeatSeen.includes(key))
    .sort((a, b) => (Number(words[a[0]].dueAt) - Number(words[b[0]].dueAt)) || ((words[a[0]].order || 0) - (words[b[0]].order || 0)));
  return upcoming.length ? upcoming[0][1] : null;
}
