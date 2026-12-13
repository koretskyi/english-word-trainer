// Native grammar assessment questions. The prompt, options and feedback are
// written for the selected study language; interface controls remain localized
// through the normal UI message catalog.
export const GRAMMAR_QUESTIONS = {
  en: [
    { topic: "Present Simple", russian: "Choose the correct sentence.", options: ["She works every day.", "She work every day.", "She is work every day.", "She working every day."], correct: 0, note: "Use the base verb with I/you/we/they and add -s with he/she/it." },
    { topic: "Present Continuous", russian: "Choose the sentence about an action happening now.", options: ["They discuss it now.", "They are discussing it now.", "They have discuss it now.", "They discussing it now."], correct: 1, note: "Present Continuous uses am/is/are + verb-ing." },
    { topic: "Present Perfect", russian: "Choose the correct question.", options: ["Did you ever visit Iceland?", "Have you ever visited Iceland?", "Do you ever visited Iceland?", "Have you ever visit Iceland?"], correct: 1, note: "Present Perfect questions use have/has + past participle." },
    { topic: "Past Simple", russian: "Choose the correct negative sentence.", options: ["He didn't went home.", "He doesn't went home.", "He didn't go home.", "He not go home."], correct: 2, note: "After did not, use the base form of the verb." },
    { topic: "Passive Voice", russian: "Choose the correct passive form.", options: ["The bridge built in 1998.", "The bridge was built in 1998.", "The bridge is build in 1998.", "The bridge has building in 1998."], correct: 1, note: "Past Simple passive is was/were + past participle." }
  ],
  de: [
    { topic: "Artikel", russian: "Welcher Artikel passt? ___ Tisch ist neu.", options: ["Der", "Die", "Das", "Ein"], correct: 0, note: "„Tisch“ ist maskulin: der Tisch." },
    { topic: "Akkusativ", russian: "Wähle den richtigen Satz.", options: ["Ich sehe der Mann.", "Ich sehe den Mann.", "Ich sehe dem Mann.", "Ich sehe des Mann."], correct: 1, note: "Das direkte maskuline Objekt steht im Akkusativ: der wird zu den." },
    { topic: "Dativ", russian: "Ergänze den Satz: Ich helfe ___ Frau.", options: ["die", "der", "den", "des"], correct: 1, note: "Das Verb helfen verlangt den Dativ: der Frau." },
    { topic: "Wortstellung", russian: "Wähle die richtige Wortstellung.", options: ["Morgen ich fahre nach Hause.", "Morgen fahre ich nach Hause.", "Morgen nach Hause ich fahre.", "Ich morgen nach Hause fahre."], correct: 1, note: "Im Hauptsatz steht das konjugierte Verb normalerweise an zweiter Stelle." },
    { topic: "Perfekt", russian: "Wähle die richtige Perfektform.", options: ["Ich bin gestern gearbeitet.", "Ich habe gestern gearbeitet.", "Ich habe gestern arbeiten.", "Ich gearbeitet gestern habe."], correct: 1, note: "Arbeiten bildet das Perfekt mit haben + gearbeitet." }
  ],
  is: [
    { topic: "Kyn nafnorða", russian: "Veldu réttan greini: ___ bók er góð.", options: ["Góður", "Góð", "Gott", "Góðan"], correct: 1, note: "Bók er kvenkyns; persónufornafnið hún er kvenkyn." },
    { topic: "Þolfall", russian: "Veldu rétta mynd: Ég sé ___ .", options: ["hestur", "hest", "hesti", "hests"], correct: 1, note: "Sögnin sjá tekur hér með sér þolfall: ég sé hest." },
    { topic: "Þágufall", russian: "Fylltu í eyðuna: Ég hjálpa ___ .", options: ["maður", "mann", "manni", "manns"], correct: 2, note: "Sögnin hjálpa stýrir þágufalli: hjálpa manni." },
    { topic: "Orðaröð", russian: "Veldu rétta setningu.", options: ["Á morgun ég fer í vinnuna.", "Á morgun fer ég í vinnuna.", "Á morgun í vinnuna ég fer.", "Ég á morgun í vinnuna fer."], correct: 1, note: "Í aðalsetningu stendur persónubeygða sögnin yfirleitt í öðru sæti." },
    { topic: "Þátíð", russian: "Veldu rétta þátíð: Í gær ___ ég heim.", options: ["fer", "fór", "fari", "fara"], correct: 1, note: "Fór er þátíð af sögninni að fara." }
  ],
  fr: [
    { topic: "Les articles", russian: "Choisissez le bon article : ___ maison est grande.", options: ["Le", "La", "Un", "Les"], correct: 1, note: "Maison est un nom féminin : la maison." },
    { topic: "Le présent", russian: "Choisissez la forme correcte : Nous ___ français.", options: ["parle", "parles", "parlons", "parlez"], correct: 2, note: "Avec nous, un verbe régulier en -er prend la terminaison -ons." },
    { topic: "La négation", russian: "Choisissez la phrase correcte.", options: ["Je ne travaille pas.", "Je travaille ne pas.", "Je pas ne travaille.", "Je ne pas travaille."], correct: 0, note: "La négation écrite encadre généralement le verbe : ne… pas." },
    { topic: "Le passé composé", russian: "Choisissez la bonne forme : Elle ___ arrivée hier.", options: ["a", "est", "avait", "être"], correct: 1, note: "Arriver se conjugue avec être au passé composé." },
    { topic: "L’accord", russian: "Choisissez la forme correcte : des maisons ___.", options: ["intéressant", "intéressante", "intéressants", "intéressantes"], correct: 3, note: "L’adjectif s’accorde au féminin pluriel avec maisons." }
  ]
};
