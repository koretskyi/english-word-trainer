const THEORY = {"ru":[["Используется для привычек, регулярных действий и общеизвестных фактов.","Подсказки по времени: обычно, часто, каждый день, иногда."],["Используется для действий, завершившихся в прошлом.","Подсказки по времени: вчера, на прошлой неделе, несколько дней назад."],["Используется для прогнозов, решений и действий в будущем.","Обрати внимание: способ выражения будущего зависит от изучаемого языка."]],"uk":[["Використовується для звичок, регулярних дій і загальновідомих фактів.","Підказки часу: зазвичай, часто, щодня, іноді."],["Використовується для дій, що завершилися в минулому.","Підказки часу: учора, минулого тижня, кілька днів тому."],["Використовується для прогнозів, рішень і майбутніх дій.","Зверни увагу: спосіб вираження майбутнього залежить від мови, яку ти вивчаєш."]],"en":[["Used for habits, regular actions and general facts.","Time markers: usually, often, every day, sometimes."],["Used for actions completed in the past.","Time markers: yesterday, last week, a few days ago."],["Used for predictions, decisions and future actions.","Note: the way future meaning is expressed depends on the language you are learning."]],"is":[["Notað um venjur, reglulegar athafnir og almennar staðreyndir.","Tímaorð: yfirleitt, oft, á hverjum degi, stundum."],["Notað um athafnir sem lauk í fortíðinni.","Tímaorð: í gær, í síðustu viku, fyrir nokkrum dögum."],["Notað um spár, ákvarðanir og atburði í framtíðinni.","Athugaðu: framtíð er tjáð með mismunandi hætti eftir tungumáli."]],"de":[["Wird für Gewohnheiten, regelmäßige Handlungen und allgemeine Tatsachen verwendet.","Zeitangaben: gewöhnlich, oft, jeden Tag, manchmal."],["Wird für abgeschlossene Handlungen in der Vergangenheit verwendet.","Zeitangaben: gestern, letzte Woche, vor einigen Tagen."],["Wird für Vorhersagen, Entscheidungen und zukünftige Handlungen verwendet.","Hinweis: Wie die Zukunft ausgedrückt wird, hängt von der Lernsprache ab."]],"fr":[["S’emploie pour les habitudes, les actions régulières et les faits généraux.","Repères temporels : généralement, souvent, chaque jour, parfois."],["S’emploie pour les actions terminées dans le passé.","Repères temporels : hier, la semaine dernière, il y a quelques jours."],["S’emploie pour les prévisions, les décisions et les actions futures.","À noter : la manière d’exprimer le futur dépend de la langue étudiée."]]};
const LABELS = {"ru":{"positive":"Утверждение","negative":"Отрицание","question":"Вопрос"},"uk":{"positive":"Ствердження","negative":"Заперечення","question":"Питання"},"en":{"positive":"Positive","negative":"Negative","question":"Question"},"is":{"positive":"Jákvætt","negative":"Neitun","question":"Spurning"},"de":{"positive":"Aussage","negative":"Verneinung","question":"Frage"},"fr":{"positive":"Affirmation","negative":"Négation","question":"Question"}};

export function getGrammarTheoryText(interfaceLanguage, topicIndex) {
  const language = THEORY[interfaceLanguage] ? interfaceLanguage : "en";
  return THEORY[language][topicIndex] || THEORY[language][0];
}

export function translateGrammarFormulaLabels(formula, interfaceLanguage) {
  const language = LABELS[interfaceLanguage] ? interfaceLanguage : "en";
  const labels = LABELS[language];
  return String(formula).split("\n").map((line) => {
    const separator = line.indexOf(":");
    if (separator < 0) return line;
    const original = line.slice(0, separator).trim().toLowerCase();
    const key = /positive|affirmation|aussage|jákvætt/i.test(original) ? "positive"
      : /negative|négation|verneinung|neitun/i.test(original) ? "negative"
      : /question|spurning|frage/i.test(original) ? "question" : null;
    return key ? `${labels[key]}: ${line.slice(separator + 1).trim()}` : line;
  }).join("\n");
}
