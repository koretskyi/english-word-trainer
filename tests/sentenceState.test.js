import test from "node:test";
import assert from "node:assert/strict";
import {
  loadSentenceState,
  saveSentenceState,
  deleteSentenceState,
} from "../src/utils/sentenceState.js";
import { courseStorageKey } from "../src/utils/courseStorage.js";
import { toEnglishCourseCard } from "../src/data/courses/english.js";

const frenchCard = {
  id: "fr-a1-1",
  level: "A1",
  word: "bonjour",
  russian: "Привет",
  russianWord: "привет",
  englishTemplate: "Say {word}",
  translations: { fr: { sentence: "Dis bonjour", word: "bonjour" } },
};

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
  };
}

test("persists built-in edits and deletion for a non-English course", () => {
  const initial = {
    sentences: [frenchCard],
    overrides: {},
    userCreated: [],
    deletedBuiltInIds: [],
  };
  const edited = saveSentenceState(initial, {
    ...frenchCard,
    russian: "Добрый день",
    russianWord: "здравствуйте",
  }, [frenchCard]);

  assert.equal(edited.sentences[0].russian, "Добрый день");
  assert.equal(edited.overrides[frenchCard.id].russian, "Добрый день");

  const deleted = deleteSentenceState(edited, frenchCard.id, [frenchCard]);
  assert.deepEqual(deleted.deletedBuiltInIds, [frenchCard.id]);
  assert.equal(deleted.sentences.length, 0);

  const key = courseStorageKey("english-word-trainer-v1", "fr");
  const storage = memoryStorage({
    [key]: JSON.stringify({
      version: 2,
      overrides: deleted.overrides,
      userCreated: deleted.userCreated,
      deletedBuiltInIds: deleted.deletedBuiltInIds,
    }),
  });
  const restored = loadSentenceState("fr", [frenchCard], storage);
  assert.equal(restored.sentences.length, 0);
  assert.deepEqual(restored.deletedBuiltInIds, [frenchCard.id]);
});

test("keeps Russian text overrides when reloading built-in cards", () => {
  const key = courseStorageKey("english-word-trainer-v1", "fr");
  const storage = memoryStorage({
    [key]: JSON.stringify({
      version: 2,
      overrides: {
        [frenchCard.id]: { russian: "Добрый день", russianWord: "здравствуйте" },
      },
      userCreated: [],
      deletedBuiltInIds: [],
    }),
  });
  const restored = loadSentenceState("fr", [frenchCard], storage);
  assert.equal(restored.sentences[0].russian, "Добрый день");
  assert.equal(restored.sentences[0].russianWord, "здравствуйте");
});


test("saved Russian admin fields override stale Russian translation entries", () => {
  const edited = {
    ...frenchCard,
    russian: "Добрый день",
    russianWord: "здравствуйте",
    translations: {
      ...frenchCard.translations,
      ru: { sentence: "Старый перевод", word: "старое слово" },
    },
  };

  const courseCard = toEnglishCourseCard(edited, "fr");
  assert.equal(courseCard.translations.ru.sentence, "Добрый день");
  assert.equal(courseCard.translations.ru.word, "здравствуйте");
});

test("keeps non-English course storage isolated from English storage", () => {
  assert.notEqual(
    courseStorageKey("english-word-trainer-v1", "en"),
    courseStorageKey("english-word-trainer-v1", "fr")
  );
});
