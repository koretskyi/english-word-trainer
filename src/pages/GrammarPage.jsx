import GrammarTestPage from "./GrammarTestPage.jsx";

const GRAMMAR_TOPICS = [
  { title: "Present Simple", description: "Привычки, регулярные действия, факты и расписания.", formula: "I / you / we / they + verb · he / she / it + verb-s", examples: ["She usually goes to work by bus.", "The train leaves at 8:15."], tip: "В вопросах и отрицаниях используй do/does; после does основной глагол — без -s." },
  { title: "Present Continuous", description: "Действие происходит сейчас или в текущий временный период.", formula: "am / is / are + verb-ing", examples: ["They are discussing a new project now.", "I'm staying with a friend this week."], tip: "Не путай временную ситуацию с постоянной привычкой в Present Simple." },
  { title: "Present Perfect", description: "Прошлое действие связано с настоящим результатом или опытом.", formula: "have / has + past participle (V3)", examples: ["We have already finished the work.", "Have you ever visited Iceland?"], tip: "Не ставь finished time (yesterday, in 2020) с Present Perfect в обычном значении." },
  { title: "Present Perfect Continuous", description: "Подчёркивает длительность процесса, начавшегося раньше и продолжающегося сейчас или недавно завершившегося.", formula: "have / has been + verb-ing", examples: ["I have been waiting for twenty minutes.", "He has been working here since January."], tip: "For указывает длительность, since — момент начала периода." },
  { title: "Passive Voice", description: "Используется, когда важнее действие или объект, чем тот, кто его совершил.", formula: "be + past participle (V3)", examples: ["This bridge was built in 1998.", "The results will be published tomorrow."], tip: "Время выражается формой be; смысловой глагол остаётся в третьей форме." }
];

export default function GrammarPage({ activeSection = "theory", onSectionChange = () => {} }) {
  return (
    <section className="grammar-learning-page">
      <div className="panel grammar-panel grammar-intro-panel">
        <p className="eyebrow">ENGLISH GRAMMAR</p>
        <h2>Грамматика</h2>
        <p className="grammar-intro-copy">Краткие объяснения основных времён и грамматических конструкций. Изучай правило, сравнивай примеры и возвращайся к сложным темам.</p>
      </div>
      <div className="grammar-section-tabs" role="tablist" aria-label="Раздел грамматики">
        <button type="button" role="tab" aria-selected={activeSection === "theory"} className={activeSection === "theory" ? "grammar-section-tab active" : "grammar-section-tab"} onClick={() => onSectionChange("theory")}>Теория</button>
        <button type="button" role="tab" aria-selected={activeSection === "practice"} className={activeSection === "practice" ? "grammar-section-tab active" : "grammar-section-tab"} onClick={() => onSectionChange("practice")}>Практика</button>
      </div>
      {activeSection === "theory" && <div className="grammar-learning-grid">
        {GRAMMAR_TOPICS.map((topic, index) => (
          <article className="panel grammar-topic-card" key={topic.title}>
            <div className="card-topline"><span className="grammar-topic-number">0{index + 1}</span><span className="level-badge">{topic.title}</span></div>
            <h3>{topic.title}</h3>
            <p>{topic.description}</p>
            <div className="grammar-formula">{topic.formula}</div>
            <div className="grammar-examples">{topic.examples.map((example) => <div key={example}>{example}</div>)}</div>
            <p className="grammar-topic-tip">{topic.tip}</p>
          </article>
        ))}
      </div>}
      {activeSection === "practice" && <section className="grammar-practice-section">
        <div className="panel grammar-intro-panel grammar-practice-intro">
          <p className="eyebrow">ПРАКТИКА</p>
          <h2>Проверь, как усвоил материал</h2>
          <p className="grammar-intro-copy">10 заданий по пяти грамматическим темам и 7 текстов на понимание — от A2 до C1. Время прохождения засчитывается автоматически, без ограничения по времени. В конце увидишь результат по каждой теме.</p>
        </div>
        <GrammarTestPage />
      </section>}
    </section>
  );
}
