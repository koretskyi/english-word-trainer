import { useState } from "react";
import GrammarTestPage from "./GrammarTestPage.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { SIMPLE_TENSES, SIMPLE_TENSE_QUESTIONS } from "../data/grammar/simpleTenses.js";

function TheoryView({ topics, t }) {
  return (
    <div className="grammar-learning-grid">
      {topics.map((topic, index) => (
        <article className="panel grammar-topic-card" key={topic.title}>
          <div className="grammar-topic-heading">
            <span className="grammar-topic-number">{String(index + 1).padStart(2, "0")}</span>
            <span className="grammar-topic-kicker">{t("ui.grammar.kicker")}</span>
          </div>
          <h3>{topic.title}</h3>
          <p className="grammar-topic-description">{topic.description}</p>
          <section className="grammar-theory-block">
            <div className="grammar-theory-label">{t("ui.grammar.formula")}</div>
            <div className="grammar-formula">
              {topic.formula.split("\n").map((line) => {
                const separator = line.indexOf(":");
                return (
                  <div className="grammar-formula-line" key={line}>
                    {separator >= 0 ? (
                      <>
                        <span className="grammar-formula-kind">{line.slice(0, separator)}:</span>
                        <strong>{line.slice(separator + 1).trim()}</strong>
                      </>
                    ) : <strong>{line}</strong>}
                  </div>
                );
              })}
            </div>
          </section>
          <section className="grammar-theory-block">
            <div className="grammar-theory-label">{t("ui.grammar.examples")}</div>
            <div className="grammar-examples">
              {topic.examples.map((example) => (
                <div className="grammar-example" key={example}>
                  <strong>{example}</strong>
                </div>
              ))}
            </div>
          </section>
          <div className="grammar-topic-tip">
            <span className="grammar-tip-mark">i</span>
            <p>{topic.tip}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function GrammarPage() {
  const { t, studyLanguage } = useLanguage();
  const [tab, setTab] = useState("practice");
  const topics = SIMPLE_TENSES[studyLanguage];
  const practiceQuestions = SIMPLE_TENSE_QUESTIONS[studyLanguage];
  if (!topics || !practiceQuestions) {
    throw new Error(`Grammar content is unavailable for study language "${studyLanguage}".`);
  }

  return (
    <div className="grammar-learning-page">
      <div className="grammar-section-tabs" role="tablist" aria-label={t("ui.grammar.tabs")}>
        <button type="button" role="tab" aria-selected={tab === "practice"} className={tab === "practice" ? "grammar-section-tab active" : "grammar-section-tab"} onClick={() => setTab("practice")}>{t("ui.grammar.practice")}</button>
        <button type="button" role="tab" aria-selected={tab === "theory"} className={tab === "theory" ? "grammar-section-tab active" : "grammar-section-tab"} onClick={() => setTab("theory")}>{t("ui.grammar.theory")}</button>
      </div>
      {tab === "theory" ? <TheoryView topics={topics} t={t} /> : <GrammarTestPage practiceQuestions={practiceQuestions} />}
    </div>
  );
}
