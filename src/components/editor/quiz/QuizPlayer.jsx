import { useMemo, useState } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LETTERS = "ABCDEFGH";

function normalize(text) {
  return String(text ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function quizOptions(question) {
  return question.type === "truefalse" ? ["Vrai", "Faux"] : question.options || [];
}

export function isAnswerCorrect(question, answer) {
  if (question.type === "short") {
    const accepted = String(question.answer || "")
      .split("|")
      .map(normalize)
      .filter(Boolean);
    return accepted.length ? accepted.includes(normalize(answer)) : false;
  }
  const picked = Array.isArray(answer) ? answer : [];
  const expected = question.correct || [];
  if (!picked.length) return false;
  if (question.type === "multiple") {
    return picked.length === expected.length && expected.every((i) => picked.includes(i));
  }
  return picked.length === 1 && expected.includes(picked[0]);
}

/** Mode participant : réponses masquées jusqu'à la validation, score et réinitialisation. */
export default function QuizPlayer({ quiz, scale = 1, onNavigate }) {
  const questions = useMemo(() => quiz?.questions || [], [quiz]);
  const oneByOne = quiz?.oneByOne !== false;
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState({});
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);

  if (!questions.length) return null;

  const total = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
  const score = questions.reduce(
    (sum, q) => (checked[q.id] && isAnswerCorrect(q, answers[q.id]) ? sum + (Number(q.points) || 0) : sum),
    0,
  );
  const answered = (q) => {
    const value = answers[q.id];
    if (q.type === "short") return String(value || "").trim().length > 0;
    return Array.isArray(value) && value.length > 0;
  };

  const pick = (q, i) => {
    if (checked[q.id]) return;
    setAnswers((prev) => {
      if (q.type === "multiple") {
        const current = Array.isArray(prev[q.id]) ? prev[q.id] : [];
        return { ...prev, [q.id]: current.includes(i) ? current.filter((x) => x !== i) : [...current, i] };
      }
      return { ...prev, [q.id]: [i] };
    });
  };

  const validate = (list) => setChecked((prev) => ({ ...prev, ...Object.fromEntries(list.map((q) => [q.id, true])) }));

  const reset = () => {
    setAnswers({});
    setChecked({});
    setIndex(0);
    setDone(false);
  };

  const shown = oneByOne ? [questions[Math.min(index, questions.length - 1)]] : questions;
  const current = questions[Math.min(index, questions.length - 1)];
  const currentChecked = oneByOne ? Boolean(checked[current.id]) : questions.every((q) => checked[q.id]);
  const nextPage = quiz?.gotoCorrect != null && score === total && total > 0 ? quiz.gotoCorrect : quiz?.gotoWrong;

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-[0.6em] border border-border bg-card text-foreground shadow-pop"
      style={{ fontSize: `${Math.max(10, 15 * scale)}px` }}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className="truncate text-[0.95em] font-extrabold">{quiz?.title || "QCM"}</span>
        <span className="shrink-0 text-[0.75em] font-semibold text-muted-foreground">
          {done ? "Terminé" : `${Math.min(index + 1, questions.length)}/${questions.length}`}
        </span>
      </div>

      <div className="thin-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-2.5">
        {done ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-[1.6em] font-extrabold tabular-nums">
              {score} / {total || questions.length}
            </p>
            {quiz?.showScore !== false ? (
              <p className="text-[0.85em] text-muted-foreground">
                Score obtenu sur {total || questions.length} point{(total || questions.length) > 1 ? "s" : ""}.
              </p>
            ) : null}
          </div>
        ) : (
          shown.map((q) => {
            const isChecked = Boolean(checked[q.id]);
            const ok = isChecked && isAnswerCorrect(q, answers[q.id]);
            const options = quizOptions(q);
            return (
              <div key={q.id} className="space-y-1.5">
                <p className="text-[0.9em] font-bold leading-snug">
                  {oneByOne ? `${index + 1}. ` : ""}
                  {q.prompt}
                </p>

                {q.type === "short" ? (
                  <input
                    value={answers[q.id]?.[0] ?? ""}
                    onChange={(event) => setAnswers((prev) => ({ ...prev, [q.id]: [event.target.value] }))}
                    disabled={isChecked}
                    placeholder="Votre réponse"
                    className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-[0.85em] outline-none focus:border-primary disabled:opacity-70"
                  />
                ) : (
                  <div className="space-y-1">
                    {options.map((option, i) => {
                      const picked = (answers[q.id] || []).includes(i);
                      const right = (q.correct || []).includes(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => pick(q, i)}
                          disabled={isChecked}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left text-[0.85em] transition-colors",
                            isChecked && right && "border-brand-green bg-brand-green/10",
                            isChecked && !right && picked && "border-destructive bg-destructive/10",
                            !isChecked && picked && "border-primary bg-primary/10",
                            !isChecked && !picked && "border-border hover:bg-muted",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-[1.35em] w-[1.35em] shrink-0 items-center justify-center rounded-full border text-[0.7em] font-bold",
                              picked ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
                            )}
                          >
                            {LETTERS[i]}
                          </span>
                          <span className="min-w-0 flex-1">{option}</span>
                          {isChecked && right ? <Check className="h-[1em] w-[1em] text-brand-green" /> : null}
                          {isChecked && !right && picked ? <X className="h-[1em] w-[1em] text-destructive" /> : null}
                        </button>
                      );
                    })}
                  </div>
                )}

                {isChecked ? (
                  <div className="space-y-1">
                    <p className={cn("text-[0.8em] font-bold", ok ? "text-brand-green-ink" : "text-destructive")}>
                      {ok ? "Bonne réponse" : "Réponse incorrecte"}
                      {q.type === "short" && q.answer ? ` · attendu : ${q.answer}` : ""}
                    </p>
                    {q.explanation ? (
                      <p className="rounded-md bg-muted px-2 py-1.5 text-[0.78em] leading-relaxed text-muted-foreground">
                        {q.explanation}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-border px-3 py-2">
        {done ? (
          <>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[0.8em] font-semibold hover:bg-muted"
            >
              <RotateCcw className="h-[0.9em] w-[0.9em]" /> Recommencer
            </button>
            {nextPage != null ? (
              <button
                type="button"
                onClick={() => onNavigate?.(nextPage)}
                className="ml-auto inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-[0.8em] font-bold text-primary-foreground hover:opacity-90"
              >
                Continuer <ArrowRight className="h-[0.9em] w-[0.9em]" />
              </button>
            ) : null}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[0.8em] font-semibold hover:bg-muted"
            >
              <RotateCcw className="h-[0.9em] w-[0.9em]" /> Réinitialiser
            </button>
            <div className="ml-auto flex items-center gap-1.5">
              {!currentChecked ? (
                <button
                  type="button"
                  onClick={() => validate(shown.filter(answered))}
                  disabled={!shown.some(answered)}
                  className="rounded-md bg-primary px-2.5 py-1 text-[0.8em] font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  Valider
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (index < questions.length - 1) setIndex(index + 1);
                    else setDone(true);
                  }}
                  className="rounded-md bg-primary px-2.5 py-1 text-[0.8em] font-bold text-primary-foreground hover:opacity-90"
                >
                  {index < questions.length - 1 ? "Suivant" : "Voir le score"}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}