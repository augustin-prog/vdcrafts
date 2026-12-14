import { useMemo } from "react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { inspectDocument } from "@/lib/editor/check.js";
import { PanelSection } from "../controls";

const labels={pageSize:["Format de page invalide","Invalid page size"],scale:["Échelle invalide","Invalid scale"],invalidPage:["Page invalide","Invalid page"],duplicatePage:["Identifiant de page dupliqué","Duplicate page ID"],invalidElement:["Élément invalide","Invalid element"],duplicateElement:["Identifiant d’objet dupliqué","Duplicate object ID"],layer:["Calque manquant","Missing layer"],geometry:["Dimensions invalides","Invalid dimensions"],outside:["Cadre hors de la page","Frame outside page"],chartLink:["Tableau source manquant","Missing source table"],emptyQuiz:["Quiz sans question","Quiz without questions"],quizQuestion:["Question à vérifier","Question needs review"],quizDestination:["Destination de quiz inexistante","Invalid quiz destination"]};
export default function CheckSection({editor}){
 const {lang}=useLang(),en=lang==="en",L=(fr,enText)=>en?enText:fr;
 const result=useMemo(()=>inspectDocument(editor.doc),[editor.doc]);
 const locate=issue=>{
  const index=editor.doc.pages.findIndex(p=>p.id===issue.pageId);
  if(index<0)return;
  editor.setPageIndex(index);
  editor.setSelection(issue.elementId?[issue.elementId]:[]);
 };
 return <PanelSection title={"Check · "+(result.issues.length||"0")+(result.limited?"+":"")} defaultOpen={false}>
  <p className="text-[11px] leading-relaxed text-muted-foreground">{L("Diagnostic du document : cadres, calques, liens de graphiques et quiz. Les alertes ne sont pas forcément des erreurs et ne modifient rien.","Document checks: frames, layers, chart links and quizzes. Warnings are not necessarily errors; nothing is changed.")}</p>
  {!result.issues.length?<p className="text-xs font-semibold text-success">{L("Aucun problème détecté par ces contrôles.","No issues detected by these checks.")}</p>:<div className="max-h-64 space-y-1 overflow-y-auto">{result.issues.map((issue,i)=><button type="button" key={i} disabled={!issue.pageId} onClick={()=>locate(issue)} className="block w-full rounded-md border border-border p-2 text-left text-xs hover:bg-muted disabled:opacity-70">
   <span className="font-semibold">{(labels[issue.code]||[issue.code,issue.code])[en?1:0]}{issue.detail? " "+issue.detail:""}</span><span className="block text-muted-foreground">{editor.doc.pages.find(p=>p.id===issue.pageId)?.name||""}{issue.elementId?" · "+(editor.doc.pages.find(p=>p.id===issue.pageId)?.elements?.find(e=>e.id===issue.elementId)?.name||L("Objet","Object")):""}</span>
  </button>)}</div>}
  {result.limited&&<p className="text-xs">{L("Affichage limité aux 200 premières alertes.","Showing the first 200 warnings.")}</p>}
  <p className="text-[10px] text-muted-foreground">{L("Ne vérifie pas la vérité scientifique, les calculs, l’orthographe ni la sécurité.","Does not verify scientific accuracy, calculations, spelling or security.")}</p>
 </PanelSection>;
}
