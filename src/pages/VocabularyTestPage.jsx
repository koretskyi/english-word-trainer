import { useMemo, useState } from "react";

const B1_WORDS = [
  ["allow", "to let someone do something"],
  ["manage", "to succeed in doing something difficult"],
  ["consider", "to think carefully about something"],
  ["approach", "to come near to someone or something"],
  ["imagine", "to form a picture or idea in your mind"],
  ["somehow", "in a way that is not known or explained"],
  ["rush", "to move or do something very quickly"],
  ["bend", "to make something straight become curved"],
  ["indeed", "used to emphasize that something is true"],
  ["unless", "except if; if something does not happen"],
  ["pour", "to make a liquid flow from one container to another"],
  ["suggest", "to offer an idea or plan for someone to think about"],
  ["hardly", "almost not; only just"],
  ["remove", "to take something away from a place"],
  ["completely", "in every way; totally"],
  ["protect", "to keep someone or something safe from harm"],
  ["duty", "something that you must do because it is your responsibility"],
  ["refuse", "to say that you will not do or accept something"],
  ["mention", "to speak or write about something briefly"],
  ["sharp", "having an edge that can cut easily"],
  ["ought", "used to say what is the right or best thing to do"],
  ["remind", "to help someone remember something"],
  ["movement", "the act of changing position or moving"],
  ["weight", "how heavy a person or thing is"],
  ["speed", "how fast someone or something moves"],
  ["private", "belonging to or for one person, not the public"],
  ["float", "to stay on the surface of a liquid without sinking"],
  ["avoid", "to stay away from someone or something"],
  ["despite", "without being affected by something; even though"],
  ["provide", "to give someone something that they need"],
  ["effect", "a change that is caused by an action or event"],
  ["require", "to need something or make it necessary"],
  ["purpose", "the reason why something is done or exists"],
  ["create", "to make something new"],
  ["experience", "knowledge or skill gained by doing something"],
  ["odd", "strange or unusual"],
  ["operation", "an organized activity or process, often involving several steps"],
  ["knowledge", "information and understanding about a subject"],
  ["suffer", "to experience physical pain or mental distress"],
  ["familiar", "known or recognized from having seen or experienced before"],
  ["decision", "a choice that you make after thinking"],
  ["event", "something that happens, especially something important"],
  ["powerful", "having a lot of strength or influence"],
  ["struggle", "to try very hard to do something difficult"],
  ["available", "able to be used, obtained, or reached"],
  ["benefit", "an advantage or helpful result"],
  ["reduce", "to make something smaller or less in amount"],
  ["career", "the job or series of jobs you do during your working life"],
  ["gain", "to get or achieve something useful"],
  ["serious", "important or needing careful attention"],
  ["access", "the right or opportunity to use or enter something"],
  ["entire", "including everything; whole"],
  ["measure", "to find the size, amount, or level of something"],
  ["currently", "at the present time"],
  ["respect", "admiration for someone because of their qualities"],
  ["supply", "to provide something that is needed"],
  ["rise", "to move upwards or increase"],
  ["option", "one of the choices that you can make"],
  ["prove", "to show that something is true"],
  ["update", "to make something more modern or give the latest information"],
  ["valuable", "worth a lot of money or very useful"],
  ["maintain", "to keep something at the same level or in good condition"],
  ["occur", "to happen"],
  ["complicated", "difficult to understand or deal with"],
  ["slightly", "a little; not very much"],
  ["recommend", "to say that something is good and worth trying"],
  ["guarantee", "a promise that something will happen or be done"]
];

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function createQuiz() {
  return shuffle(B1_WORDS).slice(0, 20).map(([word, meaning]) => {
    const distractors = shuffle(B1_WORDS.filter((item) => item[0] !== word))
      .slice(0, 3)
      .map((item) => item[1]);
    return {
      word,
      meaning,
      options: shuffle([meaning, ...distractors])
    };
  });
}

export function createVocabularyQuestions() {
  return createQuiz();
}

export default function VocabularyTestPage() {
  const [questions, setQuestions] = useState(createQuiz);
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);
  const answeredCount = Object.keys(answers).length;
  const score = useMemo(
    () => questions.reduce((total, question, index) =>
      total + (answers[index] === question.meaning ? 1 : 0), 0),
    [questions, answers]
  );

  function restart() {
    setQuestions(createQuiz());
    setAnswers({});
    setFinished(false);
  }

  if (finished) {
    return (
      <section className="panel grammar-panel vocabulary-test-panel">
        <p className="eyebrow">B1 VOCABULARY</p>
        <h2>Test completed</h2>
        <div className="grammar-result-score">{score} / 20</div>
        <p className="grammar-result-caption">Correct answers</p>
        <div className="vocabulary-review-list">
          {questions.map((question, index) => {
            const correct = answers[index] === question.meaning;
            return (
              <article className="vocabulary-review-item" key={question.word}>
                <div className="vocabulary-review-heading">
                  <strong>{index + 1}. {question.word}</strong>
                  <span className={correct ? "vocabulary-result-correct" : "vocabulary-result-wrong"}>
                    {correct ? "Correct" : "Incorrect"}
                  </span>
                </div>
                {!correct && <p>Your answer: {answers[index] || "No answer"}</p>}
                <p>Correct meaning: <strong>{question.meaning}</strong></p>
              </article>
            );
          })}
        </div>
        <button className="button button-primary grammar-submit" type="button" onClick={restart}>Try another random test</button>
      </section>
    );
  }

  return (
    <section className="panel grammar-panel vocabulary-test-panel">
      <div className="card-topline">
        <span>B1 Vocabulary Test</span>
        <span className="level-badge">{answeredCount} / 20 answered</span>
      </div>
      <div className="learning-progress-card" aria-label={`Test progress: ${answeredCount} of 20 answered`}>
        <div className="learning-progress-heading"><span>Progress</span><strong>{answeredCount}/20</strong></div>
        <div className="learning-progress-track">
          <div className="learning-progress-fill" style={{ width: `${answeredCount / 20 * 100}%` }} />
        </div>
      </div>
      <p className="eyebrow">CHOOSE THE CORRECT MEANING</p>
      <p className="grammar-source">Word list: <a href="https://word-by-word.ru/ratings/cefr-b1" target="_blank" rel="noreferrer">CEFR B1 vocabulary · Word by Word</a></p>
      <div className="vocabulary-test-questions">
        {questions.map((question, index) => (
          <article className="vocabulary-test-question" key={question.word}>
            <h3><span>{index + 1}.</span> What does <strong>{question.word}</strong> mean?</h3>
            <div className="grammar-options">
              {question.options.map((option, optionIndex) => (
                <button
                  type="button"
                  key={option}
                  className={answers[index] === option ? "grammar-option selected" : "grammar-option"}
                  aria-pressed={answers[index] === option}
                  onClick={() => setAnswers((current) => ({ ...current, [index]: option }))}
                >
                  <span className="grammar-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
      <button
        className="button button-primary grammar-submit"
        type="button"
        disabled={answeredCount !== 20}
        onClick={() => setFinished(true)}
      >
        Submit answers ({answeredCount}/20)
      </button>
      {answeredCount !== 20 && <p className="grammar-test-footnote">Answer all 20 questions to see your result.</p>}
    </section>
  );
}
