import {useState,useRef,useEffect} from "react";
import {useServerFn} from "@tanstack/react-start";
import {useLang} from "@/lib/i18n/LanguageContext";
import {listConnectProjects,listConnectTexts,readConnectText} from "@/lib/connect-fns";
import {validConnectSource,applyConnectText} from "@/lib/editor/connect.js";
import {PanelSection} from "../controls";

const field="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs";
const btn="rounded-md border border-border px-2 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-50";
export default function ConnectSection({editor,projectId,element}){
 const {lang}=useLang(),L=(fr,en)=>lang==="en"?en:fr;
 const listProjects=useServerFn(listConnectProjects),listTexts=useServerFn(listConnectTexts),readText=useServerFn(readConnectText);
 const [projects,setProjects]=useState(null),[skip,setSkip]=useState(0),[more,setMore]=useState(false),[sourceProject,setSourceProject]=useState(""),[entries,setEntries]=useState([]),[limited,setLimited]=useState(false),[entry,setEntry]=useState(""),[pending,setPending]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const active=useRef(true);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 const linked=validConnectSource(element.connectSource)&&element.connectSource.projectId!==projectId?element.connectSource:null;
 const targetLocked=element.locked||editor.page.layers.find(l=>l.id===element.layerId)?.locked;
 const task=async(fn)=>{
  setBusy(true);setError("");setPending(null);
  try{await fn();}catch{if(active.current)setError(L("Source inaccessible ou invalide. Votre texte n’a pas été modifié.","Source unavailable or invalid. Your text was not changed."));}
  finally{if(active.current)setBusy(false);}
 };
 const browse=offset=>task(async()=>{
  const result=await listProjects({data:{skip:offset}});
  if(active.current){setProjects(result.items.filter(p=>p.id!==projectId));setSkip(offset);setMore(result.more);setSourceProject("");setEntries([]);setEntry("");setLimited(false);}
 });
 const chooseProject=value=>{setSourceProject(value);setEntries([]);setEntry("");setLimited(false);setPending(null);if(value)task(async()=>{
  const result=await listTexts({data:{projectId:value}});
  if(active.current){setEntries(result.items);setLimited(result.limited);}
 });};
 const preview=source=>task(async()=>{
  if(!validConnectSource(source)||source.projectId===projectId)throw Error("invalid");
  const snapshot=await readText({data:source});
  if(active.current)setPending({source,snapshot});
 });
 const apply=()=>{
  if(!pending||targetLocked)return;
  try{
   const next=applyConnectText(element,pending.source,pending.snapshot);
   editor.updateElements([element.id],{text:next.text,connectSource:next.connectSource});
   setPending(null);setError("");
  }catch{setError(L("Synchronisation impossible.","Unable to synchronize."));}
 };
 const selected=entry===""?null:entries[Number(entry)];
 return <PanelSection title={"Connect — "+L("texte lié","linked text")} defaultOpen={true}>
  <p className="text-xs text-muted-foreground">{L("Reliez ce texte à un autre support enregistré de votre compte. Actualisez puis confirmez pour remplacer uniquement son texte.","Link this text to another saved project in your account. Refresh and confirm to replace its text only.")}</p>
  {linked&&<div className="flex flex-wrap gap-1"><button type="button" className={btn} disabled={busy||targetLocked} onClick={()=>preview(linked)}>{L("Actualiser la source","Refresh source")}</button><button type="button" className={btn} disabled={busy||targetLocked} onClick={()=>{editor.updateElements([element.id],{connectSource:null});setPending(null);}}>{L("Dissocier","Unlink")}</button></div>}
  <button type="button" className={btn} disabled={busy||targetLocked} onClick={()=>browse(0)}>{L("Choisir un support source","Choose source project")}</button>
  {projects&&<><label className="block text-xs">{L("Support source","Source project")}<select className={field} disabled={busy} value={sourceProject} onChange={e=>chooseProject(e.target.value)}><option value="">{L("Sélectionner","Select")}</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
  <div className="flex gap-1">{skip>0&&<button type="button" className={btn} disabled={busy} onClick={()=>browse(Math.max(0,skip-50))}>{L("Précédent","Previous")}</button>}{more&&<button type="button" className={btn} disabled={busy} onClick={()=>browse(skip+50)}>{L("Suivant","Next")}</button>}</div></>}
  {projects && !projects.length && !busy && <p className="text-xs text-muted-foreground">{L("Aucun autre support sur cette page de résultats. Créez un second support si nécessaire.","No other project on this results page. Create a second project if needed.")}</p>}
  {sourceProject && !entries.length && !busy && !error && <p className="text-xs text-muted-foreground">{L("Ce support ne contient aucun texte compatible. Ajoutez un objet Texte puis enregistrez-le.","This project has no compatible text. Add a text object and save it.")}</p>}
  {sourceProject&&<label className="block text-xs">{L("Texte source","Source text")}<select className={field} disabled={busy} value={entry} onChange={e=>{setEntry(e.target.value);setPending(null);}}><option value="">{L("Sélectionner","Select")}</option>{entries.map((item,i)=><option key={i} value={i}>{item.pageName} · {item.name} — {item.preview}</option>)}</select></label>}
  {limited&&<p className="text-xs text-muted-foreground">{L("200 premiers textes affichés.","First 200 text objects displayed.")}</p>}
  {selected&&<button type="button" className={btn} disabled={busy||targetLocked} onClick={()=>preview({projectId:sourceProject,pageId:selected.pageId,elementId:selected.elementId})}>{L("Prévisualiser la source","Preview source")}</button>}
  {busy&&<p role="status" className="text-xs">{L("Chargement…","Loading…")}</p>}
  {error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
  {pending&&<div className="space-y-2 rounded-md border border-border p-2"><p className="text-xs font-semibold">{L("Nouveau texte (remplace le texte actuel)","New text (replaces current text)")}</p><p className="max-h-32 overflow-auto whitespace-pre-wrap break-words text-xs">{pending.snapshot.text||L("(vide)","(empty)")}</p><button type="button" disabled={targetLocked} className="rounded-md bg-primary px-2 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50" onClick={apply}>{L("Appliquer et lier","Apply and link")}</button> <button type="button" className={btn} onClick={()=>setPending(null)}>{L("Annuler","Cancel")}</button></div>}
  <p className="text-[10px] leading-relaxed text-muted-foreground">{L("Pas de synchronisation automatique. Seul le texte est copié, pas le style. Une copie déjà enregistrée reste visible même si la source est supprimée. Le texte peut être publié avec votre support, mais pas la référence privée.","No automatic sync. Text only, not styling. Saved copies remain visible if the source is removed. Text can be published with your project, but not the private source reference.")}</p>
 </PanelSection>;
}
