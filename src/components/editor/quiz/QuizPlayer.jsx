import { useMemo, useState } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import AnimatedCount from "@/components/ui/AnimatedCount";
import { quizOptions, isAnswerCorrect, quizResult, quizDestination } from "@/lib/editor/quiz-logic.js";
import { useLang } from "@/lib/i18n/LanguageContext";

const LETTERS = "ABCDEFGH";

export { quizOptions, isAnswerCorrect } from "@/lib/editor/quiz-logic.js";

/** Mode participant : réponses masquées jusqu'à la validation, score et réinitialisation. */
export default function QuizPlayer({ quiz, scale = 1, onNavigate }) {
  const {lang} = useLang();
  const L = (fr,en) => lang === "en" ? en : fr;
  const questions = useMemo(() => quiz?.questions || [], [quiz]);
  const oneByOne = quiz?.oneByOne !== false;
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState({});
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);

  if (!questions.length) return null;

  const {score,total,allCorrect} = quizResult(questions,answers,checked);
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
  const nextPage = quizDestination(quiz,allCorrect);

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-[0.6em] border border-border bg-card text-foreground shadow-pop"
      style={{ fontSize: `${Math.max(10, 15 * scale)}px` }}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className="truncate text-[0.95em] font-extrabold">{quiz?.title || "QCM"}</span>
        <span className="shrink-0 text-[0.75em] font-semibold text-muted-foreground">
          {done ? L("Terminé","Finished") : `${oneByOne ? Math.min(index + 1, questions.length) : questions.filter(q=>checked[q.id]).length}/${questions.length}`}
        </span>
      </div>

      <div className="thin-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-2.5">
        {done ? (
          <div className="quiz-result-enter flex min-h-full flex-col items-center justify-center gap-2 py-2 text-center">
            {quiz?.showScore !== false ? <>
              <p className="text-[0.85em] font-semibold text-muted-foreground">{L("Score obtenu","Score achieved")}</p>
              <p className="text-[2.4em] font-extrabold leading-tight tabular-nums text-primary"><AnimatedCount value={score}/> <span className="text-[0.55em] text-muted-foreground">/ {total}</span></p>
              {Number.isFinite(total)&&total>0&&Number.isFinite(score) ? <div aria-hidden="true" className="h-[0.55em] w-4/5 max-w-48 overflow-hidden rounded-full bg-muted"><div className="quiz-score-fill h-full rounded-full bg-primary" style={{width:Math.max(0,Math.min(100,score/total*100))+"%"}}/></div>:null}
            </> : <p className="text-[1em] font-bold">{L("Exercice terminé","Exercise completed")}</p>}
          </div>
        ) : (
          shown.map((q) => {
            const isChecked = Boolean(checked[q.id]);
            const ok = isChecked && isAnswerCorrect(q, answers[q.id]);
            const options = q.type==="truefalse" && lang==="en" ? ["True","False"] : quizOptions(q);
            return (
              <div key={q.id} className={cn("space-y-1.5",oneByOne&&"quiz-question-enter")}>
                <p className="text-[0.9em] font-bold leading-snug">
                  {oneByOne ? `${index + 1}. ` : ""}
                  {q.prompt}
                </p>

                {q.type === "short" ? (
                  <input
                    value={answers[q.id]?.[0] ?? ""}
                    onChange={(event) => setAnswers((prev) => ({ ...prev, [q.id]: [event.target.value] }))}
                    disabled={isChecked}
                    aria-label={L("Votre réponse","Your answer")}
                    placeholder={L("Votre réponse","Your answer")}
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
                          aria-pressed={picked}
                          className={cn(
                            "quiz-answer flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left text-[0.85em]",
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
                            {LETTERS[i] || i+1}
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
                  <div className="quiz-feedback-enter space-y-1" role="status">
                    <p className={cn("text-[0.8em] font-bold", ok ? "text-brand-green-ink" : "text-destructive")}>
                      {ok ? L("Bonne réponse","Correct answer") : L("Réponse incorrecte","Incorrect answer")}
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
              <RotateCcw className="h-[0.9em] w-[0.9em]" /> {L("Recommencer","Restart")}
            </button>
            {nextPage != null && onNavigate ? (
              <button
                type="button"
                onClick={() => onNavigate?.(nextPage)}
                className="ml-auto inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-[0.8em] font-bold text-primary-foreground hover:opacity-90"
              >
                {L("Continuer","Continue")} <ArrowRight className="h-[0.9em] w-[0.9em]" />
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
              <RotateCcw className="h-[0.9em] w-[0.9em]" /> {L("Réinitialiser","Reset")}
            </button>
            <div className="ml-auto flex items-center gap-1.5">
              {!currentChecked ? (
                <button
                  type="button"
                  onClick={() => validate(shown.filter(answered))}
                  disabled={!shown.some(answered)}
                  className="rounded-md bg-primary px-2.5 py-1 text-[0.8em] font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {L("Valider","Check")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (oneByOne && index < questions.length - 1) setIndex(index + 1);
                    else setDone(true);
                  }}
                  className="rounded-md bg-primary px-2.5 py-1 text-[0.8em] font-bold text-primary-foreground hover:opacity-90"
                >
                  {oneByOne && index < questions.length - 1 ? L("Suivant","Next") : quiz?.showScore===false ? L("Terminer","Finish") : L("Voir le score","See score")}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}