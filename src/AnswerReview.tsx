import type { Chapter } from "./model";

export default function AnswerReview({
  question,
  choice,
  number,
}: {
  question: Chapter["questions"][number];
  choice: number;
  number: number;
}) {
  const { prompt, options, answer, explanations } = question;
  const correct = choice === answer;
  return (
    <div className="answer-review">
      <strong>
        {number}. {prompt}
      </strong>
      {choice < 0 ? (
        <div>Sans réponse</div>
      ) : (
        !correct && (
          <div className="mistake">
            <strong>Votre réponse · {options[choice]}</strong>
            <div>{explanations[choice]}</div>
          </div>
        )
      )}
      <div className="expected">
        <strong>
          {correct ? "Bonne réponse" : "Réponse attendue"} · {options[answer]}
        </strong>
        <div>{explanations[answer]}</div>
      </div>
    </div>
  );
}
