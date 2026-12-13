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
    { topic: "Eignarfall", russian: "Veldu rétta mynd: Þetta er bíll ___.", options: ["maður", "mann", "manns", "manni"], correct: 2, note: "Eignarfall eintölu af maður er manns." },
    { topic: "Lýsingarháttur", russian: "Veldu rétta mynd: Hún hefur ___ bókina.", options: ["les", "lesið", "lás", "lesa"], correct: 1, note: "Með hafa er notað lýsingarháttur þátíðar: lesið." },
    { topic: "Fornöfn", russian: "Veldu rétta fornafnið: Ég sá Maríu og talaði við ___.", options: ["hún", "hana", "henni", "hennar"], correct: 1, note: "Eftir við er hér notað þolfall: hana." },
    { topic: "Nútíð", russian: "Veldu rétta sögn: Við ___ íslensku á hverjum degi.", options: ["læri", "lærir", "lærum", "læra"], correct: 2, note: "Með við er sögnin læra í nútíð: við lærum." },
    { topic: "Tengiorð", russian: "Veldu rétta tengingu: Ég fer út ___ það er kalt.", options: ["þótt", "vegna", "svo", "en að"], correct: 0, note: "Þótt tengir saman andstæðu eða óvænt skilyrði." }
  ],
  de: [
    { topic: "Artikel", russian: "Welcher Artikel passt? ___ Tisch ist neu.", options: ["Der", "Die", "Das", "Ein"], correct: 0, note: "„Tisch“ ist maskulin: der Tisch." },
    { topic: "Akkusativ", russian: "Wähle den richtigen Satz.", options: ["Ich sehe der Mann.", "Ich sehe den Mann.", "Ich sehe dem Mann.", "Ich sehe des Mann."], correct: 1, note: "Das direkte maskuline Objekt steht im Akkusativ: der wird zu den." },
    { topic: "Dativ", russian: "Ergänze den Satz: Ich helfe ___ Frau.", options: ["die", "der", "den", "des"], correct: 1, note: "Das Verb helfen verlangt den Dativ: der Frau." },
    { topic: "Wortstellung", russian: "Wähle die richtige Wortstellung.", options: ["Morgen ich fahre nach Hause.", "Morgen fahre ich nach Hause.", "Morgen nach Hause ich fahre.", "Ich morgen nach Hause fahre."], correct: 1, note: "Im Hauptsatz steht das konjugierte Verb normalerweise an zweiter Stelle." },
    { topic: "Perfekt", russian: "Wähle die richtige Perfektform.", options: ["Ich bin gestern gearbeitet.", "Ich habe gestern gearbeitet.", "Ich habe gestern arbeiten.", "Ich gearbeitet gestern habe."], correct: 1, note: "Arbeiten bildet das Perfekt mit haben + gearbeitet." }
    { topic: "Genitiv", russian: "Wähle die richtige Form: Das ist das Auto ___.", options: ["der Mann", "dem Mann", "des Mannes", "den Mann"], correct: 2, note: "Der Genitiv Singular von der Mann lautet des Mannes." },
    { topic: "Präteritum", russian: "Ergänze: Gestern ___ ich einen Film.", options: ["sehe", "sah", "gesehen", "sieht"], correct: 1, note: "Das Präteritum von sehen lautet sah." },
    { topic: "Modalverben", russian: "Wähle den richtigen Satz.", options: ["Ich kann heute kommen.", "Ich kann kommen heute.", "Ich heute kann kommen.", "Ich kann heute zu kommen."], correct: 0, note: "Das Modalverb steht an zweiter Stelle; der Infinitiv steht am Satzende." },
    { topic: "Nebensatz", russian: "Ergänze: Ich bleibe zu Hause, weil ich krank ___.", options: ["bin", "ist", "sein", "warst"], correct: 0, note: "Im weil-Nebensatz steht das konjugierte Verb am Ende." },
    { topic: "Adjektivdeklination", russian: "Wähle die richtige Form: Ich sehe einen ___ Hund.", options: ["kleiner", "kleinen", "kleine", "kleines"], correct: 1, note: "Nach einen erhält das maskuline Adjektiv im Akkusativ die Endung -en." }
  ],
  is: [
    { topic: "Samræmi lýsingarorða", russian: "Veldu rétt form lýsingarorðs: Bókin er ___.", options: ["Góður", "Góð", "Gott", "Góðan"], correct: 1, note: "Bók er kvenkyns og lýsingarorðið góð samræmist nafnorðinu." },
    { topic: "Þolfall", russian: "Veldu rétta mynd: Ég sé ___ .", options: ["hestur", "hest", "hesti", "hests"], correct: 1, note: "Sögnin sjá tekur hér með sér þolfall: ég sé hest." },
    { topic: "Þágufall", russian: "Fylltu í eyðuna: Ég hjálpa ___ .", options: ["maður", "mann", "manni", "manns"], correct: 2, note: "Sögnin hjálpa stýrir þágufalli: hjálpa manni." },
    { topic: "Orðaröð", russian: "Veldu rétta setningu.", options: ["Á morgun ég fer í vinnuna.", "Á morgun fer ég í vinnuna.", "Á morgun í vinnuna ég fer.", "Ég á morgun í vinnuna fer."], correct: 1, note: "Í aðalsetningu stendur persónubeygða sögnin yfirleitt í öðru sæti." },
    { topic: "Þátíð", russian: "Veldu rétta þátíð: Í gær ___ ég heim.", options: ["fer", "fór", "fari", "fara"], correct: 1, note: "Fór er þátíð af sögninni að fara." }
    { topic: "L’imparfait", russian: "Choisissez la bonne forme : Quand j’étais petit, je ___ souvent ici.", options: ["joue", "jouais", "joué", "jouerai"], correct: 1, note: "L’imparfait décrit une habitude ou une situation passée." },
    { topic: "Les pronoms", russian: "Choisissez le bon pronom : Je ___ vois.", options: ["lui", "leur", "le", "y"], correct: 2, note: "Le remplace ici un complément d’objet direct masculin singulier." },
    { topic: "Le futur", russian: "Choisissez la bonne forme : Demain, nous ___ partir tôt.", options: ["allons", "avons", "serons", "sommes"], correct: 2, note: "Le futur simple de être avec nous est serons." },
    { topic: "Les prépositions", russian: "Complétez : Elle habite ___ France.", options: ["à", "en", "au", "aux"], correct: 1, note: "On utilise en devant les noms de pays féminins comme la France." },
    { topic: "Les pronoms relatifs", russian: "Choisissez : C’est le livre ___ j’ai acheté.", options: ["qui", "que", "dont", "où"], correct: 1, note: "Que remplace le complément d’objet direct placé avant le verbe." }
  ],
  fr: [
    { topic: "Les articles", russian: "Choisissez le bon article : ___ maison est grande.", options: ["Le", "La", "Un", "Les"], correct: 1, note: "Maison est un nom féminin : la maison." },
    { topic: "Le présent", russian: "Choisissez la forme correcte : Nous ___ français.", options: ["parle", "parles", "parlons", "parlez"], correct: 2, note: "Avec nous, un verbe régulier en -er prend la terminaison -ons." },
    { topic: "La négation", russian: "Choisissez la phrase correcte.", options: ["Je ne travaille pas.", "Je travaille ne pas.", "Je pas ne travaille.", "Je ne pas travaille."], correct: 0, note: "La négation écrite encadre généralement le verbe : ne… pas." },
    { topic: "Le passé composé", russian: "Choisissez la bonne forme : Elle ___ arrivée hier.", options: ["a", "est", "avait", "être"], correct: 1, note: "Arriver se conjugue avec être au passé composé." },
    { topic: "L’accord", russian: "Choisissez la forme correcte : des maisons ___.", options: ["intéressant", "intéressante", "intéressants", "intéressantes"], correct: 3, note: "L’adjectif s’accorde au féminin pluriel avec maisons." }
  ]
};
