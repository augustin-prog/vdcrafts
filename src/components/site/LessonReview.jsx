import { useState } from "react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { VIDEO_LESSONS } from "@/lib/videoLessons";
import { TOPIC_QUIZZES } from "@/lib/videoLessonQuiz";
import { REVIEW_CHALLENGES, PHYSICS_REVIEW } from "@/lib/learningReview";
const tf=[["Vrai","True"],["Faux","False"]];
function bank(slug){
 const facts=VIDEO_LESSONS.find(x=>x[0]===slug);
 const basic=facts?(TOPIC_QUIZZES[slug]||[]).map(q=>({question:q.slice(0,2),options:tf,correct:q[2]?0:1,explanation:[facts[5][q[3]],facts[6][q[3]]]})):(PHYSICS_REVIEW[slug]||[]).map(q=>({question:q.slice(0,2),options:tf,correct:q[2]?0:1,explanation:q.slice(3,5)}));
 const c=REVIEW_CHALLENGES[slug];
 return c?[...basic,{question:c[0],options:c[1],correct:c[2],explanation:c[3]}]:basic;
}
export default function LessonReview({slug}){
 const {lang}=useLang(),en=lang==="en",ix=en?1:0,L=(a,b)=>en?b:a;
 const questions=bank(slug);
 const [mode,M]=useState("game"),[round,R]=useState(()=>questions.map((_,i)=>i)),[pos,P]=useState(0),[choice,C]=useState(null),[results,A]=useState([]),[revealed,F]=useState(false),[finished,D]=useState(false);
 const restart=(indices=questions.map((_,i)=>i))=>{R(indices);P(0);C(null);A([]);F(false);D(false);};
 if(!questions.length)return null;
 const q=questions[round[pos]];
 const score=results.filter(a=>a.correct).length;
 let streak=0;for(let i=results.length-1;i>=0&&results[i].correct;i--)streak++;
 const wrong=results.filter(a=>!a.correct).map(a=>a.index);
 const btn="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-accent disabled:opacity-50";
 const answer=i=>{if(choice!==null||finished)return;C(i);A(a=>[...a,{index:round[pos],answer:i,correct:i===q.correct}]);};
 const next=()=>{if(pos+1>=round.length){D(true);return;}P(pos+1);C(null);F(false);};
 return <section className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
 <div><p className="text-xs font-semibold text-primary">{L("À vous de jouer","Your turn")}</p><h2 className="mt-1 text-xl font-bold">{L("Réviser en jouant","Play and review")}</h2><p className="mt-1 text-sm text-muted-foreground">{L("Six questions, dont un défi d’application. Sans limite de temps.","Six questions, including an applied challenge. No time limit.")}</p></div>
 <div className="flex flex-wrap gap-2">{[["game",L("Défi quiz","Quiz challenge")],["cards",L("Cartes mémo","Flashcards")]].map(([v,label])=><button type="button" key={v} aria-pressed={mode===v} onClick={()=>{M(v);restart();}} className={btn+(mode===v?" border-primary bg-primary/10 text-primary":"")}>{label}</button>)}</div>
 {finished?<div className="rounded-xl border border-border bg-background p-4">
 <h3 className="text-lg font-bold">{mode==="game"?L("Défi terminé !","Challenge complete!"):L("Cartes terminées !","Cards complete!")}</h3>
 {mode==="game"&&<><p className="mt-2 text-3xl font-bold text-primary">{score}/{round.length} <span className="text-base">· {score*100} {L("points","points")}</span></p><p className="mt-2 text-sm">{wrong.length?L("Rejouez vos erreurs pour mieux retenir.","Replay mistakes to remember better."):L("Toutes les réponses sont correctes !","Every answer is correct!")}</p>
 <div className="mt-4 space-y-2">{results.map(r=><details key={r.index} className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-sm font-semibold">{r.correct?"✓":"×"} {questions[r.index].question[ix]}</summary><p className="mt-2 text-sm">{L("Bonne réponse : ","Correct answer: ")}{questions[r.index].options[questions[r.index].correct][ix]}. {questions[r.index].explanation[ix]}</p></details>)}</div></>}
 <div className="mt-4 flex flex-wrap gap-2"><button type="button" className={btn} onClick={()=>restart()}>{L("Tout rejouer","Play again")}</button>{mode==="game"&&wrong.length>0&&<button type="button" className={btn+" bg-primary text-primary-foreground"} onClick={()=>restart(wrong)}>{L("Rejouer les erreurs","Replay mistakes")} ({wrong.length})</button>}</div>
 </div>:<><div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold"><span>{pos+1}/{round.length}</span>{mode==="game"&&<span>{score*100} {L("points","points")} · {L("Série","Streak")} {streak}</span>}</div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none" style={{width:100*(pos+(mode==="game"&&choice!==null?1:0))/round.length+"%"}}/></div>
 <div className="rounded-xl border border-border bg-background p-4 sm:p-5"><p className="text-xs font-semibold text-primary">{q.options.length===3?L("Défi d’application","Applied challenge"):L("Vrai ou faux ?","True or false?")}</p><h3 className="mt-3 text-lg font-bold leading-relaxed">{q.question[ix]}</h3>
 {mode==="cards"?<>{revealed?<div className="mt-4 rounded-xl border border-border p-4"><strong>{q.options[q.correct][ix]}</strong><p className="mt-2 text-sm">{q.explanation[ix]}</p></div>:<button type="button" className={btn+" mt-4 w-full"} onClick={()=>F(true)}>{L("Retourner la carte","Flip the card")}</button>}</>:<div className="mt-4 grid gap-2">{q.options.map((o,i)=><button type="button" key={i} disabled={choice!==null} onClick={()=>answer(i)} className={"rounded-xl border p-3 text-left text-sm font-semibold "+(choice!==null&&i===q.correct?"border-green-600 bg-green-500/10":choice===i?"border-red-500 bg-red-500/10":"border-border hover:bg-accent")}>{o[ix]}{choice!==null&&i===q.correct?" ✓":choice===i?" ×":""}</button>)}</div>}
 {mode==="game"&&choice!==null&&<div role="status" className="mt-4 text-sm"><strong>{choice===q.correct?L("Bonne réponse ! +100 points","Correct! +100 points"):L("Pas encore, voici pourquoi :","Not yet, here’s why:")}</strong><p className="mt-1">{q.explanation[ix]}</p></div>}
 {(mode==="cards"?revealed:choice!==null)&&<button type="button" className={btn+" mt-4 bg-primary text-primary-foreground"} onClick={next}>{pos+1===round.length?L("Voir le résultat","See result"):L("Question suivante","Next question")}</button>}</div></>}
 <p className="text-xs text-muted-foreground">{L("Les points sont propres à cette partie, sans achat ni classement public.","Points belong to this session, without purchases or public leaderboard.")}</p></section>;
}
