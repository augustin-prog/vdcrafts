import { useState } from "react";
import { Search, X } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { createElement } from "@/lib/editor/model";
import { SCIENCE_CATEGORIES, searchScienceSymbols } from "@/lib/editor/scienceSymbols";
import ScienceFigure from "./figures/ScienceFigure";
import { cn } from "@/lib/utils";

const scopeCats={science:["optique","mecanique","electricite","chimie","svt","technologie"],maps:["geographie","histoire"],visuals:["general"]};
const EN={optique:"Optics",mecanique:"Mechanics",electricite:"Electricity",chimie:"Chemistry",svt:"Biology",technologie:"Technology",geographie:"Geography",histoire:"History",general:"Pictograms"};
const names={"prisme-triangulaire":"Triangular prism","ecran-optique":"Optical screen","laser-source":"Laser source","amperemetre":"Ammeter","voltmetre":"Voltmeter","diode":"Diode (schematic)","masse-electrique":"Electrical ground","tube-essai":"Test tube","pipette":"Graduated pipette","entonnoir":"Funnel","balance-labo":"Laboratory balance","microscope":"Microscope","chloroplaste":"Chloroplast","mitochondrie":"Mitochondrion","planete-orbite":"Elliptical orbit","capteur":"Generic sensor","geo-capitale":"Capital","geo-ville":"City","geo-port":"Port","geo-gare":"Railway station","geo-route":"Road","geo-frontiere":"Boundary (convention)","geo-flux":"Directional flow","geo-riviere":"River","geo-nord":"North arrow","geo-zone":"Striped area","hist-monument":"Generic monument","hist-archive":"Archive document","hist-date":"Timeline marker","hist-lieu":"Historical site","pic-livre":"Book","pic-calendrier":"Calendar","pic-horloge":"Clock","pic-coche":"Check mark","pic-question":"Question","pic-ampoule":"Idea","pic-personne":"Person","pic-groupe":"Group","pic-dossier":"Folder","pic-cible":"Target","pic-message":"Message","pic-ordinateur":"Computer"};
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export default function InsertSymbolsSection({onInsert,scope="science",outerQuery=""}){
 const {lang}=useLang(),en=lang==="en",L=(a,b)=>en?b:a;
 const [query,Q]=useState(""),[category,C]=useState("all");
 const cats=scopeCats[scope]||scopeCats.science;
 const label=s=>en?(names[s.id]||s.label):s.label;
 const needle=norm(outerQuery||query).trim();
 const results=searchScienceSymbols("",category).filter(s=>cats.includes(s.cat)&&norm([s.label,s.id,names[s.id]].join(" ")).includes(needle));
 const title=scope==="maps"?L("Figurés géographiques et historiques","Geographic and historical symbols"):scope==="visuals"?L("Pictogrammes","Pictograms"):L("Symboles scientifiques","Science symbols");
 return <section className="mt-3"><p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{title}</p>
 {!outerQuery&&<div className="flex items-center gap-1.5 rounded-md border border-border px-2"><Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground"/><input value={query} onChange={e=>Q(e.target.value)} placeholder={L("Rechercher un symbole","Search a symbol")} aria-label={title} className="h-7 min-w-0 flex-1 bg-transparent text-[11.5px] outline-none"/>{query&&<button type="button" onClick={()=>Q("")} aria-label={L("Effacer","Clear")}><X className="h-3 w-3"/></button>}</div>}
 <div className="mt-1.5 flex flex-wrap gap-1">{[{id:"all",label:L("Tout","All")},...SCIENCE_CATEGORIES.filter(c=>cats.includes(c.id))].map(c=><button type="button" key={c.id} onClick={()=>C(c.id)} aria-pressed={category===c.id} className={cn("rounded-full border px-2 py-0.5 text-[9.5px] font-semibold",category===c.id?"bg-primary text-primary-foreground":"border-border text-muted-foreground")}>{en?EN[c.id]||c.label:c.label}</button>)}</div>
 <div className="mt-2 grid grid-cols-2 gap-1.5">{results.map(s=><button type="button" key={s.id} onClick={()=>onInsert([createElement("science",{symbol:s.id,name:label(s),w:100,h:100})])} title={label(s)} className="flex min-w-0 flex-col items-center gap-1 rounded-md border border-border bg-card p-1.5 text-[10px] leading-tight hover:border-primary/40"><svg viewBox="0 0 64 64" aria-hidden="true" className="h-12 w-12"><ScienceFigure symbol={s.id} w={64} h={64} style={{stroke:"currentColor",fill:"#60a5fa",accent:"#2563eb"}}/></svg><span>{label(s)}</span></button>)}</div>
 {!results.length&&<p className="p-2 text-[10px] text-muted-foreground">{L("Aucun symbole correspondant.","No matching symbol.")}</p>}
 {scope==="maps"&&<p className="mt-2 text-[10px] text-muted-foreground">{L("Figurés génériques : précisez leur signification dans la légende.","Generic symbols: define their meaning in the legend.")}</p>}
 {scope==="science"&&<p className="mt-2 text-[10px] text-muted-foreground">{L("Schémas simplifiés, non à l’échelle.","Simplified diagrams, not to scale.")}</p>}</section>;
}
