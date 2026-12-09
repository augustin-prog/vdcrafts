import { useEffect, useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, RotateCcw, CheckCircle2, Play, Pause } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { computeLens } from "@/lib/editor/simulations";

const STEPS = [
  ["Observer", "Observe", "Un objet lumineux est placé devant une lentille convergente. O est le centre optique ; F et F′ sont les foyers, à 10 cm de O.", "An object is placed in front of a converging lens. O is the optical centre; F and F′ are the focal points, 10 cm from O."],
  ["Premier rayon", "First ray", "Un rayon parallèle à l’axe optique ressort en passant par le foyer image F′.", "A ray parallel to the optical axis emerges through the image focal point F′."],
  ["Construire les rayons", "Construct the rays", "Le rayon passant par O n’est pas dévié. Un rayon passant par F (ou dont le prolongement passe par F) ressort parallèle à l’axe, sauf lorsque l’objet est au foyer.", "A ray through O is undeviated. A ray passing through F (or whose extension passes through F) emerges parallel to the axis, except when the object is at the focal point."],
  ["Comprendre l’image", "Understand the image", "Lorsque l’objet est au-delà de F, les rayons émergents se croisent sous l’axe : l’image est réelle et renversée. Un appareil photo peut former cette image sur son capteur.", "When the object is beyond F, emerging rays cross below the axis: the image is real and inverted. A camera can form this image on its sensor."],
  ["Expérimenter", "Experiment", "Rapprochez l’objet de la lentille. Au foyer, les rayons émergents sont parallèles. Entre F et O, leurs prolongements se croisent du côté de l’objet : l’image est virtuelle et droite, comme avec une loupe.", "Move the object towards the lens. At the focal point, emerging rays are parallel. Between F and O, their backward extensions meet on the object side: the image is virtual and upright, as with a magnifying glass."],
];

function OpticsDiagram({ distance, step, en }) {
  const clip = useId();
  const result = computeLens({ focal: 10, distance, height: 1 });
  const image = result.v;
  const extent = Math.max(40, distance + 5, Math.abs(image || 0) + 5);
  const scale = 258 / extent;
  const X = x => 300 + x * scale;
  const Y = y => 135 - y * scale;
  const end = extent;
  const h3 = distance === 10 ? null : 10 / (10-distance);
  const ray = (points, color, dashed = false) => <polyline points={points.map(([x,y])=>X(x)+","+Y(y)).join(" ")} fill="none" stroke={color} strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dashed ? "6 5" : undefined} vectorEffect="non-scaling-stroke" />;
  const arrow = (x,h,color,label) => {
    const tip = Y(h), base = Y(0), px = X(x), dir = h > 0 ? 1 : -1;
    return <g><line x1={px} x2={px} y1={base} y2={tip} stroke={color} strokeWidth="3" /><path d={"M"+px+" "+tip+" l-6 "+(9*dir)+" h12 Z"} fill={color}/><text x={px} y={h>0 ? tip-9 : tip+18} fill={color} fontSize="12" fontWeight="700" textAnchor="middle">{label}</text></g>;
  };
  return <svg viewBox="0 0 600 270" className="block h-auto w-full" role="img" aria-label={en ? "Ray diagram of a converging lens" : "Construction des rayons d’une lentille convergente"}>
    <defs><clipPath id={clip}><rect x="14" y="12" width="572" height="246"/></clipPath></defs>
    <rect x="1" y="1" width="598" height="268" rx="12" fill="#ffffff" stroke="#dbe4ef"/>
    <line x1="20" y1="135" x2="580" y2="135" stroke="#94a3b8" strokeDasharray="4 4"/>
    <path d="M300 24 Q320 135 300 246 Q280 135 300 24" fill="#12cbe8" fillOpacity=".15" stroke="#0891b2" strokeWidth="2"/>
    {[-10,0,10].map((x,i)=><g key={x}><circle cx={X(x)} cy="135" r="3" fill="#334155"/><text x={X(x)} y="151" fontSize="12" textAnchor="middle" fill="#334155">{["F","O","F′"][i]}</text></g>)}
    <g clipPath={"url(#"+clip+")"}>
      {step>=1 && ray([[-distance,1],[0,1],[end,1-end/10]],"#d97706")}
      {step>=2 && ray([[-distance,1],[0,0],[end,-end/distance]],"#2563eb")}
      {step>=2 && h3!==null && ray([[-distance,1],[0,h3],[end,h3]],"#9333ea")}
      {step>=3 && image!==null && !result.real && <>
        {ray([[0,1],[image,result.imageHeight]],"#d97706",true)}
        {ray([[0,0],[image,result.imageHeight]],"#2563eb",true)}
      </>}
      {arrow(-distance,1,"#c2410c",en?"Object":"Objet")}
      {step>=3 && image!==null && arrow(image,result.imageHeight,"#15803d",en?"Image":"Image")}
    </g>
    {step>=3 && result.infinite && <text x="445" y="38" fontSize="12" textAnchor="middle" fill="#334155">{en?"No finite image":"Pas d’image à distance finie"}</text>}
  </svg>;
}

export default function LensLesson() {
  const { lang } = useLang();
  const en = lang === "en";
  const L = (fr,english) => en ? english : fr;
  const [step,setStep] = useState(0);
  const [distance,setDistance] = useState(30);
  const [answers,setAnswers] = useState({});
  const [playing,setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (step === STEPS.length-1) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setStep(s => Math.min(STEPS.length-1,s+1)), 6500);
    return () => window.clearTimeout(timer);
  },[playing,step]);
  const result = computeLens({ focal: 10, distance, height: 1 });
  const format = n => new Intl.NumberFormat(en?"en":"fr",{ maximumFractionDigits:2 }).format(n);
  const questions = [
    { q:L("À 30 cm d’une lentille de focale 10 cm, comment est l’image ?","At 30 cm from a lens with a 10 cm focal length, what is the image like?"), options:[L("Réelle et renversée","Real and inverted"),L("Virtuelle et droite","Virtual and upright"),L("Toujours de même taille","Always the same size")], correct:0, explanation:L("L’objet est au-delà du foyer. Les rayons émergents se croisent réellement de l’autre côté de la lentille.","The object is beyond the focal point. Emerging rays actually meet on the other side of the lens.") },
    { q:L("Que se passe-t-il si l’objet est entre F et O ?","What happens if the object is between F and O?"),options:[L("L’image est réelle","The image is real"),L("L’image est virtuelle et droite","The image is virtual and upright"),L("La lumière disparaît","Light disappears")],correct:1,explanation:L("Les rayons émergents divergent ; leurs prolongements se croisent du côté de l’objet.","Emerging rays diverge; their backward extensions meet on the object side.") },
  ];
  return <section className="space-y-5" aria-label={L("Cours interactif d’optique","Interactive optics lesson")}>
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-brand-blue-ink">{L("Comprendre en 5 étapes","Understand in 5 steps")}</p>
        <div className="flex items-center gap-2"><span className="text-sm text-muted-foreground">{step+1} / {STEPS.length}</span><button type="button" onClick={()=>{if(playing){setPlaying(false);return;}if(step===4){setStep(0);setDistance(30);}setPlaying(true);}} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-accent">{playing?<Pause className="h-4 w-4"/>:<Play className="h-4 w-4"/>}{playing?L("Pause","Pause"):L("Lecture automatique","Auto play")}</button></div>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1" aria-label={L("Étapes du cours","Lesson steps")}>
        {STEPS.map((item,i)=><button type="button" key={i} onClick={()=>{setPlaying(false);setStep(i);if(i<4)setDistance(30);}} aria-label={item[en?1:0]} aria-current={i===step?"step":undefined} className={"h-3 rounded-full "+(i<=step?"bg-primary":"bg-muted")} />)}
      </div>
      <h2 className="mt-5 text-xl font-bold">{STEPS[step][en?1:0]}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{STEPS[step][en?3:2]}</p>
      <div className="mt-4"><OpticsDiagram distance={step<4?30:distance} step={step} en={en}/></div>
      {step>=2 && <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-600"/>{L("Parallèle à l’axe","Parallel to axis")}</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-600"/>{L("Par O","Through O")}</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-purple-600"/>{L("Par F","Through F")}</span>
      </div>}
      {step===4 && <div className="mt-5 rounded-xl border border-border bg-background p-4">
        <label htmlFor="lens-distance" className="flex justify-between gap-2 text-sm font-semibold"><span>{L("Distance objet–lentille","Object–lens distance")}</span><span>{distance} cm</span></label>
        <input id="lens-distance" type="range" min="5" max="40" step="5" value={distance} onChange={event=>setDistance(Number(event.target.value))} className="mt-3 w-full accent-[hsl(var(--primary))]" />
        <div className="mt-2 flex flex-wrap gap-2">{[5,10,20,30].map(d=><button type="button" key={d} onClick={()=>setDistance(d)} className={"rounded-lg border px-3 py-1.5 text-xs font-medium "+(distance===d?"border-primary text-primary":"border-border hover:bg-accent")}>{d} cm</button>)}</div>
        <p className="mt-4 font-semibold text-sm">{result.infinite?L("Image à l’infini","Image at infinity"):result.real?L("Image réelle et renversée","Real and inverted image"):L("Image virtuelle et droite","Virtual and upright image")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{result.v!==null?L("Position algébrique de l’image : ","Signed image position: ")+format(result.v)+" cm · "+L("Grandissement : ","Magnification: ")+format(result.magnification):L("Pas de position finie : les rayons sortent parallèles.","No finite position: rays emerge parallel.")}</p>
        <p className="mt-2 text-xs text-muted-foreground">{L("Approximation paraxiale de lentille mince, focale 10 cm et objet de 1 cm. Les pointillés colorés représentent des prolongements virtuels.","Paraxial thin-lens model, focal length 10 cm and object height 1 cm. Coloured dashed lines are virtual extensions.")}</p>
      </div>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={()=>{setPlaying(false);setStep(s=>Math.max(0,s-1));setDistance(30);}} disabled={step===0} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold disabled:opacity-40"><ArrowLeft className="h-4 w-4"/>{L("Précédent","Previous")}</button>
        {step<4?<button type="button" onClick={()=>{setPlaying(false);setStep(s=>s+1);}} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{L("Suivant","Next")}<ArrowRight className="h-4 w-4"/></button>:<button type="button" onClick={()=>{setPlaying(false);setStep(0);setDistance(30);}} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold"><RotateCcw className="h-4 w-4"/>{L("Recommencer","Restart")}</button>}
      </div>
    </div>
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <h2 className="text-xl font-bold">{L("Vérifiez votre compréhension","Check your understanding")}</h2>
      {questions.map((question,i)=><fieldset key={i} className="mt-5">
        <legend className="text-sm font-semibold">{i+1}. {question.q}</legend>
        <div className="mt-2 grid gap-2">{question.options.map((option,j)=><label key={j} className={"flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm "+(answers[i]===j?"border-primary bg-primary/5":"border-border hover:bg-accent")}><input type="radio" name={"lens-question-"+i} checked={answers[i]===j} onChange={()=>setAnswers(prev=>({...prev,[i]:j}))}/>{option}</label>)}</div>
        {answers[i]!==undefined && <p role="status" className="mt-2 text-sm text-muted-foreground"><strong>{answers[i]===question.correct?L("Correct !","Correct!"):L("À revoir.","Try again.")}</strong> {question.explanation}</p>}
      </fieldset>)}
      <p className="mt-5 flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="h-4 w-4 text-brand-green-ink"/>{L("Score","Score")} : {questions.filter((q,i)=>answers[i]===q.correct).length}/{questions.length}</p>
    </div>
    <div className="rounded-2xl border border-brand-cyan/30 bg-brand-cyan/5 p-4 sm:p-6">
      <h2 className="text-xl font-bold">{L("À vous de créer","Your turn to create")}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{L("Dans l’éditeur, choisissez Insérer → Sciences → Lentille mince. Sélectionnez la lentille, puis modifiez la focale, la distance et les rayons dans Propriétés. Pour conserver votre projet en ligne, créez un compte.","In the editor, choose Insert → Science → Thin lens. Select the lens, then edit its focal length, distance and rays in Properties. Create an account to save your project online.")}</p>
      <Link to="/demo" search={{template:"science"}} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">{L("Essayer dans l’éditeur","Try it in the editor")}<ArrowRight className="h-4 w-4"/></Link>
    </div>
  </section>;
}
