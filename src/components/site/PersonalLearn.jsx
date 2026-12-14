import { useState } from "react";
import { BookOpen, ChevronDown, ClipboardList, GraduationCap } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { parseStudyPairs, studyQuiz } from "@/lib/editor/learn.js";
import QuizPlayer from "@/components/editor/quiz/QuizPlayer";

export default function PersonalLearn() {
 const {lang}=useLang(),L=(fr,en)=>lang==="en"?en:fr;
 const [source,setSource]=useState(""),[result,setResult]=useState(null),[error,setError]=useState(""),[revision,setRevision]=useState(0);
 const generate=kind=>{
  try {
   const pairs=parseStudyPairs(source);
   let index=0;
   setResult({kind,pairs,quiz:kind==="quiz"?studyQuiz(pairs,()=>String(++index),lang):null});
   setRevision(n=>n+1);setError("");
  } catch(e) {
   setResult(null);
   const code=e.message||"";
   setError(code.startsWith("line:")?L("Ligne à corriger : ","Line to correct: ")+code.slice(5)+L(". Séparez la question et la réponse par : ou /."," . Separate the question and answer with : or /."):L("Saisissez 1 à 30 lignes (16 000 caractères maximum).","Enter 1 to 30 lines (16,000 characters maximum)."));
  }
 };
 return <details className="group rounded-xl border border-border bg-card">
  <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
   <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><BookOpen className="h-5 w-5" aria-hidden="true"/></span>
   <span className="min-w-0 flex-1"><span className="block text-lg font-bold">{L("Learn — Mes révisions","Learn — My revision")}</span><span className="block text-sm text-muted-foreground">{L("Créez une fiche ou un quiz à partir de vos propres notes.","Create a revision sheet or quiz from your own notes.")}</span></span>
   <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground motion-safe:transition-transform group-open:rotate-180" aria-hidden="true"/>
  </summary>
  <div className="space-y-4 border-t border-border p-4 sm:p-5">
   <p className="text-sm text-muted-foreground">{L("Une question et sa réponse par ligne. Séparez-les par : ou / (la barre | fonctionne aussi).","One question and answer per line. Separate them with : or / (| also works).")}</p>
   <label className="block space-y-2 text-sm font-medium">{L("Mes questions et réponses","My questions and answers")}
    <textarea rows={5} value={source} maxLength={16000} onChange={e=>{setSource(e.target.value);setError("");setResult(null);}} placeholder={L("Capitale de la France : Paris\nFormule de l’eau / H₂O","Capital of France: Paris\nFormula of water / H₂O")} className="block w-full resize-y rounded-lg border border-border bg-background p-3 text-sm font-normal text-foreground focus-visible:ring-2 focus-visible:ring-ring"/>
   </label>
   {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
   <div className="flex flex-wrap gap-2">
    <button type="button" disabled={!source.trim()} onClick={()=>generate("sheet")} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-accent disabled:opacity-50"><ClipboardList className="h-4 w-4"/>{L("Créer une fiche","Create sheet")}</button>
    <button type="button" disabled={!source.trim()} onClick={()=>generate("quiz")} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"><GraduationCap className="h-4 w-4"/>{L("Créer un quiz","Create quiz")}</button>
   </div>
   {result?.kind==="sheet"&&<section aria-label={L("Fiche de révision","Revision sheet")} className="rounded-lg border border-border">
    <h3 className="border-b border-border p-3 font-bold">{L("Fiche de révision","Revision sheet")} · {result.pairs.length}</h3>
    <dl className="divide-y divide-border">{result.pairs.map((pair,i)=><div key={i} className="grid gap-1 p-3 sm:grid-cols-2 sm:gap-4"><dt className="break-words text-sm font-semibold">{pair.question}</dt><dd className="break-words text-sm">{pair.answer}</dd></div>)}</dl>
   </section>}
   {result?.kind==="quiz"&&<div className="h-[min(60vh,480px)] min-h-[280px]"><QuizPlayer key={revision} quiz={result.quiz}/></div>}
   <p className="text-xs text-muted-foreground">{L("Gratuit, sans IA ni compte. Vos notes et résultats restent dans cette page et ne sont pas sauvegardés automatiquement. Pour les fractions ou les heures, utilisez des deux-points entourés d’espaces.","Free, no AI or account required. Your notes and results stay on this page and are not saved automatically. For fractions or times, use a spaced colon.")}</p>
  </div>
 </details>;
}
