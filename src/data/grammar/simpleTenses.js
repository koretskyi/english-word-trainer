// Starter grammar syllabus: the three basic time references for every study language.
export const SIMPLE_TENSES = {
  en: [
    { title: "Present Simple", description: "Habits, routines and facts.", formula: "Positive: subject + base verb (he/she/it + -s)\nNegative: do/does not + base verb\nQuestion: do/does + subject + base verb?", examples: ["I work every day.", "She doesn't drink coffee.", "Do you live here?"], tip: "Common markers: usually, often, every day, sometimes." },
    { title: "Past Simple", description: "Completed actions at a finished time in the past.", formula: "Positive: subject + past form\nNegative: did not + base verb\nQuestion: did + subject + base verb?", examples: ["I worked yesterday.", "She didn't call me.", "Did they arrive on time?"], tip: "Common markers: yesterday, last week, ago, in 2020." },
    { title: "Future Simple", description: "Predictions, spontaneous decisions and promises.", formula: "Positive: subject + will + base verb\nNegative: subject + will not (won't) + base verb\nQuestion: will + subject + base verb?", examples: ["I will call you tomorrow.", "It won't rain today.", "Will you help me?"], tip: "Common markers: tomorrow, next week, soon. Plans can also use going to." }
  ],
  de: [
    { title: "Präsens (Gegenwart)", description: "Für Gegenwart, Gewohnheiten und regelmäßige Handlungen.", formula: "Aussage: Subjekt + konjugiertes Verb\nVerneinung: Subjekt + nicht/kein + Satzglied\nFrage: Verb + Subjekt ...?", examples: ["Ich arbeite jeden Tag.", "Sie trinkt keinen Kaffee.", "Wohnst du hier?"], tip: "Das Präsens kann auch eine fest vereinbarte Zukunft ausdrücken: Morgen fahre ich nach Berlin." },
    { title: "Präteritum (Vergangenheit)", description: "Für vergangene Ereignisse; besonders häufig in geschriebenen Texten und mit sein/haben.", formula: "Aussage: Subjekt + Verb im Präteritum\nVerneinung: Subjekt + nicht/kein + ...\nFrage: Verb im Präteritum + Subjekt ...?", examples: ["Ich arbeitete gestern.", "Sie war nicht zu Hause.", "Hattet ihr Zeit?"], tip: "Im Alltag verwendet man bei vielen Verben statt Präteritum oft das Perfekt." },
    { title: "Futur I (Zukunft)", description: "Für Vermutungen über die Gegenwart oder Zukunft und ausdrückliche Zukunftsaussagen.", formula: "Aussage: Subjekt + werden + ... + Infinitiv\nVerneinung: werden + nicht + ... + Infinitiv\nFrage: werden + Subjekt + ... + Infinitiv?", examples: ["Ich werde dich morgen anrufen.", "Es wird nicht regnen.", "Wirst du uns helfen?"], tip: "Für geplante Zukunft verwendet Deutsch oft auch das Präsens mit einer Zeitangabe." }
  ],
  is: [
    { title: "Nútíð", description: "Nútíð er notuð um það sem gerist núna, venjur og almennar staðreyndir.", formula: "Jákvætt: persóna + sögn í nútíð\nNeitun: persóna + ekki + sögn\nSpurning: sögn + persóna ...?", examples: ["Ég vinn á hverjum degi.", "Hún drekkur ekki kaffi.", "Býrðu hér?"], tip: "Tímaorð: núna, oft, alltaf, á hverjum degi." },
    { title: "Þátíð", description: "Þátíð er notuð um atburði og aðstæður sem gerðust í fortíðinni.", formula: "Jákvætt: persóna + sögn í þátíð\nNeitun: persóna + ekki + sögn í þátíð\nSpurning: sögn í þátíð + persóna ...?", examples: ["Ég vann í gær.", "Hún fór ekki heim.", "Komstu í gær?"], tip: "Algeng tímaorð: í gær, í síðustu viku, fyrir tveimur dögum." },
    { title: "Framtíð", description: "Í íslensku er framtíð oft tjáð með nútíð og tímaorði, eða með munu / ætla að.", formula: "Nútíð + tímaorð: Ég fer á morgun.\nMunu: persóna + munu + nafnháttur\nÆtla að: persóna + ætla að + nafnháttur", examples: ["Ég fer á morgun.", "Ég mun hringja á morgun.", "Við ætlum að læra íslensku."], tip: "Íslenska hefur ekki sérstaka beygingu sagnarinnar fyrir framtíð. Veldu form eftir merkingu og samhengi." }
  ],
  fr: [
    { title: "Le présent", description: "Pour les habitudes, les faits et les actions actuelles.", formula: "Affirmation : sujet + verbe conjugué\nNégation : sujet + ne/n’ + verbe + pas\nQuestion : est-ce que + sujet + verbe ... ?", examples: ["Je travaille tous les jours.", "Elle ne boit pas de café.", "Est-ce que tu habites ici ?"], tip: "Marqueurs fréquents : aujourd’hui, souvent, toujours, chaque jour." },
    { title: "Le passé composé", description: "Pour une action terminée dans le passé.", formula: "Affirmation : avoir/être au présent + participe passé\nNégation : sujet + ne/n’ + auxiliaire + pas + participe passé\nQuestion : auxiliaire + sujet + participe passé ... ?", examples: ["J’ai travaillé hier.", "Elle n’est pas venue.", "As-tu fini le travail ?"], tip: "La plupart des verbes utilisent avoir ; certains verbes utilisent être avec l’accord du participe passé." },
    { title: "Le futur simple", description: "Pour parler d’une action ou d’un événement à venir.", formula: "Infinitif (ou radical) + ai, as, a, ons, ez, ont\nNégation : sujet + ne + verbe + pas\nQuestion : est-ce que + sujet + verbe au futur ... ?", examples: ["Je travaillerai demain.", "Elle ne viendra pas.", "Est-ce que tu partiras bientôt ?"], tip: "Marqueurs fréquents : demain, bientôt, la semaine prochaine." }
  ]
};

export const SIMPLE_TENSE_QUESTIONS = {
  en: [
    { topic:"Present Simple", russian:"Choose the correct sentence.", options:["She works every day.","She work every day.","She is work every day.","She working every day."], correct:0, note:"Use the base verb with I/you/we/they and add -s with he/she/it." },
    { topic:"Present Simple", russian:"Choose the correct question.", options:["Where she lives?","Where does she live?","Where do she live?","Where is she live?"], correct:1, note:"Use does with she, then the base form live." },
    { topic:"Past Simple", russian:"Choose the correct sentence.", options:["We buyed a car yesterday.","We bought a car yesterday.","We did bought a car yesterday.","We have buy a car yesterday."], correct:1, note:"Bought is the past form of buy." },
    { topic:"Past Simple", russian:"Choose the correct negative sentence.", options:["He didn't went home.","He doesn't went home.","He didn't go home.","He not go home."], correct:2, note:"After did not, use the base form of the verb." },
    { topic:"Future Simple", russian:"Choose the correct sentence.", options:["I will call you tomorrow.","I will to call you tomorrow.","I calling you tomorrow.","I call will you tomorrow."], correct:0, note:"Future Simple uses will + the base form." },
    { topic:"Future Simple", russian:"Choose the correct question.", options:["You will help me?","Will you help me?","Do will you help me?","Will help you me?"], correct:1, note:"Put will before the subject in a question." }
  ],
  de: [
    { topic:"Präsens", russian:"Wähle den richtigen Satz.", options:["Sie arbeitet jeden Tag.","Sie arbeiten jeden Tag.","Sie arbeit jeden Tag.","Sie ist arbeiten jeden Tag."], correct:0, note:"Bei sie (Singular) endet arbeiten im Präsens auf -t: sie arbeitet." },
    { topic:"Präsens", russian:"Wähle die richtige Frage.", options:["Du wohnst hier?","Wohnst du hier?","Wohnt du hier?","Bist du wohnen hier?"], correct:1, note:"Bei einer Ja/Nein-Frage steht das konjugierte Verb an erster Stelle." },
    { topic:"Präteritum", russian:"Ergänze: Gestern ___ ich zu Hause.", options:["bin","war","gewesen","werde"], correct:1, note:"Das Präteritum von sein lautet war." },
    { topic:"Präteritum", russian:"Wähle den richtigen Satz.", options:["Er arbeitete gestern.","Er arbeitet gestern.","Er gearbeitet gestern.","Er wird gestern arbeiten."], correct:0, note:"Arbeitete ist das Präteritum von arbeiten." },
    { topic:"Futur I", russian:"Wähle die richtige Form.", options:["Ich werde dich anrufen.","Ich werden dich anrufen.","Ich werde dich anrufst.","Ich will dich angerufen."], correct:0, note:"Futur I: werden wird konjugiert, das Vollverb steht im Infinitiv am Ende." },
    { topic:"Futur I", russian:"Ergänze: ___ du morgen kommen?", options:["Wirst","Wird","Werden","Werdest"], correct:0, note:"Mit du lautet die Form von werden: wirst." }
  ],
  is: [
    { topic:"Nútíð", russian:"Veldu rétta setningu.", options:["Hún vinnur á hverjum degi.","Hún vinna á hverjum degi.","Hún vann á hverjum degi í gær.","Hún mun vinna núna á hverjum degi."], correct:0, note:"Vinnur er nútíð af sögninni að vinna með hún." },
    { topic:"Nútíð", russian:"Veldu rétta spurningu.", options:["Þú býrð hér?","Býrðu hér?","Býr hér þú?","Ert þú búa hér?"], correct:1, note:"Í já/nei-spurningu kemur sögnin oft á undan frumlaginu." },
    { topic:"Þátíð", russian:"Veldu rétta setningu.", options:["Ég fer í gær.","Ég fór í gær.","Ég fara í gær.","Ég mun fara í gær."], correct:1, note:"Fór er þátíð af sögninni að fara." },
    { topic:"Þátíð", russian:"Fylltu í eyðuna: Í gær ___ hún heim.", options:["fer","fór","fara","mun fara"], correct:1, note:"Fór er rétt þátíðarmynd af að fara." },
    { topic:"Framtíð", russian:"Veldu setningu sem lýsir framtíð.", options:["Ég fór á morgun.","Ég fer á morgun.","Ég fór í gær.","Ég hef farið í gær."], correct:1, note:"Nútíð með tímaorðinu á morgun getur tjáð framtíð á íslensku." },
    { topic:"Framtíð", russian:"Veldu rétta setningu með munu.", options:["Ég mun hringja á morgun.","Ég mun hringdi á morgun.","Ég mun að hringja á morgun.","Ég hringja mun á morgun."], correct:0, note:"Munu stendur með nafnhætti: mun hringja." }
  ],
  fr: [
    { topic:"Présent", russian:"Choisissez la phrase correcte.", options:["Elle travaille tous les jours.","Elle travailler tous les jours.","Elle travaillons tous les jours.","Elle est travaille tous les jours."], correct:0, note:"Avec elle, le verbe travailler prend la forme travaille." },
    { topic:"Présent", russian:"Choisissez la bonne question.", options:["Tu habites ici ?","Habites tu ici est ?","Est-ce que tu habites ici ?","Tu est habiter ici ?"], correct:2, note:"Est-ce que introduit une question ; le verbe reste conjugué avec le sujet." },
    { topic:"Passé composé", russian:"Choisissez la phrase correcte.", options:["Hier, je travaille.","Hier, j’ai travaillé.","Hier, je vais travailler.","Hier, j’ai travailler."], correct:1, note:"Le passé composé se forme avec avoir au présent et le participe passé travaillé." },
    { topic:"Passé composé", russian:"Complétez : Elle ___ arrivée hier.", options:["a","est","était","sera"], correct:1, note:"Arriver se conjugue avec être au passé composé." },
    { topic:"Futur simple", russian:"Choisissez la phrase correcte.", options:["Demain, je travaillerai.","Demain, je travaille hier.","Demain, je travailler.","Demain, j’ai travaillé."], correct:0, note:"Le futur simple de travailler avec je est travaillerai." },
    { topic:"Futur simple", russian:"Complétez : Nous ___ bientôt.", options:["partons hier","partirons","parti","partir"], correct:1, note:"Le futur simple de partir avec nous est partirons." }
  ]
};
