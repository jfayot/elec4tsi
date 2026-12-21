import type { Exercise, Attempt } from "./model";
import { grade, format } from "./units";
export default function Report({
  ex,
  attempt,
}: {
  ex: Exercise;
  attempt?: Attempt;
}) {
  return (
    <section className="report">
      <h3>Correction expliquée</h3>
      {ex.parts.map((part, i) => (
        <div key={i}>
          <b>
            {i + 1}. {part.label}
          </b>
          {attempt && (
            <p
              className={grade(attempt.values[i], part).ok ? "good" : "review"}
            >
              Votre réponse · {attempt.values[i] || "Sans réponse"}
            </p>
          )}
          <p>{part.method}</p>
          <strong>
            Résultat · {format(part.expected)} {part.unit}
          </strong>
        </div>
      ))}
    </section>
  );
}
