import { Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n/LanguageContext";
import { VIDEO_LESSONS } from "@/lib/videoLessons";

export default function TopicLesson({slug}){
 const {lang}=useLang(),en=lang==="en",L=(a,b)=>en?b:a;
 const entry=VIDEO_LESSONS.find(x=>x[0]===slug);
 if(!entry)return null;
 const facts=entry[en?6:5],title=entry[en?4:3],challenge=entry[en?8:7];
 const download=()=>{const blob=new Blob([title+"\n\n"+facts.map((f,i)=>(i+1)+". "+f).join("\n")+"\n\n"+challenge],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=slug+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const btn="rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-accent";
 return <section className="space-y-5">
 <div className="rounded-2xl border border-border bg-card p-5"><h2 className="text-xl font-bold">{L("Comprendre et retenir","Understand and remember")}</h2><ol className="mt-4 space-y-3">{facts.map((f,i)=><li key={f} className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i+1}</span><p className="text-sm leading-relaxed">{f}</p></li>)}</ol><button type="button" className={btn+" mt-4"} onClick={download}>{L("Télécharger la fiche de révision (.txt)","Download revision sheet (.txt)")}</button></div>
 <div className="rounded-2xl border border-border bg-card p-5"><h2 className="text-xl font-bold">{L("Défi pratique","Practical challenge")}</h2><p className="mt-3">{challenge}</p><Link to="/demo" search={{template:entry[2]}} className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-primary-foreground">{L("Essayer dans l’éditeur","Try in the editor")}</Link></div>
 </section>;
}
