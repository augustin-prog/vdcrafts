import { useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import QuizPlayer from "../quiz/QuizPlayer";
import { questionIssues } from "@/lib/editor/quiz-logic.js";
import { useLang } from "@/lib/i18n/LanguageContext";
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from "lucide-react";
import { PanelSection, SelectField, TextField, NumberField, ToggleRow, SmallButton } from "../controls";
import { QUIZ_TYPES } from "@/lib/editor/constants";
import { uid } from "@/lib/editor/model";
import { cn } from "@/lib/utils";

function newQuestion(type = "single") {
  return {
    id: uid(),
    type,
    prompt: "Nouvelle question",
    options: type === "truefalse" ? ["Vrai", "Faux"] : ["Proposition A", "Proposition B"],
    correct: [0],
    answer: "",
    points: 1,
    explanation: "",
  };
}

export default function QuizProps({ el, onChange, pages = [] }) {
  const [preview,setPreview] = useState(false);
  const {lang} = useLang();
  const L = (fr,en) => lang === "en" ? en : fr;
  const quiz = el.quiz || { questions: [] };
  const questions = quiz.questions || [];
  const invalid = !questions.length || questions.some(q=>questionIssues(q).length) || new Set(questions.map(q=>q.id)).size!==questions.length;
  const patch = (next) => onChange({ quiz: { ...quiz, ...next } });
  const setQuestion = (index, next) =>
    patch({ questions: questions.map((q, i) => (i === index ? { ...q, ...next } : q)) });
  const moveQuestion = (index, direction) => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= questions.length) return;
    const list = [...questions];
    [list[index], list[target]] = [list[target], list[index]];
    patch({ questions: list });
  };

  return (
    <div>
      <PanelSection title={`QCM · ${questions.length} question${questions.length > 1 ? "s" : ""}`}>
        <button type="button" disabled={invalid} onClick={()=>setPreview(true)} className="w-full rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">{L("Tester en mode participant","Preview as participant")}</button>
        {invalid && <p className="text-xs text-destructive">{L("Complétez les questions et leurs réponses avant de tester.","Complete the questions and answers before testing.")}</p>}
        <Dialog open={preview} onOpenChange={setPreview}>
          <DialogContent className="w-[calc(100%-1rem)] max-w-2xl rounded-xl"><DialogTitle>{L("Aperçu du quiz","Quiz preview")}</DialogTitle><DialogDescription>{L("Les réponses de ce test ne sont pas enregistrées et aucune page ne change.","Test responses are not saved and no page navigation occurs.")}</DialogDescription>{preview && <div className="h-[min(60vh,460px)]"><QuizPlayer quiz={quiz}/></div>}</DialogContent>
        </Dialog>
        <TextField label="Titre" value={quiz.title || ""} onChange={(v) => patch({ title: v })} />
        <ToggleRow
          label="Une question à la fois"
          checked={quiz.oneByOne !== false}
          onChange={(v) => patch({ oneByOne: v })}
          description="Révélation progressive : chaque question apparaît après validation de la précédente."
        />
        <ToggleRow label="Afficher le score" checked={quiz.showScore !== false} onChange={(v) => patch({ showScore: v })} />
        <SelectField
          label="Si toutes les réponses sont justes"
          value={quiz.gotoCorrect == null ? "" : String(quiz.gotoCorrect)}
          options={[{ value: "", label: "Rester sur la page" }, ...pages.map((p, i) => ({ value: String(i), label: p.name }))]}
          onChange={(v) => patch({ gotoCorrect: v === "" ? null : Number(v) })}
        />
        <SelectField
          label="Sinon"
          value={quiz.gotoWrong == null ? "" : String(quiz.gotoWrong)}
          options={[{ value: "", label: "Rester sur la page" }, ...pages.map((p, i) => ({ value: String(i), label: p.name }))]}
          onChange={(v) => patch({ gotoWrong: v === "" ? null : Number(v) })}
        />
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          En mode participant, les réponses ne s'affichent qu'après validation. Les questions se modifient ici, dans
          l'éditeur.
        </p>
      </PanelSection>

      {questions.map((question, index) => {
        const options = question.type === "truefalse" ? ["Vrai", "Faux"] : question.options || [];
        const isChoice = question.type !== "short";
        return (
          <div key={question.id} className="border-b border-border px-3 py-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Question {index + 1}</span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => moveQuestion(index, "up")}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  title="Monter"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => moveQuestion(index, "down")}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  title="Descendre"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => patch({ questions: questions.filter((_, i) => i !== index) })}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  title="Supprimer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            <SelectField
              label="Type"
              value={question.type}
              options={QUIZ_TYPES}
              onChange={(v) =>
                setQuestion(index, {
                  type: v,
                  options: v === "truefalse" ? ["Vrai", "Faux"] : options.length ? options : ["Proposition A", "Proposition B"],
                  correct: [0],
                })
              }
            />
            <TextField
              label="Question"
              rows={2}
              value={question.prompt || ""}
              onChange={(v) => setQuestion(index, { prompt: v })}
            />
            <NumberField
              label="Points"
              min={0}
              step={1}
              value={question.points ?? 1}
              onChange={(v) => setQuestion(index, { points: v })}
            />

            {isChoice ? (
              <div className="mt-2 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Propositions · cochez la ou les bonnes réponses
                </span>
                {options.map((option, oi) => {
                  const correct = (question.correct || []).includes(oi);
                  return (
                    <div key={oi} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setQuestion(index, {
                            correct:
                              question.type === "multiple"
                                ? correct
                                  ? (question.correct || []).filter((i) => i !== oi)
                                  : [...(question.correct || []), oi]
                                : [oi],
                          })
                        }
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                          correct ? "border-brand-green bg-brand-green text-white" : "border-border",
                        )}
                        title="Marquer comme juste"
                      >
                        {correct ? <Check className="h-2.5 w-2.5" /> : null}
                      </button>
                      <input
                        value={option}
                        onChange={(event) =>
                          setQuestion(index, {
                            options: options.map((o, i) => (i === oi ? event.target.value : o)),
                          })
                        }
                        disabled={question.type === "truefalse"}
                        className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-1 text-[11px] outline-none focus:border-primary disabled:opacity-60"
                      />
                      {question.type !== "truefalse" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setQuestion(index, {
                              options: options.filter((_, i) => i !== oi),
                              correct: (question.correct || [])
                                .filter((i) => i !== oi)
                                .map((i) => (i > oi ? i - 1 : i)),
                            })
                          }
                          className="rounded p-1 text-muted-foreground hover:text-destructive"
                          title="Supprimer la proposition"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
                {question.type !== "truefalse" ? (
                  <SmallButton
                    icon={Plus}
                    variant="outline"
                    className="w-full"
                    onClick={() => setQuestion(index, { options: [...options, `Proposition ${options.length + 1}`] })}
                  >
                    Ajouter une proposition
                  </SmallButton>
                ) : null}
              </div>
            ) : (
              <TextField
                label="Réponses acceptées"
                value={question.answer || ""}
                placeholder="Paris | paris"
                hint="Séparez plusieurs réponses acceptées par une barre verticale."
                onChange={(v) => setQuestion(index, { answer: v })}
              />
            )}

            <TextField
              label="Explication"
              rows={2}
              value={question.explanation || ""}
              onChange={(v) => setQuestion(index, { explanation: v })}
            />
          </div>
        );
      })}

      <div className="px-3 py-3">
        <SmallButton
          icon={Plus}
          variant="outline"
          className="w-full"
          onClick={() => patch({ questions: [...questions, newQuestion()] })}
        >
          Ajouter une question
        </SmallButton>
      </div>
    </div>
  );
}