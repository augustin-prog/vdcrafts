import { useEffect,useRef,useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { uid } from "@/lib/editor/model";
import { componentSnapshot,componentCopies } from "@/lib/editor/personalComponents";
import { listPersonalComponents,savePersonalComponent,readPersonalComponent,deletePersonalComponent } from "@/lib/personal-component-fns";
import { toast } from "sonner";
import { BookmarkPlus,Plus,Trash2 } from "lucide-react";
const button="inline-flex items-center justify-center gap-1 rounded-md border border-border px-2 py-2 text-[11px] font-semibold hover:bg-accent disabled:opacity-50";
export default function PersonalComponentsPanel({editor}){
 const {isAuthenticated,user}=useAuth();
 const {lang}=useLang(),L=(a,b)=>lang==="en"?b:a;
 if(!isAuthenticated||!user?.id)return <p className="p-3 text-xs text-muted-foreground">{L("Connectez-vous pour réutiliser vos composants dans tous vos supports.","Sign in to reuse components in all your projects.")}</p>;
 return <Library key={user.id} editor={editor}/>;
}
function Library({editor}){
 const {lang}=useLang(),L=(a,b)=>lang==="en"?b:a;
 const list=useServerFn(listPersonalComponents),save=useServerFn(savePersonalComponent),read=useServerFn(readPersonalComponent),remove=useServerFn(deletePersonalComponent);
 const [items,setItems]=useState([]),[title,T]=useState(""),[query,Q]=useState(""),[busy,B]=useState(false),[error,E]=useState(false);
 const latest=useRef(editor);latest.current=editor;
 const alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const selected=new Set(editor.selection),page=editor.page;
 const elements=page.layers.flatMap(layer=>page.elements.filter(el=>el.layerId===layer.id&&selected.has(el.id))).concat(page.elements.filter(el=>!page.layers.some(l=>l.id===el.layerId)&&selected.has(el.id)));
 const refresh=async()=>{try{setItems(await list());E(false);}catch{E(true);}};
 useEffect(()=>{let active=true;list().then(r=>{if(active)setItems(r);}).catch(()=>{if(active)E(true);});return()=>{active=false;};},[list]);
 const act=async fn=>{B(true);try{await fn();}catch(e){toast.error(e?.message||L("Action impossible","Action failed"));}finally{B(false);}};
 return <div className="space-y-3 py-3"><p className="text-xs text-muted-foreground">{L("Sélectionnez un ou plusieurs objets sur la page, puis enregistrez une copie privée. Elle sera disponible dans vos autres projets.","Select one or more objects, then save a private copy. It will be available in other projects.")}</p>
 <div className="space-y-2 rounded-lg border border-border bg-card p-2"><p className="text-xs font-semibold">{elements.length} {L("objet(s) sélectionné(s)","selected object(s)")}</p><label className="block text-xs">{L("Nom du composant","Component name")}<input value={title} onChange={e=>T(e.target.value)} maxLength={100} className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5" placeholder={L("Ma légende, mon schéma…","My legend, my diagram…")}/></label>
 <button type="button" className={button+" w-full bg-primary text-primary-foreground"} disabled={busy||!elements.length||!title.trim()} onClick={()=>act(async()=>{const copy=componentSnapshot(elements);await save({data:{title:title.trim(),elements:copy.elements}});T("");await refresh();toast.success(L("Composant enregistré","Component saved"));})}><BookmarkPlus className="h-4 w-4"/>{L("Enregistrer la sélection","Save selection")}</button>
 <p className="text-[10px] text-muted-foreground">{L("50 composants maximum, 100 ko et 50 objets par composant. Images, fonds de carte, liens et interactions entre supports ne sont pas inclus ; les animations sont retirées des copies.","Up to 50 components, 100 KB and 50 objects per component. Images, maps, links and cross-project interactions are not included; animations are removed from copies.")}</p></div>
 <input aria-label={L("Rechercher un composant","Search a component")} placeholder={L("Rechercher…","Search…")} value={query} onChange={e=>Q(e.target.value)} className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs"/>
 {error&&<p className="text-xs text-destructive">{L("Bibliothèque indisponible.","Library unavailable.")} <button type="button" onClick={refresh} className="underline">{L("Réessayer","Retry")}</button></p>}
 <p className="text-xs font-semibold">{items.length}/50 {L("composants privés","private components")}</p>
 {items.filter(i=>i.title.toLowerCase().includes(query.toLowerCase())).map(item=><div key={item.id} className="space-y-2 rounded-lg border border-border p-2"><p className="break-words text-xs font-semibold">{item.title}</p><p className="text-[10px] text-muted-foreground">{item.objectCount} {L("objets","objects")}</p><div className="flex gap-1"><button type="button" disabled={busy} className={button+" flex-1"} onClick={()=>act(async()=>{const data=await read({data:{id:item.id}});if(!alive.current||latest.current.page.id!==page.id)throw Error(L("La page a changé. Réessayez.","The page changed. Try again."));const current=latest.current;const layer=[...current.page.layers].reverse().find(l=>!l.locked&&l.visible!==false);if(!layer)throw Error(L("Aucun calque visible déverrouillé.","No visible unlocked layer."));const copies=componentCopies(data,{layerId:layer.id,width:current.doc.settings.width,height:current.doc.settings.height,uid});current.addElements(copies);toast.success(L("Composant inséré","Component inserted"));})}><Plus className="h-3 w-3"/>{L("Insérer","Insert")}</button><button type="button" disabled={busy} className={button} aria-label={L("Supprimer le composant","Delete component")} onClick={()=>{if(window.confirm(L("Supprimer cette copie de la bibliothèque ? Les projets ne seront pas modifiés.","Delete this library copy? Projects will not be changed.")))act(async()=>{await remove({data:{id:item.id}});await refresh();});}}><Trash2 className="h-3 w-3"/></button></div></div>)}
 </div>;
}
