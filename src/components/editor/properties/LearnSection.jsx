import { useState } from "react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { createElement, uid } from "@/lib/editor/model";
import { parseStudyPairs, studyTable, studyQuiz } from "@/lib/editor/learn.js";
import { PanelSection } from "../controls";
export default function LearnSection({editor}){
 const {lang}=useLang(),L=(fr,en)=>lang==="en"?en:fr;
 const [source,setSource]=useState(""),[error,setError]=useState("");
 const insert=kind=>{
  try{
   const pairs=parseStudyPairs(source);
   const layer=editor.page.layers.find(l=>l.visible!==false&&!l.locked);
   if(!layer)throw new Error("layer");
   const W=editor.doc.settings.width,H=editor.doc.settings.height;
   if(!Number.isFinite(W)||!Number.isFinite(H)||W<100||H<100)throw new Error("format");
   const w=Math.min(W-24,700),h=Math.min(H-24,kind==="table"?Math.max(180,(pairs.length+1)*32):380);
   const el=createElement(kind,{layerId:layer.id,x:12,y:12,w,h,name:kind==="table"?L("Fiche de révision","Revision sheet"):L("Quiz de révision","Revision quiz"),...(kind==="table"?{table:studyTable(pairs,lang)}:{quiz:studyQuiz(pairs,uid,lang)})});
   editor.addElement(el);setError("");setSource("");
  }catch(e){const code=e.message;setError(code.startsWith("line:")?L("Ligne invalide : ","Invalid line: ")+code.slice(5):code==="layer"?L("Créez ou déverrouillez un calque visible.","Create or unlock a visible layer."):L("Saisissez 1 à 30 lignes valides (16 000 caractères maximum).","Enter 1 to 30 valid lines (16,000 characters maximum)."));}
 };
 return <PanelSection title={L("Learn — réviser","Learn — revision")} defaultOpen={false}>
  <p className="text-xs text-muted-foreground">{L("Écrivez une question et sa réponse par ligne. Séparez-les par deux-points (:), une barre oblique (/) ou une barre verticale (|). Learn les transforme en fiche ou quiz modifiable, sans IA.","Enter one question-answer pair per line, separated by a colon (:), slash (/) or vertical bar (|). Learn converts them to an editable sheet or quiz, without AI.")}</p>
  <textarea aria-label={L("Texte à convertir","Text to convert")} value={source} maxLength={16000} onChange={e=>{setSource(e.target.value);setError("");}} rows={5} className="w-full resize-y rounded-md border border-border bg-background p-2 text-xs" placeholder={L("Capitale de la France : Paris\nFormule de l’eau / H₂O","Capital of France: Paris\nFormula of water / H₂O")}/>
  <p className="text-[11px] text-muted-foreground">{L("Conseil : pour les fractions ou les heures, utilisez des deux-points entourés d’espaces (ex. 1/2 + 1/2 : 1).","Tip: for fractions or times, use a spaced colon (e.g. 1/2 + 1/2 : 1).")}</p>
  {error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
  <div className="flex flex-wrap gap-2">{[["table",L("Créer une fiche","Create sheet")],["quiz",L("Créer un quiz","Create quiz")]].map(([kind,label])=><button key={kind} type="button" disabled={!source.trim()} onClick={()=>insert(kind)} className="rounded border border-border px-2 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-50">{label}</button>)}</div>
  <p className="text-[10px] text-muted-foreground">{L("Ajoute un objet à la page sans effacer les autres. Vérifiez le contenu et placez-le où vous souhaitez. Aucun PDF analysé automatiquement.","Adds an object without deleting others. Review the content and position it as needed. No automatic PDF analysis.")}</p>
 </PanelSection>;
}
