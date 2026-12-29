import { courseStorageKey } from "./courseStorage.js";

const LEVELS = ["A1", "A2", "B1", "B2", "C1"];

function isValidSentence(sentence, language = "en") {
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
    sentence.englishTemplate.trim() &&
    (language !== "en" || sentence.englishTemplate.includes("{word}")) &&
    (sentence.revealIndices == null || Array.isArray(sentence.revealIndices))
  );
}

export function loadSentenceState(language = "en", courseSentences = [], storage = null) {
  const storageKey = courseStorageKey("english-word-trainer-v1", language);
  try {
    const storageApi = storage || globalThis.localStorage;
    const saved = storageApi.getItem(storageKey);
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
        userCreated = Array.isArray(parsed.userCreated) ? parsed.userCreated.filter((sentence) => isValidSentence(sentence, language)) : [];
      } else {
        // Migrate the previous full-card array into field-level overrides.
        const savedSentences = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.sentences) ? parsed.sentences : [];
        const validParsed = savedSentences.filter((sentence) =>
          isValidSentence(sentence, language) &&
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
            // Preserve canonical locale entries when an older localStorage
            // override contains only a partial translations object.
            translations: savedOverrides.translations
              ? { ...(sentence.translations || {}), ...savedOverrides.translations }
              : sentence.translations,
          };
          return isValidSentence(merged, language) ? merged : sentence;
        });
      const validUserCreated = userCreated.filter((sentence) =>
        isValidSentence(sentence, language) && !builtInIds.has(sentence.id)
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
    sentences: courseSentences.filter((sentence) => isValidSentence(sentence, language)),
    overrides: {},
    userCreated: [],
    deletedBuiltInIds: [],
  };
}



export function saveSentenceState(current, sentence, builtInSentences) {
  const base = builtInSentences.find((item) => item.id === sentence.id);
  let savedSentence = base ? { ...base, ...sentence } : sentence;

  // Keep the legacy Russian translation in sync with the admin fields.
  // Audition reads translations.ru before russian/russianWord.
  if (
    base &&
    /^(?:a1|a2|b1|b2|c1)_00[1-5]$/.test(String(base.id)) &&
    (typeof savedSentence.russian === "string" || typeof savedSentence.russianWord === "string")
  ) {
    savedSentence = {
      ...savedSentence,
      translations: {
        ...(savedSentence.translations || {}),
        ru: {
          ...(savedSentence.translations?.ru || {}),
          ...(typeof savedSentence.russian === "string" ? { sentence: savedSentence.russian } : {}),
          ...(typeof savedSentence.russianWord === "string" ? { word: savedSentence.russianWord } : {}),
        },
      },
    };
  }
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
    deletedBuiltInIds: current.deletedBuiltInIds.filter((id) => id !== sentence.id),
  };
}

export function deleteSentenceState(current, id, builtInSentences) {
  const isBuiltIn = builtInSentences.some((item) => item.id === id);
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
}
