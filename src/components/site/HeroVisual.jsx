import { useEffect, useState } from "react";
import { BarChart3, Layers, MousePointer2, Palette, Pause, Play, RotateCcw, Type, ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";

const COLORS = ["#2475ED","#12CBE8","#28C98B","#FACC35","#8B5CF6","#FB923C"];
const EXAMPLES = [
  ["Graphique","Chart","Un projet en chiffres","A project in numbers"],
  ["Carte","Map","Explorer un territoire","Explore a territory"],
  ["Schéma","Diagram","Comprendre la lumière","Understand light"],
  ["Géométrie","Geometry","Construire une figure","Construct a figure"],
  ["Organisation","Organisation","Organiser ses idées","Organise your ideas"],
  ["Présentation","Presentation","Présenter une idée","Present an idea"],
];
const MAP = ["M42 77L92 64L126 82L116 120L70 128L38 108Z","M92 64L149 56L170 88L126 82Z","M126 82L170 88L188 123L151 151L116 120Z","M70 128L116 120L151 151L108 171L60 157Z","M149 56L209 69L239 104L188 123L170 88Z","M188 123L239 104L263 144L214 170L151 151Z"];
export function CreationIllustration({ example=0, stage=3, en=false }) {
  const L=(fr,english)=>en?english:fr;
  const colored=stage>=3;
  const color=i=>colored?COLORS[i%COLORS.length]:"#93c5fd";
  return <svg viewBox="0 0 300 216" role="img" aria-label={EXAMPLES[example][en?1:0]} className="block h-auto w-full">
    <rect width="300" height="216" rx="8" fill="#ffffff"/>
    {stage===0?<text x="150" y="108" textAnchor="middle" fill="#64748b" fontSize="13">{L("Page vierge","Blank page")}</text>:<>
      <text x="18" y="27" fill="#17243C" fontSize="16" fontWeight="700">{EXAMPLES[example][en?3:2]}</text>
      {example===0&&<>
        {[78,110,142,174].map(y=><path key={y} d={"M22 "+y+" H280"} stroke="#e2e8f0" strokeDasharray="3 4"/>)}
        <path d="M22 65 V174 H280" stroke="#94a3b8" fill="none"/>
        {[32,54,43,76,62,92].map((v,i)=><rect key={i} x={31+i*41} y={174-(stage>=2?v:0)} height={stage>=2?v:0} width="27" rx="4" fill={color(i)} className="transition-all duration-500 motion-reduce:transition-none"/>)}
      </>}
      {example===1&&<>
        {MAP.map((d,i)=><path key={i} d={d} fill={stage>=2?color(i):"#eef2f7"} fillOpacity=".75" stroke="#64748b" strokeWidth="1.3"/>)}
        {colored&&<><circle cx="151" cy="111" r="7" fill="#17243C"/><text x="18" y="194" fontSize="10" fill="#64748b">{L("Croquis fictif · exemple de figurés","Fictional map · example symbols")}</text></>}
      </>}
      {example===2&&<>
        <path d="M20 115H280" stroke="#94a3b8" strokeDasharray="4 4"/>
        <ellipse cx="150" cy="115" rx="8" ry="64" fill="#cffafe" stroke="#0891b2"/>
        <path d="M50 115V75M45 82L50 75L55 82" stroke="#ea580c" strokeWidth="3" fill="none"/>
        {stage>=2&&<><path d="M50 75H150L250 155" fill="none" stroke="#d97706" strokeWidth="2"/><path d="M50 75L150 115L250 155" fill="none" stroke="#2475ED" strokeWidth="2"/></>}
        {colored&&<path d="M250 115V155M245 148L250 155L255 148" stroke="#16a34a" strokeWidth="3" fill="none"/>}
      </>}
      {example===3&&<>
        <path d="M55 170H245L55 65Z" fill={colored?"#dbeafe":"none"} stroke="#2475ED" strokeWidth="2.5"/>
        <path d="M55 153H72V170" fill="none" stroke="#64748b"/>
        {stage>=2&&<g fontSize="13" fill="#17243C"><text x="40" y="184">A</text><text x="248" y="184">B</text><text x="40" y="60">C</text></g>}
        {colored&&<text x="160" y="191" fontSize="11" fill="#2563eb" textAnchor="middle">BC² = AB² + AC²</text>}
      </>}
      {example===4&&<>
        <rect x="110" y="48" width="80" height="33" rx="7" fill={color(0)}/>
        {stage>=2&&<><path d="M150 81V110H52V134M150 110V134M150 110H248V134" stroke="#94a3b8" strokeWidth="2" fill="none"/>{[12,110,208].map((x,i)=><rect key={i} x={x} y="134" width="80" height="34" rx="7" fill={color(i+1)}/>)}</>}
        {colored&&<g fontSize="11" fill="#17243C" textAnchor="middle"><text x="150" y="69">{L("Idée","Idea")}</text>{[52,150,248].map((x,i)=><text key={i} x={x} y="155">{L("Étape","Step")} {i+1}</text>)}</g>}
      </>}
      {example===5&&<>
        <rect x="22" y="48" width="256" height="139" rx="7" fill="#f1f5f9" stroke="#cbd5e1"/>
        <rect x="39" y="64" width="128" height="12" rx="4" fill={color(0)}/>
        {stage>=2&&<><rect x="39" y="89" width="105" height="7" rx="3" fill="#94a3b8"/><rect x="39" y="106" width="83" height="7" rx="3" fill="#94a3b8"/><circle cx="213" cy="122" r="40" fill={color(1)}/></>}
        {colored&&<rect x="39" y="140" width="95" height="24" rx="5" fill={color(4)}/>}
      </>}
    </>}
  </svg>;
}
export default function HeroVisual(){
  const {lang}=useLang();const en=lang==="en";const L=(fr,english)=>en?english:fr;
  const [position,setPosition]=useState(0);const [playing,setPlaying]=useState(false);
  const slide=Math.floor(position/4);const example=slide%EXAMPLES.length;const stage=position%4;
  const labels=[L("Page vierge","Blank page"),L("Structure","Structure"),L("Ajout des éléments","Add elements"),L("Personnalisation","Customisation")];
  const Tool=[MousePointer2,Type,BarChart3,Palette][stage];
  useEffect(()=>{const media=window.matchMedia("(prefers-reduced-motion: reduce)");if(media.matches)setPosition(3);else setPlaying(true);},[]);
  useEffect(()=>{if(slide===EXAMPLES.length){const t=window.setTimeout(()=>setPosition(0),520);return()=>window.clearTimeout(t);}if(!playing)return;const t=window.setTimeout(()=>setPosition(p=>p+1),stage===3?2400:1250);return()=>window.clearTimeout(t);},[playing,position,stage,slide]);
  const jump=n=>{setPlaying(false);setPosition(((n+EXAMPLES.length)%EXAMPLES.length)*4);};
  return <div className="relative min-w-0">
    <div aria-hidden="true" className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-blue/20 via-brand-green/15 to-brand-violet/20 blur-2xl"/>
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-3 sm:px-4"><div className="flex min-w-0 items-center gap-2"><Layers className="h-4 w-4 shrink-0 text-brand-blue-ink"/><span className="truncate text-sm font-semibold">{L("Une idée prend forme","An idea takes shape")} · {EXAMPLES[example][en?1:0]}</span></div><span className="shrink-0 rounded-full bg-brand-green/15 px-2 py-1 text-[10px] font-semibold text-brand-green-ink">{example+1}/{EXAMPLES.length}</span></div>
      <div className="flex gap-2 bg-workspace p-2 sm:p-4">
        <div aria-hidden="true" className="flex shrink-0 flex-col gap-2 rounded-xl border border-border bg-card p-1.5 sm:p-2">{[MousePointer2,Type,BarChart3,Palette].map((Icon,i)=><span key={i} className={"flex h-8 w-8 items-center justify-center rounded-lg "+(i===stage?"bg-primary text-primary-foreground":"text-muted-foreground")}><Icon className="h-4 w-4"/></span>)}</div>
        <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white p-3">
          <div className={"flex ease-in-out motion-reduce:transition-none "+(position===0?"transition-none":"transition-transform duration-500")} style={{transform:"translateX(-"+slide*100+"%)"}}>{[...EXAMPLES,EXAMPLES[0]].map((_,i)=><div key={i} className="w-full shrink-0" aria-hidden={i!==slide}><CreationIllustration example={i%EXAMPLES.length} stage={i===slide?stage:3} en={en}/></div>)}</div>
        </div>
      </div>
      <div className="space-y-2 border-t border-border px-3 py-3 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm font-medium"><Tool className="h-4 w-4 text-primary"/><span>{labels[stage]}</span></div><div className="flex gap-1">
          <button type="button" onClick={()=>jump(example-1)} aria-label={L("Exemple précédent","Previous example")} className="rounded-lg border border-border p-2"><ChevronLeft className="h-4 w-4"/></button>
          <button type="button" onClick={()=>{setPosition(example*4);setPlaying(true);}} aria-label={L("Rejouer","Replay")} className="rounded-lg border border-border p-2"><RotateCcw className="h-4 w-4"/></button>
          <button type="button" onClick={()=>setPlaying(p=>!p)} aria-label={playing?L("Pause","Pause"):L("Lire","Play")} className="rounded-lg bg-primary p-2 text-primary-foreground">{playing?<Pause className="h-4 w-4"/>:<Play className="h-4 w-4"/>}</button>
          <button type="button" onClick={()=>jump(example+1)} aria-label={L("Exemple suivant","Next example")} className="rounded-lg border border-border p-2"><ChevronRight className="h-4 w-4"/></button>
        </div></div>
        <div className="grid grid-cols-4 gap-1.5">{labels.map((label,i)=><button key={i} type="button" onClick={()=>{setPlaying(false);setPosition(example*4+i);}} aria-label={label} aria-pressed={i===stage} className="flex min-h-7 items-center"><span className={"h-1.5 w-full rounded-full "+(i<=stage?"bg-primary":"bg-muted")}/></button>)}</div>
      </div>
    </div>
  </div>;
}
