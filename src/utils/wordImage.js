export function getWordImageKey(sentence) {
  return String(
    sentence?.sourceId ||
    sentence?.id ||
    sentence?.imageWord ||
    sentence?.word ||
    ""
  ).trim();
}

/**
 * Builds legacy query candidates from every available language so the first
 * course opened can migrate an image cached by another course version.
 */
export function getLegacyWordImageQueries(sentence) {
  const queries = new Set();
  const addQuery = (word, context) => {
    const cleanWord = String(word || "").trim();
    const cleanContext = String(context || "").replace("{word}", cleanWord).replace(/\s+/g, " ").trim();
    const query = [cleanWord, cleanContext].filter(Boolean).join(" ").slice(0, 100);
    if (query) queries.add(query);
  };

  addQuery(sentence?.word, sentence?.englishTemplate);
  addQuery(sentence?.imageWord || sentence?.word, sentence?.englishTemplate);

  for (const translation of Object.values(sentence?.translations || {})) {
    if (!translation || typeof translation !== "object") continue;
    addQuery(translation.word || sentence?.word, translation.sentence);
  }

  return [...queries];
}
