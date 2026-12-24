export const REVIEW_INTERVALS = Object.freeze([5, 10, 20, 40, 80, 160]);

export function normalizeWord(word) {
  return String(word || "").trim().toLowerCase();
}

/**
 * Select a due review first, otherwise a new word. If all remaining reviews
 * are scheduled for the future, return null instead of reviewing early.
 */
export function selectNextSentence(sentences, learningData) {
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
  return fresh ? fresh[1] : null;
}
