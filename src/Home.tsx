import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Zap,
  GitFork,
  Network,
  Battery,
  Flame,
  Gauge,
  Timer,
  Orbit,
  Activity,
  Workflow,
  Waves,
  CircuitBoard,
  AudioWaveform,
  ChartColumn,
  SlidersHorizontal,
  Radio,
  Magnet,
  RotateCcw,
  Cable,
  Cog,
  ArrowRight,
  ChevronRight,
  BookOpen,
  SquareCheckBig,
  Calculator,
  Check,
  CircleDashed,
  Lightbulb,
  ChartNoAxesColumn,
  Clock3,
} from "lucide-react";
import AnswerReview from "./AnswerReview";
import Report from "./Report";
import { useStore } from "./state";
import {
  chapters,
  ids,
  score,
  summary,
  valid,
  url,
  semester,
  num,
  passed,
} from "./model";
const icons = [
  Zap,
  GitFork,
  Network,
  Battery,
  Flame,
  Gauge,
  Timer,
  Orbit,
  Activity,
  Workflow,
  Waves,
  CircuitBoard,
  AudioWaveform,
  ChartColumn,
  SlidersHorizontal,
  Radio,
  Magnet,
  RotateCcw,
  Cable,
  Cog,
];
export function ProgressCard({ stats = false }: { stats?: boolean }) {
  const { data } = useStore();
  const { percent, done, solved, average } = summary(data);
  return (
    <section className="card progress">
      <h2>Ma progression</h2>
      <div
        className="ring"
        style={{
          background:
            "conic-gradient(var(--green) " + percent + "%, #e8efeb 0)",
        }}
      >
        <div>
          <strong>{percent}%</strong>
          <span>du parcours</span>
        </div>
      </div>
      <div className="numbers">
        <div>
          <BookOpen />
          Chapitres validés{" "}
          <b>
            {done}
            <span> / {chapters.length}</span>
          </b>
        </div>
        <div>
          <SquareCheckBig />
          Moyenne QCM <b>{average === null ? "—" : average + " %"}</b>
        </div>
        <div>
          <Calculator />
          Exercices réussis{" "}
          <b>
            {solved}
            <span> / {2 * chapters.length}</span>
          </b>
        </div>
      </div>
      <Link className="more" to={stats ? "/" : "/acquis"}>
        {stats ? "Retour au parcours" : "Voir mes acquis"} <ArrowRight />
      </Link>
    </section>
  );
}
export function Home() {
  const { data } = useStore();
  const { current, done } = summary(data);
  const [term, select] = useState(semester(current));
  const p = data.chapters[current];
  const c = chapters[current - 1];
  return (
    <>
      <h1>Mon parcours</h1>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="dot" />
            Semestre {semester(current)}
            <span>·</span>Chapitre {num(current)}
          </div>
          <h2>{done === chapters.length ? "Parcours terminé !" : c.title}</h2>
          <p>
            {done === chapters.length
              ? "Tous vos chapitres sont validés. Retrouvez le détail de vos acquis."
              : c.subtitle}
          </p>
          <Link
            className="primary"
            to={done === chapters.length ? "/acquis" : url(current, p?.step)}
          >
            {done === chapters.length
              ? "Voir mes acquis"
              : p
                ? "Reprendre le chapitre"
                : "Commencer le chapitre"}
            <ArrowRight />
          </Link>
        </div>
        <img src="./banc.svg" alt="" className="art" />
      </section>
      <div className="dashboard">
        <section>
          <div className="between program">
            <h2>Programme</h2>
            <div className="toggle">
              {[1, 2].map((n) => (
                <button
                  key={n}
                  aria-pressed={term === n}
                  onClick={() => select(n)}
                >
                  Semestre {n}
                </button>
              ))}
            </div>
          </div>
          <div className="list">
            {ids
              .filter((id) => semester(id) === term)
              .map((id) => {
                const chapter = chapters[id - 1],
                  Icon = icons[id - 1],
                  prog = data.chapters[id],
                  ok = valid(data, id);
                return (
                  <Link key={id} className="card row" to={url(id, prog?.step)}>
                    <span className="count">{num(id)}</span>
                    <span className={"tile tile" + (id % 6)}>
                      <Icon />
                    </span>
                    <div className="rowtext">
                      <h3>{chapter.title}</h3>
                      <span>
                        {chapter.subject} · {chapter.subtitle}
                      </span>
                    </div>
                    {ok ? (
                      <span className="complete" aria-label="Validé">
                        <Check size={15} />
                      </span>
                    ) : prog ? (
                      <span className="ongoing">
                        <CircleDashed />
                        En cours
                      </span>
                    ) : (
                      <span className="circle" aria-label="À découvrir" />
                    )}
                    <ChevronRight className="chevron" />
                  </Link>
                );
              })}
          </div>
        </section>
        <aside>
          <ProgressCard />
          <div className="tip">
            <h3>
              <Lightbulb />
              Conseil de révision
            </h3>
            <p>
              Avant de modifier une résistance dans le labo, prédisez l’effet
              sur le courant. Vérifiez ensuite votre raisonnement sur le
              montage.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
export function Stats() {
  const { data } = useStore();
  const history = ids
    .flatMap(
      (id) => data.chapters[id]?.attempts.map((a, i) => ({ id, a, i })) ?? [],
    )
    .sort((a, b) => b.a.date - a.a.date);
  return (
    <>
      <h1>Mes acquis</h1>
      <div className="dashboard">
        <section className="stack">
          <div className="card pad">
            <h2>
              <ChartNoAxesColumn />
              Compétences par chapitre
            </h2>
            {!data.last && (
              <p>
                Commencez une fiche ou une évaluation pour suivre vos résultats
                ici.
              </p>
            )}
            {ids
              .filter((id) => data.chapters[id])
              .map((id) => {
                const p = data.chapters[id],
                  c = chapters[id - 1],
                  last = p.attempts.filter((a) => !a.revealed).at(-1),
                  q = last?.answers ?? p.quiz,
                  offset = last ? 5 + 5 * (p.attempts.indexOf(last) % 2) : 0;
                return (
                  <div key={id} className="stat">
                    <Link to={url(id, p.step)} className="between">
                      <b>
                        {num(id)} · {c.title}
                      </b>
                      {valid(data, id) ? "Validé ✓" : "En cours"}
                      <ChevronRight />
                    </Link>
                    <p>
                      QCM {p.quizDone ? score(c, p.quiz) + "/5" : "—"} ·
                      Exercices {p.solved.length}/2
                    </p>
                    {(last || p.quizDone) && (
                      <>
                        <small>
                          {last ? "Dernière évaluation" : "Dernier QCM"} ·
                          réponses correctes
                        </small>
                        <div className="chips">
                          {c.skills.map((s, k) => {
                            const questions = c.questions
                              .slice(offset, offset + 5)
                              .map((question, i) => ({
                                ...question,
                                choice: q[i],
                              }))
                              .filter((v) => v.skill === k);
                            const n = questions.filter(
                              (v) => v.answer === v.choice,
                            ).length;
                            return (
                              <Link
                                className={
                                  n === questions.length ? "good" : "review"
                                }
                                to={url(id)}
                                key={s}
                              >
                                {s} {n}/{questions.length}
                              </Link>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            <Link className="more" to="/">
              Retour au parcours <ArrowRight />
            </Link>
          </div>
          <div className="card pad">
            <h2>
              <Clock3 />
              Historique des évaluations
            </h2>
            {!history.length && (
              <p>Les bilans apparaîtront après votre première évaluation.</p>
            )}
            {history.map(({ id, a, i }) => {
              const c = chapters[id - 1],
                ex = c.exercises[2 + (i % 2)],
                offset = 5 + 5 * (i % 2);
              return (
                <div className="stat" key={id + "-" + i}>
                  <b>
                    {c.title} ·{" "}
                    {passed(c, a, i)
                      ? "Validé"
                      : a.revealed
                        ? "Corrigé consulté"
                        : "À revoir"}
                  </b>
                  <p>
                    {new Date(a.date).toLocaleString("fr-FR")}
                    {!a.revealed && (
                      <>
                        {" "}
                        · {score(c, a.answers, offset)}/5 questions · {a.passed}
                        /{ex.parts.length} étapes
                      </>
                    )}
                  </p>
                  <details>
                    <summary>Détail de cette tentative</summary>
                    {c.questions.slice(offset, offset + 5).map((q, k) => (
                      <AnswerReview
                        key={k}
                        question={q}
                        choice={a.answers[k]}
                        number={k + 1}
                      />
                    ))}
                    <p>
                      <strong>{ex.title}</strong> · {ex.task}
                    </p>
                    <Report attempt={a} ex={ex} />
                  </details>
                </div>
              );
            })}
          </div>
        </section>
        <aside>
          <ProgressCard stats />
        </aside>
      </div>
    </>
  );
}
