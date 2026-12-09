import { LEARNING_SOURCES } from "@/lib/learningSources";
import LessonMotion from "./LessonMotion";
import LessonReview from "./LessonReview";
import { useEffect,useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { GUIDES } from "@/lib/guides";
import { saveLearningProgress } from "@/lib/learning-fns";
export default function LearningExtras({guide,children}){
 const {lang,tx}=useLang(),en=lang==="en",L=(a,b)=>en?b:a;
 const {isAuthenticated,user}=useAuth(),save=useServerFn(saveLearningProgress);
 const [status,setStatus]=useState("");
 useEffect(()=>{let alive=true;setStatus("");if(isAuthenticated)save({data:{slug:guide.slug,visited:true}}).then(()=>{if(alive)setStatus("saved");}).catch(()=>{if(alive)setStatus("error");});return()=>{alive=false;};},[isAuthenticated,user?.id,guide.slug,save]);
 const related=GUIDES.filter(g=>g.lesson&&g.slug!==guide.slug).sort((a,b)=>Number(b.category?.fr===guide.category?.fr)-Number(a.category?.fr===guide.category?.fr)).slice(0,3);
 return <div className="space-y-6"><p className="text-xs text-muted-foreground">{L("Cours gratuit · sans abonnement","Free lesson · no subscription")}{status==="saved"?" · "+L("Consultation enregistrée","Visit saved"):status==="error"?" · "+L("Synchronisation indisponible","Sync unavailable"):""}</p><LessonMotion key={guide.slug} slug={guide.slug}/>{children}<LessonReview key={guide.slug} slug={guide.slug}/>{LEARNING_SOURCES[guide.slug]?.length>0&&<section className="rounded-xl border border-border bg-card p-4"><h2 className="font-bold">{L("Sources et approfondissement","Sources and further reading")}</h2><ul className="mt-2 space-y-2 text-sm">{LEARNING_SOURCES[guide.slug].map(([label,url])=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{label}</a></li>)}</ul><p className="mt-2 text-xs text-muted-foreground">{L("Les animations simplifient les phénomènes ; consultez les hypothèses du cours.","Animations simplify phenomena; see the course assumptions.")}</p></section>}<section className="rounded-xl border border-border bg-card p-4"><h2 className="text-lg font-bold">{L("Poursuivre votre apprentissage","Continue learning")}</h2><div className="mt-3 grid gap-2">{related.map(g=><Link key={g.slug} to="/guides/$slug" params={{slug:g.slug}} className="rounded-lg border border-border p-3 text-sm font-semibold text-primary hover:bg-accent">{tx(g.title)} →</Link>)}</div></section></div>;
}
