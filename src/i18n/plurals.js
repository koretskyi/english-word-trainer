const LOCALES = { ru: "ru-RU", uk: "uk-UA", en: "en", is: "is-IS", de: "de-DE", fr: "fr-FR" };

export function getCountCategory(language, count) {
  const locale = LOCALES[language] || "en";
  return new Intl.PluralRules(locale).select(Number(count));
}

const WORD_FORMS = {
  ru: { one: "слово", few: "слова", many: "слов", other: "слов" },
  uk: { one: "слово", few: "слова", many: "слів", other: "слів" },
  en: { one: "word", other: "words" },
  is: { one: "orð", other: "orð" },
  de: { one: "Wort", other: "Wörter" },
  fr: { one: "mot", other: "mots" },
};

export function formatWordCount(language, count) {
  const category = getCountCategory(language, count);
  const forms = WORD_FORMS[language] || WORD_FORMS.en;
  return `${count} ${forms[category] || forms.other}`;
}
