import { useEffect,useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { GUIDES } from "@/lib/guides";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { getLearningProgress,saveLearningProgress } from "@/lib/learning-fns";
const META={lens:["physics","high","intermediate"],dispersion:["physics","high","beginner"],fall:["physics","high","intermediate"]};
const labels={geography:["Géographie","Geography"],design:["Création visuelle","Visual design"],astronomy:["Astronomie","Astronomy"],math:["Mathématiques","Mathematics"],biology:["SVT","Biology"],technology:["Technologie","Technology"],economics:["Économie","Economics"],history:["Histoire","History"],general:["Tout public","General audience"],physics:["Physique","Physics"],high:["Lycée","High school"],beginner:["Découverte","Introductory"],intermediate:["Intermédiaire","Intermediate"],other:["Autre","Other"]};
export default function LearningCatalog(){
 const {lang,tx}=useLang(),en=lang==="en",L=(a,b)=>en?b:a;
 const {isAuthenticated,user}=useAuth();
 const get=useServerFn(getLearningProgress),save=useServerFn(saveLearningProgress);
 const [query,Q]=useState(""),[subject,S]=useState("all"),[level,V]=useState("all"),[difficulty,D]=useState("all"),[favorites,F]=useState(false),[data,setData]=useState([]),[error,E]=useState(""),[busy,B]=useState(false);
 useEffect(()=>{let active=true;setData([]);E("");F(false);if(isAuthenticated)get().then(r=>{if(active)setData(r);}).catch(()=>{if(active)E("load");});return()=>{active=false;};},[get,isAuthenticated,user?.id]);
 const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const tag=k=>labels[k]?.[en?1:0]||k;
 const lessons=GUIDES.filter(g=>g.lesson);
 const filters=[...new Set(lessons.map(g=>(META[g.lesson]||[g.subject||"other",g.schoolLevel||"other",g.difficulty||"other"])[0]))];
 const visible=lessons.filter(g=>{const m=META[g.lesson]||[g.subject||"other",g.schoolLevel||"other",g.difficulty||"other"];return (subject==="all"||subject===m[0])&&(level==="all"||level===m[1])&&(difficulty==="all"||difficulty===m[2])&&(!favorites||data.some(p=>p.slug===g.slug&&p.favorite))&&norm([g.title.fr,g.title.en,g.intro.fr,g.intro.en,g.category?.fr,g.category?.en,g.slug].join(" ")).includes(norm(query));});
 const toggle=async slug=>{B(true);E("");const favorite=!data.some(p=>p.slug===slug&&p.favorite);try{await save({data:{slug,favorite}});setData(prev=>[...prev.filter(p=>p.slug!==slug),{...prev.find(p=>p.slug===slug),slug,favorite}]);}catch{E("save");}finally{B(false);}};
 return <div className="space-y-4"><h2 className="text-2xl font-bold">{L("Cours et tutoriels gratuits","Free lessons and tutorials")}</h2><p className="text-sm text-muted-foreground">{L("Découvrez, expérimentez et créez à votre rythme.","Discover, experiment and create at your own pace.")}</p>
 <input aria-label={L("Rechercher un cours","Search lessons")} placeholder={L("Rechercher un sujet…","Search a topic…")} value={query} onChange={e=>Q(e.target.value)} className="w-full rounded-xl border border-border bg-background p-3"/>
 <div className="flex flex-wrap gap-2">{[[subject,S,filters,L("Matière","Subject")],[level,V,["high","general","other"],L("Niveau scolaire","School level")],[difficulty,D,["beginner","intermediate","other"],L("Difficulté","Difficulty")]].map(([value,set,options,label])=><select key={label} aria-label={label} value={value} onChange={e=>set(e.target.value)} className="rounded-lg border border-border bg-background p-2 text-sm"><option value="all">{label} — {L("Tous","All")}</option>{options.map(k=><option key={k} value={k}>{tag(k)}</option>)}</select>)}{isAuthenticated&&<button type="button" aria-pressed={favorites} onClick={()=>F(!favorites)} className="rounded-lg border border-border p-2 text-sm">{favorites?"★":"☆"} {L("Mes favoris","My favorites")}</button>}</div>
 {error&&<p role="status" className="text-sm text-destructive">{L("Synchronisation du compte indisponible. Les cours restent accessibles.","Account sync unavailable. Lessons remain accessible.")}</p>}
 <p className="text-xs text-muted-foreground">{visible.length} {L("cours","lessons")}</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visible.map(g=>{const m=META[g.lesson]||[g.subject||"other",g.schoolLevel||"other",g.difficulty||"other"],p=data.find(a=>a.slug===g.slug);return <article key={g.slug} className="rounded-xl border border-border bg-card p-4"><div className="flex justify-between gap-2"><p className="text-xs text-primary">{m.map(tag).join(" · ")}</p>{isAuthenticated&&<button type="button" disabled={busy} aria-label={L("Modifier le favori","Toggle favorite")} aria-pressed={!!p?.favorite} onClick={()=>toggle(g.slug)}>{p?.favorite?"★":"☆"}</button>}</div><h3 className="mt-2 font-bold">{tx(g.title)}</h3><p className="mt-2 text-sm text-muted-foreground">{tx(g.intro)}</p><p className="mt-2 text-xs">{p?.visited?L("Déjà consulté","Previously viewed"):""}</p><Link to="/guides/$slug" params={{slug:g.slug}} className="mt-3 inline-block font-semibold text-primary">{L("Ouvrir le cours","Open lesson")} →</Link></article>;})}</div>{!visible.length&&<p>{L("Aucun résultat.","No results.")}</p>}</div>;
}
