// Starter word-only datasets for Icelandic, German and French.
// Each course follows the exact same 5 English source-card IDs per CEFR level.
export const WORD_CARD_PROMPTS = {
  a1_001: { ru:["Я ем яблоко каждый день.","яблоко"], uk:["Я їм яблуко щодня.","яблуко"], en:["I eat an apple every day.","apple"], is:["Ég borða epli á hverjum degi.","epli"], de:["Ich esse jeden Tag einen Apfel.","Apfel"], fr:["Je mange une pomme tous les jours.","pomme"] },
  a1_002: { ru:["На столе лежит банан.","банан"], uk:["На столі лежить банан.","банан"], en:["There is a banana on the table.","banana"], is:["Það er banani á borðinu.","banani"], de:["Auf dem Tisch liegt eine Banane.","Banane"], fr:["Il y a une banane sur la table.","banane"] },
  a1_003: { ru:["Мне нужен свежий хлеб.","хлеб"], uk:["Мені потрібен свіжий хліб.","хліб"], en:["I need some fresh bread.","bread"], is:["Ég þarf nýtt brauð.","brauð"], de:["Ich brauche frisches Brot.","Brot"], fr:["J’ai besoin de pain frais.","pain"] },
  a1_004: { ru:["Можно мне стакан воды?","вода"], uk:["Можна мені склянку води?","вода"], en:["Can I have a glass of water?","water"], is:["Má ég fá glas af vatni?","vatn"], de:["Kann ich ein Glas Wasser haben?","Wasser"], fr:["Puis-je avoir un verre d’eau ?","eau"] },
  a1_005: { ru:["Я пью кофе по утрам.","кофе"], uk:["Я п’ю каву вранці.","кава"], en:["I drink coffee in the morning.","coffee"], is:["Ég drekk kaffi á morgnana.","kaffi"], de:["Ich trinke morgens Kaffee.","Kaffee"], fr:["Je bois du café le matin.","café"] },
  a1_029: { ru:["Моя мама любит цветы.","мама"], uk:["Моя мама любить квіти.","мама"], en:["My mother loves flowers.","mother"], is:["Mamma mín elskar blóm.","mamma"], de:["Meine Mutter liebt Blumen.","Mutter"], fr:["Ma mère aime les fleurs.","mère"] },
  a2_001: { ru:["Мне нужно записаться к врачу.","запись на приём"], uk:["Мені потрібно записатися до лікаря.","запис на прийом"], en:["I need to make an appointment with the doctor.","appointment"], is:["Ég þarf að panta tíma hjá lækninum.","tími"], de:["Ich muss einen Termin beim Arzt vereinbaren.","Termin"], fr:["Je dois prendre une consultation médicale.","consultation"] },
  a2_002: { ru:["Я забыл свой кошелёк дома.","кошелёк"], uk:["Я забув свій гаманець удома.","гаманець"], en:["I left my wallet at home.","wallet"], is:["Ég skildi veskið mitt eftir heima.","veski"], de:["Ich habe meine Geldbörse zu Hause vergessen.","Geldbörse"], fr:["J’ai oublié mon portefeuille à la maison.","portefeuille"] },
  a2_003: { ru:["Мы встретились возле вокзала.","вокзал"], uk:["Ми зустрілися біля вокзалу.","вокзал"], en:["We met near the train station.","station"], is:["Við hittumst nálægt lestarstöðinni.","lestarstöð"], de:["Wir haben uns in der Nähe des Bahnhofs getroffen.","Bahnhof"], fr:["Nous nous sommes retrouvés près de la gare.","gare"] },
  a2_004: { ru:["Можешь говорить немного медленнее?","медленнее"], uk:["Можеш говорити трохи повільніше?","повільніше"], en:["Could you speak a little more slowly?","slowly"], is:["Gætirðu talað aðeins hægar?","hægar"], de:["Kannst du etwas langsamer sprechen?","langsamer"], fr:["Peux-tu parler un peu plus lentement ?","lentement"] },
  a2_005: { ru:["Я получил сообщение от друга.","сообщение"], uk:["Я отримав повідомлення від друга.","повідомлення"], en:["I received a message from my friend.","message"], is:["Ég fékk skilaboð frá vini mínum.","skilaboð"], de:["Ich habe eine Nachricht von meinem Freund bekommen.","Nachricht"], fr:["J’ai reçu un message de mon ami.","message"] },
  b1_001: { ru:["Мне нужно привыкнуть к новому расписанию.","расписание"], uk:["Мені потрібно звикнути до нового розкладу.","розклад"], en:["I need to get used to the new schedule.","schedule"], is:["Ég þarf að venjast nýju stundatöflunni.","stundatafla"], de:["Ich muss mich an den neuen Zeitplan gewöhnen.","Zeitplan"], fr:["Je dois m’habituer au nouvel emploi du temps.","emploi du temps"] },
  b1_002: { ru:["Она подала заявление на эту должность.","должность"], uk:["Вона подала заявку на цю посаду.","посада"], en:["She applied for the position.","position"], is:["Hún sótti um stöðuna.","staða"], de:["Sie hat sich auf die Stelle beworben.","Stelle"], fr:["Elle a postulé à ce poste.","poste"] },
  b1_003: { ru:["Нам нужно найти решение этой проблемы.","решение"], uk:["Нам потрібно знайти рішення цієї проблеми.","рішення"], en:["We need to find a solution to this problem.","solution"], is:["Við þurfum að finna lausn á þessu vandamáli.","lausn"], de:["Wir müssen eine Lösung für dieses Problem finden.","Lösung"], fr:["Nous devons trouver une solution à ce problème.","solution"] },
  b1_004: { ru:["Я не ожидал такого результата.","результат"], uk:["Я не очікував такого результату.","результат"], en:["I didn't expect this outcome.","outcome"], is:["Ég bjóst ekki við þessari niðurstöðu.","niðurstaða"], de:["Ich habe dieses Ergebnis nicht erwartet.","Ergebnis"], fr:["Je ne m’attendais pas à ce résultat.","résultat"] },
  b1_005: { ru:["Он извинился за недоразумение.","недоразумение"], uk:["Він вибачився за непорозуміння.","непорозуміння"], en:["He apologised for the misunderstanding.","misunderstanding"], is:["Hann baðst afsökunar á misskilningnum.","misskilningur"], de:["Er entschuldigte sich für das Missverständnis.","Missverständnis"], fr:["Il s’est excusé pour le malentendu.","malentendu"] },
  b2_001: { ru:["Нам нужно учитывать долгосрочные последствия.","последствия"], uk:["Нам потрібно враховувати довгострокові наслідки.","наслідки"], en:["We need to consider the long-term implications.","implications"], is:["Við þurfum að íhuga langtímaafleiðingarnar.","afleiðingar"], de:["Wir müssen die langfristigen Auswirkungen berücksichtigen.","Auswirkungen"], fr:["Nous devons prendre en compte les conséquences à long terme.","conséquences"] },
  b2_002: { ru:["Его объяснение звучало убедительно.","убедительный"], uk:["Його пояснення звучало переконливо.","переконливий"], en:["His explanation sounded convincing.","convincing"], is:["Skýring hans hljómaði sannfærandi.","sannfærandi"], de:["Seine Erklärung klang überzeugend.","überzeugend"], fr:["Son explication semblait convaincante.","convaincante"] },
  b2_003: { ru:["Она неохотно согласилась изменить планы.","неохотно"], uk:["Вона неохоче погодилася змінити плани.","неохоче"], en:["She reluctantly agreed to change the plans.","reluctantly"], is:["Hún samþykkti treglega að breyta áætluninni.","treglega"], de:["Sie stimmte widerwillig zu, den Plan zu ändern.","widerwillig"], fr:["Elle a accepté de changer les plans, réticente.","réticente"] },
  b2_004: { ru:["Мы должны найти компромисс.","компромисс"], uk:["Ми повинні знайти компроміс.","компроміс"], en:["We need to reach a compromise.","compromise"], is:["Við þurfum að ná málamiðlun.","málamiðlun"], de:["Wir müssen einen Kompromiss finden.","Kompromiss"], fr:["Nous devons trouver un compromis.","compromis"] },
  b2_005: { ru:["Эти данные подтверждают нашу гипотезу.","подтверждать"], uk:["Ці дані підтверджують нашу гіпотезу.","підтверджувати"], en:["These findings support our hypothesis.","support"], is:["Þessar niðurstöður styðja tilgátuna okkar.","styðja"], de:["Diese Ergebnisse stützen unsere Hypothese.","stützen"], fr:["Ces résultats soutiennent notre hypothèse.","soutiennent"] },
  c1_001: { ru:["Нам необходимо устранить первопричину проблемы.","лежащий в основе"], uk:["Нам необхідно усунути першопричину проблеми.","першопричина"], en:["We need to address the underlying cause of the problem.","underlying"], is:["Við þurfum að takast á við undirliggjandi orsök vandans.","undirliggjandi"], de:["Wir müssen die grundlegende Ursache des Problems angehen.","grundlegende"], fr:["Nous devons traiter la cause sous-jacente du problème.","sous-jacente"] },
  c1_002: { ru:["Его выводы основаны на ошибочных предпосылках.","предположения"], uk:["Його висновки ґрунтуються на хибних припущеннях.","припущення"], en:["His conclusions are based on flawed assumptions.","assumptions"], is:["Niðurstöður hans byggjast á röngum forsendum.","forsendur"], de:["Seine Schlussfolgerungen beruhen auf falschen Annahmen.","Annahmen"], fr:["Ses conclusions reposent sur des hypothèses erronées.","hypothèses"] },
  c1_003: { ru:["Это утверждение не выдерживает критики.","тщательная проверка"], uk:["Це твердження не витримує ретельної перевірки.","перевірка"], en:["This claim does not stand up to scrutiny.","scrutiny"], is:["Þessi fullyrðing stenst ekki rýni.","rýni"], de:["Diese Behauptung hält einer Prüfung nicht stand.","Prüfung"], fr:["Cette affirmation ne résiste pas à un examen approfondi.","examen"] },
  c1_004: { ru:["Она ясно изложила свою позицию.","ясность"], uk:["Вона чітко виклала свою позицію.","чіткість"], en:["She articulated her position with great clarity.","clarity"], is:["Hún setti sjónarmið sitt skýrt fram.","skýrleiki"], de:["Sie brachte ihre Position mit großer Klarheit zum Ausdruck.","Klarheit"], fr:["Elle a exposé sa position avec beaucoup de clarté.","clarté"] },
  c1_005: { ru:["Это решение может подорвать доверие общественности.","подорвать"], uk:["Це рішення може підірвати довіру громадськості.","підірвати"], en:["This decision could undermine public trust.","undermine"], is:["Þessi ákvörðun gæti grafið undan trausti almennings.","grafa undan"], de:["Diese Entscheidung könnte das Vertrauen der Öffentlichkeit untergraben.","untergraben"], fr:["Cette décision pourrait fragiliser la confiance du public.","fragiliser"] },
};

const ROWS = {
  is: [
    ["a1_001","A1","epli","Ég borða {word} á hverjum degi."],["a1_002","A1","banani","Það er {word} á borðinu."],["a1_003","A1","brauð","Ég þarf nýtt {word}."],["a1_004","A1","vatni","Má ég fá glas af {word}?"],["a1_005","A1","kaffi","Ég drekk {word} á morgnana."],
    ["a1_029","A1","mamma","Mamma mín elskar blóm."],
    ["a2_001","A2","tíma","Ég þarf að panta {word} hjá lækninum."],["a2_002","A2","veskið","Ég skildi {word} mitt eftir heima."],["a2_003","A2","lestarstöðinni","Við hittumst nálægt {word}."],["a2_004","A2","hægar","Gætirðu talað aðeins {word}?"],["a2_005","A2","skilaboð","Ég fékk {word} frá vini mínum."],
    ["b1_001","B1","stundatöflunni","Ég þarf að venjast nýju {word}."],["b1_002","B1","stöðuna","Hún sótti um {word}."],["b1_003","B1","lausn","Við þurfum að finna {word} á þessu vandamáli."],["b1_004","B1","niðurstöðu","Ég bjóst ekki við þessari {word}."],["b1_005","B1","misskilningnum","Hann baðst afsökunar á {word}."],
    ["b2_001","B2","langtímaafleiðingarnar","Við þurfum að íhuga {word}."],["b2_002","B2","sannfærandi","Skýring hans hljómaði {word}."],["b2_003","B2","treglega","Hún samþykkti {word} að breyta áætluninni."],["b2_004","B2","málamiðlun","Við þurfum að ná {word}."],["b2_005","B2","styðja","Þessar niðurstöður {word} tilgátuna okkar."],
    ["c1_001","C1","undirliggjandi","Við þurfum að takast á við {word} orsök vandans."],["c1_002","C1","forsendum","Niðurstöður hans byggjast á röngum {word}."],["c1_003","C1","rýni","Þessi fullyrðing stenst ekki {word}."],["c1_004","C1","skýrleika","Hún setti sjónarmið sitt fram með miklum {word}."],["c1_005","C1","grafið","Þessi ákvörðun gæti {word} undan trausti almennings."]
  ],
  de: [
    ["a1_001","A1","Apfel","Ich esse jeden Tag einen {word}."],["a1_002","A1","Banane","Auf dem Tisch liegt eine {word}."],["a1_003","A1","Brot","Ich brauche frisches {word}."],["a1_004","A1","Wasser","Kann ich ein Glas {word} haben?"],["a1_005","A1","Kaffee","Ich trinke morgens {word}."],
    ["a1_029","A1","Mutter","Meine {word} liebt Blumen."],
    ["a2_001","A2","Termin","Ich muss einen {word} beim Arzt vereinbaren."],["a2_002","A2","Geldbörse","Ich habe meine {word} zu Hause vergessen."],["a2_003","A2","Bahnhof","Wir haben uns in der Nähe des {word} getroffen."],["a2_004","A2","langsamer","Kannst du etwas {word} sprechen?"],["a2_005","A2","Nachricht","Ich habe eine {word} von meinem Freund bekommen."],
    ["b1_001","B1","Zeitplan","Ich muss mich an den neuen {word} gewöhnen."],["b1_002","B1","Stelle","Sie hat sich auf die {word} beworben."],["b1_003","B1","Lösung","Wir müssen eine {word} für dieses Problem finden."],["b1_004","B1","Ergebnis","Ich habe dieses {word} nicht erwartet."],["b1_005","B1","Missverständnis","Er entschuldigte sich für das {word}."],
    ["b2_001","B2","Auswirkungen","Wir müssen die langfristigen {word} berücksichtigen."],["b2_002","B2","überzeugend","Seine Erklärung klang {word}."],["b2_003","B2","widerwillig","Sie stimmte {word} zu, den Plan zu ändern."],["b2_004","B2","Kompromiss","Wir müssen einen {word} finden."],["b2_005","B2","stützen","Diese Ergebnisse {word} unsere Hypothese."],
    ["c1_001","C1","grundlegende","Wir müssen die {word} Ursache des Problems angehen."],["c1_002","C1","Annahmen","Seine Schlussfolgerungen beruhen auf falschen {word}."],["c1_003","C1","Prüfung","Diese Behauptung hält einer {word} nicht stand."],["c1_004","C1","Klarheit","Sie brachte ihre Position mit großer {word} zum Ausdruck."],["c1_005","C1","untergraben","Diese Entscheidung könnte das Vertrauen der Öffentlichkeit {word}."]
  ],
  fr: [
    ["a1_001","A1","pomme","Je mange une {word} tous les jours."],["a1_002","A1","banane","Il y a une {word} sur la table."],["a1_003","A1","pain","J’ai besoin de {word} frais."],["a1_004","A1","eau","Puis-je avoir un verre d’{word} ?"],["a1_005","A1","café","Je bois du {word} le matin."],
    ["a1_029","A1","mère","Ma {word} aime les fleurs."],
    ["a2_001","A2","consultation","Je dois prendre une {word} médicale."],["a2_002","A2","portefeuille","J’ai oublié mon {word} à la maison."],["a2_003","A2","gare","Nous nous sommes retrouvés près de la {word}."],["a2_004","A2","lentement","Peux-tu parler un peu plus {word} ?"],["a2_005","A2","message","J’ai reçu un {word} de mon ami."],
    ["b1_001","B1","emploi","Je dois m’habituer au nouvel {word} du temps."],["b1_002","B1","poste","Elle a postulé à ce {word}."],["b1_003","B1","solution","Nous devons trouver une {word} à ce problème."],["b1_004","B1","résultat","Je ne m’attendais pas à ce {word}."],["b1_005","B1","malentendu","Il s’est excusé pour le {word}."],
    ["b2_001","B2","conséquences","Nous devons prendre en compte les {word} à long terme."],["b2_002","B2","convaincante","Son explication semblait {word}."],["b2_003","B2","réticente","Elle s’est montrée {word} à changer les plans."],["b2_004","B2","compromis","Nous devons trouver un {word}."],["b2_005","B2","soutiennent","Ces résultats {word} notre hypothèse."],
    ["c1_001","C1","profonde","Nous devons traiter la cause {word} du problème."],["c1_002","C1","hypothèses","Ses conclusions reposent sur des {word} erronées."],["c1_003","C1","examen","Cette affirmation ne résiste pas à un {word} approfondi."],["c1_004","C1","clarté","Elle a exposé sa position avec beaucoup de {word}."],["c1_005","C1","fragiliser","Cette décision pourrait {word} la confiance du public."]
  ],
};

const IMAGE_QUERIES = {
  a1_029:"mother with flowers",
  a1_001:"red fruit",a1_002:"yellow fruit",a1_003:"fresh loaf",a1_004:"pouring water glass",a1_005:"beans cup",
  a2_001:"doctor appointment calendar",a2_002:"leather wallet coins",a2_003:"train railway",a2_004:"slow conversation speaking",a2_005:"reading text",
  b1_001:"weekly work schedule planner",b1_002:"job interview",b1_003:"puzzle problem",b1_004:"sports scoreboard",b1_005:"confused conversation",
  b2_001:"ripple effects business decision",b2_002:"persuasive speaker",b2_003:"hesitant agreement",b2_004:"negotiation middle",b2_005:"evidence backing",
  c1_001:"cause problem",c1_002:"analyst reviewing documents",c1_003:"magnifying glass",c1_004:"speaker explaining",c1_005:"cracked building"
};

function buildCourse(language) {
  return ROWS[language].map(([id, level, word, englishTemplate]) => {
    const prompt = WORD_CARD_PROMPTS[id];
    const translations = Object.fromEntries(
      ["ru","uk","en","is","de","fr"].map((locale) => [locale, {
        sentence: prompt[locale][0],
        word: prompt[locale][1],
      }])
    );
    return {
      id: `${language}_${id}`,
      sourceId: id,
      language,
      level,
      word,
      englishTemplate,
      russian: prompt.ru[0],
      russianWord: prompt.ru[1],
      pixabayQuery: IMAGE_QUERIES[id],
      revealIndices: [...new Set([1, Math.min(3, Math.max(0, word.length - 1))])],
      translations,
    };
  });
}

export const ICELANDIC_WORD_CARDS = buildCourse("is");
export const GERMAN_WORD_CARDS = buildCourse("de");
export const FRENCH_WORD_CARDS = buildCourse("fr");
export const WORD_COURSES = {
  en: null,
  is: ICELANDIC_WORD_CARDS,
  de: GERMAN_WORD_CARDS,
  fr: FRENCH_WORD_CARDS,
};
