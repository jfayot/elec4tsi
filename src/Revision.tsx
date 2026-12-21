import { memo, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { BookOpen, List } from "lucide-react";
import { useStore } from "./state";
import { chapters, num } from "./model";
import Lab from "./Lab";
import math from "remark-math";
import katex from "rehype-katex";
import "katex/dist/katex.min.css";

const courses = import.meta.glob<string>("./content/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});
const plugins = [remarkGfm, math];
function jump(id: string) {
  const target = document.getElementById(id);
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: "start" });
}

export default memo(function Revision({ id }: { id: number }) {
  const c = chapters[id - 1];
  const { set } = useStore();
  const [reset, resetLab] = useState(0);
  const [brief, setBrief] = useState(false);
  const sections = courses["./content/" + num(id) + ".md"]
    .trim()
    .split(/^## /m)
    .slice(1)
    .map((text) => {
      const [title, ...lines] = text.split("\n");
      return { title, body: lines.join("\n").trim() };
    });
  return (
    <div className="study sheet">
      <article className="card pad prose">
        <span id="overview" tabIndex={-1} className="eyebrow">
          <BookOpen size={16} />
          {c.subject} · Fiche de révision
        </span>
        <p className="objective">{c.objective}</p>
        <p className="needs">Prérequis · {c.prereq}</p>
        <div className="chips">
          {c.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <div className="sheet-nav">
          <div className="toggle">
            {[false, true].map((mode) => (
              <button
                key={String(mode)}
                aria-pressed={mode === brief}
                onClick={() => {
                  setBrief(mode);
                  jump("overview");
                }}
              >
                {mode ? "En bref" : "Cours détaillé"}
              </button>
            ))}
          </div>
          <label className="inline">
            <List size={17} />
            Sommaire
            <select
              aria-label="Sommaire"
              value=""
              onChange={(e) => jump(e.target.value)}
            >
              <option value="" disabled>
                Accès rapide
              </option>
              <option value="overview">Début de la fiche</option>
              {!brief &&
                sections.map(({ title }, i) => (
                  <option value={"part-" + i} key={title}>
                    {num(i + 1)} · {title}
                  </option>
                ))}
              <option value="essential">Piège fréquent et synthèse</option>
              <option value="experiment">Manipulation guidée</option>
              <option value="workbench">Laboratoire</option>
            </select>
          </label>
        </div>
        {brief ? (
          <Markdown remarkPlugins={plugins} rehypePlugins={[katex]}>
            {c.lesson}
          </Markdown>
        ) : (
          sections.map(({ title, body }, i) => (
            <section key={title}>
              <h2 tabIndex={-1} id={"part-" + i}>
                <span>{num(i + 1)}</span>
                {title}
              </h2>
              <Markdown remarkPlugins={plugins} rehypePlugins={[katex]}>
                {body}
              </Markdown>
            </section>
          ))
        )}
        <p className="pitfall" id="essential" tabIndex={-1}>
          <b>Piège fréquent</b>
          <br />
          {c.pitfall}
        </p>
        <div className="tip">
          <h3>À retenir</h3>
          <p>{c.remember}</p>
        </div>
        <div className="guided stack" id="experiment" tabIndex={-1}>
          <h3>Manipulation guidée</h3>
          <p>{c.experiment.task}</p>
          <button
            className="outline"
            onClick={() => {
              set((d) => ({
                ...d,
                settings: { ...d.settings, [c.lab]: c.experiment.values },
              }));
              resetLab((n) => n + 1);
              const lab = document.getElementById("workbench");
              if (lab) lab.scrollTop = 0;
              if (window.matchMedia("(max-width: 800px)").matches)
                jump("workbench");
            }}
          >
            Charger les réglages de départ
          </button>
          <details>
            <summary>Vérifier ma prévision</summary>
            <p>{c.experiment.answer}</p>
          </details>
        </div>
      </article>
      <div className="stack sheet-lab">
        <div id="workbench" tabIndex={-1}>
          <Lab chapter={id} key={reset} />
          <button className="inline" onClick={() => jump("overview")}>
            Retour au début de la fiche ↑
          </button>
        </div>
      </div>
    </div>
  );
});
