import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Revision from "./Revision";
import {
  ArrowLeft,
  ArrowRight,
  Lightbulb,
  Check,
  RotateCcw,
} from "lucide-react";
import { useStore } from "./state";
import {
  chapters,
  num,
  steps,
  url,
  blank,
  fresh,
  score,
  passed,
  semester,
  type Progress,
} from "./model";
import { grade } from "./units";
import { Chart } from "./Lab";
import { experiments } from "./physics";
import AnswerReview from "./AnswerReview";
import Report from "./Report";

export default function Course() {
  const params = useParams(),
    id = Number(params.id),
    step = Number(params.step);
  if (
    !Number.isInteger(id) ||
    !chapters[id - 1] ||
    !Number.isInteger(step) ||
    !steps[step]
  )
    return <Navigate to="/" replace />;
  return <Lesson id={id} step={step} />;
}
function Lesson({ id, step }: { id: number; step: number }) {
  const { data, set } = useStore();
  const p = data.chapters[id] ?? fresh(),
    c = chapters[id - 1];

  const [hint, hints] = useState(0);
  const [tested, mark] = useState(false);
  const exam = step === 4,
    practice = step === 2 || step === 3;
  const attempt = p.attempts.length - (p.finished ? 1 : 0);
  const a = p.attempts[attempt];
  const offset = exam ? 5 + 5 * (attempt % 2) : 0;
  const idx = exam ? 2 + (attempt % 2) : step - 2;
  const ex = c.exercises[idx];
  const picks = exam ? (a?.answers ?? p.answers) : p.quiz;
  const complete = exam ? p.finished : p.quizDone;
  const points = score(c, picks, offset);
  const questions = c.questions.slice(offset, offset + 5);
  const ready = !picks.includes(-1);
  const draft = id + "-" + step;
  const success = exam && a && passed(c, a, attempt);
  const values = data.drafts[draft] ?? ex?.parts.map(() => "") ?? [];
  const results = ex?.parts.map((part, i) => grade(values[i], part));
  function update(change: Partial<Progress>, clear = false) {
    set((d) => {
      const drafts = { ...d.drafts };
      if (clear) delete drafts[draft];
      return {
        ...d,
        last: id,
        drafts,
        chapters: {
          ...d.chapters,
          [id]: { ...(d.chapters[id] ?? fresh()), step, ...change },
        },
      };
    });
  }
  useEffect(() => update({}), [id, step]);
  function finish(revealed = false) {
    const n = results.filter((r) => r.ok).length;
    if (exam) {
      update({
        attempts: [
          ...p.attempts,
          { date: Date.now(), answers: picks, values, passed: n, revealed },
        ],
        finished: true,
      });
      window.scrollTo(0, 0);
    } else {
      mark(true);
      if (n === ex.parts.length && !p.solved.includes(idx))
        update({ solved: [...p.solved, idx] });
    }
  }
  function reveal() {
    if (exam) {
      if (
        confirm(
          "Terminer cette tentative sans la valider et afficher toute la correction ?",
        )
      )
        finish(true);
    } else update({ shown: [...p.shown, idx] });
  }
  const next = (
    <Link
      className="primary"
      to={
        step < 4
          ? url(id, step + 1)
          : id === chapters.length
            ? "/acquis"
            : url(id + 1)
      }
    >
      {step < 4
        ? steps[step + 1]
        : id === chapters.length
          ? "Mes acquis"
          : "Chapitre suivant"}
      <ArrowRight />
    </Link>
  );
  const quiz = (
    <div className="stack">
      {questions.map((q, i) => (
        <fieldset className="card pad question" key={offset + i}>
          <legend className="sr-only">Question {i + 1}</legend>
          <h3>
            {i + 1}. {q.prompt}
          </h3>
          {q.options.map((s, k) => (
            <label
              key={k}
              className={
                complete && k === q.answer
                  ? "good"
                  : picks[i] === k
                    ? complete
                      ? "review"
                      : "chosen"
                    : ""
              }
            >
              <input
                type="radio"
                name={"q" + i}
                checked={picks[i] === k}
                disabled={complete}
                onChange={() => {
                  const values = picks.slice();
                  values[i] = k;
                  update(exam ? { answers: values } : { quiz: values });
                }}
              />
              <span>
                {s}
                {complete && picks[i] === k && k !== q.answer && (
                  <span className="choice-explanation">
                    {q.explanations[k]}
                  </span>
                )}
              </span>
              {complete && q.answer === k && <Check size={18} />}
            </label>
          ))}
          {complete && (
            <>
              <p>
                <b>
                  {picks[i] < 0
                    ? "Sans réponse."
                    : picks[i] === q.answer
                      ? "Bonne réponse !"
                      : "À retenir."}
                </b>{" "}
                {q.explanations[q.answer]}
              </p>
              <details>
                <summary>Comprendre les autres choix</summary>
                {q.options.map(
                  (option, k) =>
                    k !== q.answer &&
                    k !== picks[i] && (
                      <div key={k}>
                        <strong>{option}</strong> · {q.explanations[k]}
                      </div>
                    ),
                )}
              </details>
            </>
          )}
        </fieldset>
      ))}
    </div>
  );
  const task = ex && (
    <>
      <h2>{ex.title}</h2>
      <p>{ex.task}</p>
    </>
  );
  const firstMiss = questions.findIndex((q, i) => q.answer !== picks[i]);
  const wrong = [
    ...new Set(
      questions
        .filter((q, i) => q.answer !== picks[i])
        .map((q) => c.skills[q.skill]),
    ),
  ];
  const lab = ex && (
    <div className="stack answers">
      <h3>Vos résultats</h3>
      <p>
        Indiquez au moins trois chiffres significatifs. Sans unité, la valeur
        est lue dans l’unité affichée. Exemple · 0,025 A ou 25 mA.
      </p>
      {ex.parts.map((part, i) => (
        <label key={i}>
          {i + 1}. {part.label} {part.unit && <b>({part.unit})</b>}
          <input
            type="text"
            autoComplete="off"
            value={values[i]}
            onChange={(event) => {
              const next = values.slice();
              next[i] = event.target.value;
              mark(false);
              set((d) => ({ ...d, drafts: { ...d.drafts, [draft]: next } }));
            }}
          />
          {(tested || (exam && values[i] && !results[i].valid)) && (
            <span className={results[i].ok ? "good" : "review"}>
              {results[i].message}
            </span>
          )}
        </label>
      ))}
      <button
        className="primary"
        disabled={exam && (!ready || results.some((r) => !r.valid))}
        onClick={() => finish()}
      >
        {exam ? "Terminer l’évaluation" : "Vérifier mes réponses"}
        <Check />
      </button>
    </div>
  );
  return (
    <div className="course">
      <Link className="back" to="/">
        <ArrowLeft />
        Parcours · Semestre {semester(id)}
      </Link>
      <h1>
        {num(id)}. {c.title}
      </h1>
      <div className="tabs">
        {steps.map((s, k) => (
          <Link
            key={s}
            to={url(id, k)}
            aria-current={step === k ? "step" : undefined}
          >
            {s}
          </Link>
        ))}
      </div>
      {step === 0 && (
        <>
          <Revision id={id} />
          <div className="end">{next}</div>
        </>
      )}
      {(step === 1 || exam) && (
        <section className="quiz stack">
          <div className="between">
            <h2>
              {exam
                ? "Évaluation · série " + (attempt % 2 ? "B" : "A")
                : "QCM d’entraînement"}
            </h2>
            <b>
              {complete ? points : picks.filter((v) => v >= 0).length}/5{" "}
              {complete ? "bonnes réponses" : "réponses"}
            </b>
          </div>
          {exam && !complete && (
            <p>
              Pour valider le chapitre, obtenez au moins 4/5 au QCM et
              réussissez toutes les étapes du problème. Vous pouvez relire la
              fiche à tout moment.
            </p>
          )}
          {complete && (
            <div
              className={
                "pad card " +
                ((exam ? success : points >= 4) ? "good" : "review")
              }
              data-pass={!!success}
            >
              <h2>
                {exam
                  ? success
                    ? "Chapitre validé !"
                    : a.revealed
                      ? "Correction consultée"
                      : "Notions à consolider"
                  : "Votre résultat · " + points + "/5"}
              </h2>
              {exam && (
                <p>
                  {a.revealed
                    ? "Tentative terminée sans validation."
                    : a.passed +
                      " / " +
                      ex.parts.length +
                      " étapes réussies."}{" "}
                  {success
                    ? "Vous pouvez passer à la suite."
                    : "Nous vous conseillons de réviser avant de poursuivre."}
                </p>
              )}
              {wrong.length > 0 && <p>À revoir · {wrong.join(", ")}.</p>}
              {points === questions.length - 1 && (
                <AnswerReview
                  question={questions[firstMiss]}
                  choice={picks[firstMiss]}
                  number={firstMiss + 1}
                />
              )}
              <div className="actions">
                <Link className="outline" to={url(id)}>
                  Relire la fiche
                </Link>
                {exam && !success && (
                  <Link className="outline" to={url(id, 2)}>
                    Refaire les exercices
                  </Link>
                )}
                <button
                  className="outline"
                  onClick={() => {
                    update(
                      exam
                        ? { answers: blank(), finished: false }
                        : { quiz: blank(), quizDone: false },
                      exam,
                    );
                    window.scrollTo(0, 0);
                  }}
                >
                  <RotateCcw />
                  Réessayer
                </button>
                {next}
              </div>
            </div>
          )}
          {quiz}
          {!exam && !complete && (
            <div className="end">
              <button
                className="primary"
                onClick={() => {
                  update({ quizDone: true });
                  window.scrollTo(0, 0);
                }}
              >
                Corriger le QCM <Check />
              </button>
            </div>
          )}
          {exam && (
            <div className="card pad stack">
              {task}
              {complete ? (
                <>
                  <Report ex={ex} attempt={a} />
                </>
              ) : (
                <>
                  {!ready && (
                    <p>
                      Répondez aux cinq questions pour soumettre vos résultats.
                    </p>
                  )}
                  {lab}
                  <button className="inline" onClick={reveal}>
                    Terminer et voir la correction sans valider
                  </button>
                </>
              )}
            </div>
          )}
          {complete && <div className="end">{next}</div>}
        </section>
      )}
      {practice && (
        <>
          <div className="study practice">
            <div className="card pad stack">
              {task}
              {ex.trace && (
                <Chart
                  plot={
                    experiments[ex.trace.experiment].compute(...ex.trace.params)
                      .plots[ex.trace.plot]
                  }
                />
              )}
              {ex.hints.slice(0, hint).map((h) => (
                <div className="tip" key={h}>
                  {h}
                </div>
              ))}
              {hint < 2 && (
                <button className="inline" onClick={() => hints(hint + 1)}>
                  <Lightbulb size={18} />
                  Indice {hint + 1}/2
                </button>
              )}
            </div>
            <div className="card pad">{lab}</div>
          </div>
          <div className="card pad result" aria-live="polite">
            {tested && (
              <h3>
                {results.filter((r) => r.ok).length}/{ex.parts.length} étapes
                réussies
              </h3>
            )}
            {p.solved.includes(idx) || p.shown.includes(idx) ? (
              <Report ex={ex} />
            ) : (
              <button className="inline" onClick={reveal}>
                Voir la correction
              </button>
            )}
          </div>
          <div className="end">{next}</div>
        </>
      )}
    </div>
  );
}
