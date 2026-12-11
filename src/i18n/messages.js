const messages = {
  ru: {
    "language.settings": "Языки",
    "language.interface": "Язык интерфейса",
    "language.study": "Язык обучения",
    "language.studyUnavailable": "Учебные материалы этого курса ещё подключаются.",
    "language.englishOnlyForNow": "Пока доступен только английский курс.",
  },
  uk: {
    "language.settings": "Мови",
    "language.interface": "Мова інтерфейсу",
    "language.study": "Мова навчання",
    "language.studyUnavailable": "Навчальні матеріали цього курсу ще підключаються.",
    "language.englishOnlyForNow": "Поки доступний лише англійський курс.",
  },
  en: {
    "language.settings": "Languages",
    "language.interface": "Interface language",
    "language.study": "Study language",
    "language.studyUnavailable": "This course's learning content is still being integrated.",
    "language.englishOnlyForNow": "Only the English course is available at the moment.",
  },
  is: {
    "language.settings": "Tungumál",
    "language.interface": "Tungumál viðmóts",
    "language.study": "Námstungumál",
    "language.studyUnavailable": "Námsefni þessa námskeiðs er enn í vinnslu.",
    "language.englishOnlyForNow": "Eingöngu enska námskeiðið er í boði eins og er.",
  },
  de: {
    "language.settings": "Sprachen",
    "language.interface": "Sprache der Oberfläche",
    "language.study": "Lernsprache",
    "language.studyUnavailable": "Die Lerninhalte dieses Kurses werden noch integriert.",
    "language.englishOnlyForNow": "Derzeit ist nur der Englischkurs verfügbar.",
  },
  fr: {
    "language.settings": "Langues",
    "language.interface": "Langue de l’interface",
    "language.study": "Langue d’apprentissage",
    "language.studyUnavailable": "Le contenu pédagogique de ce cours est en cours d’intégration.",
    "language.englishOnlyForNow": "Seul le cours d’anglais est disponible pour le moment.",
  },
};

export function translate(language, key) {
  return messages[language]?.[key] ?? messages.en[key] ?? key;
}
