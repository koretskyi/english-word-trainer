import { SENTENCES } from "../../sentences.js";
import { isCourseCard } from "./schema.js";
import { WORD_CARD_PROMPTS } from "./wordCourses.js";

const INTERFACE_LOCALES = ["ru", "uk", "en", "is", "de", "fr"];
const ENGLISH_SOURCE_CARD_ID = /^(?:a1|a2|b1|b2|c1)_\d{3}$/;
const STARTER_CARD_ID = /^(?:a1|a2|b1|b2|c1)_00[1-5]$/;

/**
 * Resolves every locale through the existing card translation shape.
 * Russian and English stay sourced from the unchanged English dataset.
 */
export function getEnglishCardTranslations(sentence) {
  if (!sentence || typeof sentence !== "object") return {};

  const answer = String(sentence.word || "");
  const template = String(sentence.englishTemplate || "");
  const targetSentence = template.replace("{word}", answer);
  const prompts = WORD_CARD_PROMPTS[sentence.id] || {};
  const saved = sentence.translations || {};

  return Object.fromEntries(INTERFACE_LOCALES.flatMap((locale) => {
    const [promptSentence, promptWord] = prompts[locale] || [];
    const fallbackSentence = locale === "ru"
      ? sentence.russian
      : locale === "en"
        ? targetSentence
        : promptSentence;
    const fallbackWord = locale === "ru"
      ? sentence.russianWord
      : locale === "en"
        ? answer
        : promptWord;
    const translation = saved[locale] || {};
    // The admin's Russian fields are the editable source of truth. Older
    // translations.ru values must not shadow a saved russian/russianWord edit.
    const sentenceText = String(
      locale === "ru" ? (fallbackSentence || translation.sentence) : (translation.sentence || fallbackSentence)
    ).trim();
    const wordText = String(
      locale === "ru" ? (fallbackWord || translation.word) : (translation.word || fallbackWord)
    ).trim();

    return sentenceText && wordText
      ? [[locale, { sentence: sentenceText, word: wordText }]]
      : [];
  }));
}

/**
 * Adapts the existing dataset to the shared course model.
 * Only the original starter prompts are attached to shared card state so
 * Listening/Audition keeps its existing prompt coverage.
 */
export function toEnglishCourseCard(sentence, language = "en") {
  if (!sentence || typeof sentence !== "object") return sentence;

  const answer = String(sentence.word || "");
  const template = String(sentence.englishTemplate || "");
  const targetSentence = template.replace("{word}", answer);
  const isEnglishSourceCard = ENGLISH_SOURCE_CARD_ID.test(String(sentence.id || ""));
  const prompt = isEnglishSourceCard && STARTER_CARD_ID.test(sentence.id)
    ? WORD_CARD_PROMPTS[sentence.id]
    : null;
  const starterTranslations = prompt
    ? Object.fromEntries(Object.entries(prompt).map(([locale, value]) => [
        locale,
        { sentence: value[0], word: value[1] },
      ]))
    : {};
  const completeTranslations = isEnglishSourceCard
    ? getEnglishCardTranslations(sentence)
    : {};

  const card = {
    ...sentence,
    language: sentence.language || language,
    level: sentence.level,
    lemma: answer,
    forms: {
      dictionary: answer,
      answer,
      acceptedAnswers: answer ? [answer] : [],
    },
    task: {
      type: "fill-gap",
      template,
      placeholder: "{word}",
      answer,
      acceptedAnswers: answer ? [answer] : [],
    },
    examples: [{
      target: targetSentence,
      translations: isEnglishSourceCard
        ? Object.fromEntries(Object.entries(completeTranslations).map(([locale, value]) => [
            locale,
            value.sentence,
          ]))
        : sentence.russian
          ? { ru: sentence.russian }
          : {},
    }],
    translations: {
      ...starterTranslations,
      ...(sentence.translations || {}),
      ...(sentence.russian || sentence.russianWord
        ? {
            ru: {
              word: sentence.russianWord || "",
              sentence: sentence.russian || "",
            },
          }
        : {}),
    },
    media: {
      imageQuery: sentence.pixabayQuery || "",
    },
  };

  return isCourseCard(card) ? card : sentence;
}

export const ENGLISH_COURSE_CARDS = SENTENCES.map((sentence) => toEnglishCourseCard(sentence));