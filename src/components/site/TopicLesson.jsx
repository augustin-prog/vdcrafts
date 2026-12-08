import { TOPIC_QUIZZES } from "@/lib/videoLessonQuiz";
import { useEffect,useState } from "react";
import { Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n/LanguageContext";
import { VIDEO_LESSONS } from "@/lib/videoLessons";
export default function TopicLesson({slug}){
 const {lang}=useLang(),en=lang==="en",L=(a,b)=>en?b:a;
 const entry=VIDEO_LESSONS.find(x=>x[0]===slug);
 const facts=entry[en?6:5],title=entry[en?4:3],challenge=entry[en?8:7];
 const [step,S]=useState(0),[play,P]=useState(false),[answers,A]=useState({}),[done,D]=useState(false);
 const [review,R]=useState(false);
 useEffect(()=>{if(!play)return;if(step===4){P(false);return;}const timer=setTimeout(()=>S(s=>s+1),9000);return()=>clearTimeout(timer);},[step,play]);
 const questions=TOPIC_QUIZZES[slug];
 const score=questions.filter((q,i)=>answers[i]===q[2]).length;
 const download=()=>{const blob=new Blob([title+"\n\n"+facts.map((f,i)=>(i+1)+". "+f).join("\n")+"\n\n"+challenge],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=slug+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const btn="rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-accent disabled:opacity-40";
 return <section className="space-y-5">
 <div className="rounded-2xl border border-border bg-card p-5"><div className="flex items-center justify-between gap-2"><strong>{L("Comprendre en 5 étapes","Understand in 5 steps")} · {step+1}/5</strong><button className={btn} onClick={()=>{if(step===4&&!play)S(0);P(!play);}}>{play?L("Pause","Pause"):L("Lecture automatique","Autoplay")}</button></div>
 <div className="mt-4 grid grid-cols-5 gap-2">{facts.map((_,i)=><button key={i} aria-label={L("Étape","Step")+" "+(i+1)} aria-current={step===i?"step":undefined} className={"h-3 rounded-full "+(i<=step?"bg-primary":"bg-muted")} onClick={()=>{P(false);S(i);}}/>)}</div>
 <div className="mt-5 min-h-40 rounded-xl border border-border bg-background p-5 flex flex-col justify-center" key={step}><span className="text-sm text-primary font-bold">{L("Idée essentielle","Key idea")} {step+1}</span><p className="mt-3 text-xl font-semibold leading-relaxed">{facts[step]}</p></div>
 <div className="mt-4 flex justify-between"><button className={btn} disabled={step===0} onClick={()=>{P(false);S(step-1);}}>{L("Précédent","Previous")}</button><button className={btn} onClick={()=>{P(false);S((step+1)%5);}}>{step===4?L("Recommencer","Restart"):L("Suivant","Next")}</button></div></div>
 <div className="rounded-2xl border border-border bg-card p-5"><h2 className="text-xl font-bold">{L("Fiche de révision","Revision sheet")}</h2><ol className="mt-3 list-decimal space-y-2 pl-5">{facts.map(f=><li key={f}>{f}</li>)}</ol><button className={btn+" mt-4"} onClick={download}>{L("Télécharger la fiche (.txt)","Download sheet (.txt)")}</button></div>
 <div className="rounded-2xl border border-border bg-card p-5"><h2 className="text-xl font-bold">{L("Défi pratique","Practical challenge")}</h2><p className="mt-3">{challenge}</p><Link to="/demo" search={{template:entry[2]}} className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-primary-foreground">{L("Essayer dans l’éditeur","Try in the editor")}</Link></div>
 <div className="rounded-2xl border border-border bg-card p-5"><h2 className="text-xl font-bold">{L("Vérifiez vos connaissances","Check your knowledge")}</h2><p className="mt-2 text-sm text-muted-foreground">{L("Vrai ou faux ?","True or false?")} · {Object.keys(answers).length}/{questions.length}</p>
 {questions.map((q,i)=>!review||answers[i]!==q[2]?<fieldset key={i} disabled={done} className="mt-5"><legend className="font-semibold">{i+1}. {q[en?1:0]}</legend><div className="mt-2 grid grid-cols-2 gap-2">{[true,false].map(v=><label key={String(v)} className={"rounded-lg border p-3 flex gap-2 items-center "+(done&&v===q[2]?"border-green-600":done&&answers[i]===v?"border-red-500":answers[i]===v?"border-primary":"border-border")}><input type="radio" name={slug+"-q"+i} checked={answers[i]===v} onChange={()=>A(a=>({...a,[i]:v}))}/>{v?L("Vrai","True"):L("Faux","False")}</label>)}</div>{done&&<p className="mt-2 text-sm">{answers[i]===q[2]?L("Correct !","Correct!"):L("À revoir.","Review this.")} {facts[q[3]]}</p>}</fieldset>:null)}
 {done?<div className="mt-4 space-y-2"><p role="status" className="text-xl font-bold">{score}/{questions.length}</p><button className={btn} onClick={()=>R(!review)}>{review?L("Toutes les réponses","All answers"):L("Voir les erreurs","Review mistakes")}</button> <button className={btn} onClick={()=>{A({});D(false);R(false);}}>{L("Recommencer","Retry")}</button></div>:<button className={btn+" mt-4"} disabled={Object.keys(answers).length!==questions.length} onClick={()=>D(true)}>{L("Corriger","Check")}</button>}</div>
 </section>;
}
