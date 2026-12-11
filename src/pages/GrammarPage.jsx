import { useState } from "react";
import GrammarTestPage from "./GrammarTestPage.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

const THEORY = [
  {
    title: "Present Simple",
    description: "Привычки, регулярные действия, факты и расписания.",
    formula: "Утверждение: I/you/we/they + V · he/she/it + V-s\nОтрицание: do/does not + V\nВопрос: Do/Does + подлежащее + V?",
    examples: [
      "She works in a hotel. — Она работает в отеле.",
      "I don't drink coffee. — Я не пью кофе.",
      "Does he live here? — Он живёт здесь?"
    ],
    tip: "Маркеры: usually, often, always, every day, sometimes."
  },
  {
    title: "Present Continuous",
    description: "Действие происходит сейчас или в текущий период; также временные ситуации и договорённости.",
    formula: "Утверждение: am/is/are + V-ing\nОтрицание: am/is/are not + V-ing\nВопрос: Am/Is/Are + подлежащее + V-ing?",
    examples: [
      "I'm learning English now. — Я сейчас учу английский.",
      "She isn't working today. — Она сегодня не работает.",
      "Are they waiting for us? — Они нас ждут?"
    ],
    tip: "Маркеры: now, right now, at the moment, today, this week."
  },
  {
    title: "Present Perfect",
    description: "Прошлое действие связано с настоящим: важен результат, опыт или факт, а не точное время.",
    formula: "Утверждение: have/has + V3\nОтрицание: have/has not + V3\nВопрос: Have/Has + подлежащее + V3?",
    examples: [
      "I've lost my keys. — Я потерял ключи (и сейчас их нет).",
      "She hasn't finished yet. — Она ещё не закончила.",
      "Have you ever been to Iceland? — Ты когда-нибудь был в Исландии?"
    ],
    tip: "Маркеры: already, just, yet, ever, never, recently, so far. Не используй finished time (yesterday, last year) с обычным Present Perfect."
  },
  {
    title: "Present Perfect Continuous",
    description: "Подчёркивает длительность процесса, который начался в прошлом и продолжается сейчас или только что закончился.",
    formula: "Утверждение: have/has been + V-ing\nОтрицание: have/has not been + V-ing\nВопрос: Have/Has + подлежащее + been + V-ing?",
    examples: [
      "I've been waiting for an hour. — Я жду уже час.",
      "He hasn't been sleeping well. — Он в последнее время плохо спит.",
      "Have you been working all day? — Ты весь день работаешь?"
    ],
    tip: "Маркеры: for, since, all day, lately, recently. For — период времени; since — начальная точка."
  },
  {
    title: "Passive Voice",
    description: "Используется, когда важнее действие или объект, над которым совершают действие, а не исполнитель.",
    formula: "Общая формула: be в нужном времени + V3\nPresent Simple: am/is/are + V3\nPast Simple: was/were + V3\nPresent Perfect: have/has been + V3",
    examples: [
      "English is spoken here. — Здесь говорят по-английски.",
      "The bridge was built in 1998. — Мост построили в 1998 году.",
      "The report has been sent. — Отчёт отправлен."
    ],
    tip: "Исполнителя можно добавить через by: The book was written by Orwell."
  }
];

function TheoryView() {
  return (
    <div className="grammar-learning-grid">
      {THEORY.map((topic, index) => (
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
              {topic.examples.map((example) => {
                const [english, russian] = example.split(" — ");
                return (
                  <div className="grammar-example" key={example}>
                    <strong>{english}</strong>
                    <span>{russian}</span>
                  </div>
                );
              })}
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
  const { t } = useLanguage();
  const [tab, setTab] = useState("practice");

  return (
    <div className="grammar-learning-page">
      <div className="grammar-section-tabs" role="tablist" aria-label={t("ui.grammar.tabs")}>
        <button type="button" role="tab" aria-selected={tab === "practice"} className={tab === "practice" ? "grammar-section-tab active" : "grammar-section-tab"} onClick={() => setTab("practice")}>{t("ui.grammar.practice")}</button>
        <button type="button" role="tab" aria-selected={tab === "theory"} className={tab === "theory" ? "grammar-section-tab active" : "grammar-section-tab"} onClick={() => setTab("theory")}>{t("ui.grammar.theory")}</button>
      </div>
      {tab === "theory" ? <TheoryView /> : <GrammarTestPage />}
    </div>
  );
}
