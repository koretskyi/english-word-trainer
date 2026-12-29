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

test("syncs legacy Russian translations when saving an English starter card", () => {
  const englishStarter = {
    id: "a1_001",
    level: "A1",
    word: "apple",
    russian: "Я ем яблоко каждый день.",
    russianWord: "яблоко",
    englishTemplate: "I eat {word} every day.",
    translations: {
      ru: { sentence: "Старый текст", word: "старое слово" },
    },
  };
  const initial = {
    sentences: [englishStarter],
    overrides: {},
    userCreated: [],
    deletedBuiltInIds: [],
  };

  const edited = saveSentenceState(initial, {
    ...englishStarter,
    russian: "Я ем грушу каждый день.",
    russianWord: "груша",
  }, [englishStarter]);

  assert.equal(edited.sentences[0].translations.ru.sentence, "Я ем грушу каждый день.");
  assert.equal(edited.sentences[0].translations.ru.word, "груша");
  assert.equal(edited.overrides[englishStarter.id].translations.ru.sentence, "Я ем грушу каждый день.");
  assert.equal(edited.overrides[englishStarter.id].translations.ru.word, "груша");
});

test("keeps non-English course storage isolated from English storage", () => {
  assert.notEqual(
    courseStorageKey("english-word-trainer-v1", "en"),
    courseStorageKey("english-word-trainer-v1", "fr")
  );
});


test("loads localized course cards whose sentence template has no {word} placeholder", () => {
  const localizedCard = {
    id: "de_a1_001",
    sourceId: "a1_001",
    language: "de",
    level: "A1",
    word: "Apfel",
    russian: "Я ем яблоко каждый день.",
    russianWord: "яблоко",
    englishTemplate: "Ich esse jeden Tag einen Apfel.",
    translations: { de: { sentence: "Ich esse jeden Tag einen Apfel.", word: "Apfel" } },
  };
  const restored = loadSentenceState("de", [localizedCard], memoryStorage());
  assert.equal(restored.sentences.length, 1);
  assert.equal(restored.sentences[0].word, "Apfel");
});


test("requires the word placeholder for English cards but not localized cards", () => {
  const withoutPlaceholder = {
    ...frenchCard,
    id: "en-a1-1",
    englishTemplate: "I say hello.",
  };
  const english = loadSentenceState("en", [withoutPlaceholder], memoryStorage());
  const french = loadSentenceState("fr", [frenchCard], memoryStorage());

  assert.equal(english.sentences.length, 0);
  assert.equal(french.sentences.length, 1);
});
