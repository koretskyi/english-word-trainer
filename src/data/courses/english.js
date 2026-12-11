import { SENTENCES } from "../../sentences.js";
import { isCourseCard } from "./schema.js";
import { WORD_CARD_PROMPTS } from "./wordCourses.js";

/**
 * Adapts the existing English dataset to the shared course model.
 * Legacy fields are deliberately retained so the current Words, Audition,
 * Admin and SRS flows continue to work while they are migrated incrementally.
 * No missing translations are machine-generated or silently substituted.
 */
export function toEnglishCourseCard(sentence, language = "en") {
  if (!sentence || typeof sentence !== "object") return sentence;

  const answer = String(sentence.word || "");
  const template = String(sentence.englishTemplate || "");
  const targetSentence = template.replace("{word}", answer);

  const prompt = WORD_CARD_PROMPTS[sentence.id];
  const starterTranslations = prompt
    ? Object.fromEntries(Object.entries(prompt).map(([locale, value]) => [locale, { sentence: value[0], word: value[1] }]))
    : {};

  const card = {
    ...sentence,
    language: sentence.language || language,
    level: sentence.level,
    lemma: answer,
    forms: {
      dictionary: answer,
      answer: answer,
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
      translations: sentence.russian
        ? { ru: sentence.russian }
        : {},
    }],
    translations: {
      ...(sentence.russian || sentence.russianWord
        ? { ru: { word: sentence.russianWord || "", sentence: sentence.russian || "" } }
        : {}),
      ...starterTranslations,
      ...(sentence.translations || {}),
    },
    media: {
      imageQuery: sentence.pixabayQuery || "",
    },
  };

  return isCourseCard(card) ? card : sentence;
}

export const ENGLISH_COURSE_CARDS = SENTENCES.map(toEnglishCourseCard);
