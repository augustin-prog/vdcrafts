import { computeDispersion } from "@/lib/editor/scienceModels";
const line=(p,q)=>"M"+p.join(" ")+" L"+q.join(" ");
const path=points=>points.map((p,i)=>(i?"L":"M")+p.join(" ")).join(" ");
export default function PrismFigure({sim,en=false,progress=1,dark=false}){
 const r=computeDispersion(sim),L=(fr,english)=>en?english:fr;
 const ink=dark?"#e2e8f0":"#17243c",muted=dark?"#a8b8cd":"#64748b";
 const requested=Number(sim.wavelength)||0;
 const mono=r.rays.some(a=>a.nm===requested)?requested:0;
 const visible=mono?r.rays.filter(a=>a.nm===mono):r.rays;
 const ref=visible.find(a=>a.nm===530)||visible[0];
 const overlap=!mono&&r.dispersion===0;
 const drawn=overlap?[ref]:visible;
 const event=ref?.events[1];
 const red=r.rays[0],violet=r.rays[r.rays.length-1];
 const spread=!mono&&red.exitFace===2&&violet.exitFace===2&&red.reflections===0&&violet.reflections===0?Math.abs(violet.deviation-red.deviation):null;
 const normal=e=>e&&<path d={line(e.point.map((v,i)=>v-e.normal[i]*30),e.point.map((v,i)=>v+e.normal[i]*30))} stroke={muted} strokeDasharray="4 4" fill="none"/>;
 const label=(a)=>a.status==="vertex"?L("Sommet","Vertex"):a.status!=="exit"?L("Limite","Limit"):a.deviation.toFixed(2)+"°"+(a.reflections?"*":"");
 const beam=mono?(ref?.color||ink):dark?"#ffffff":"#475569";
 const reveal=Math.max(0,Math.min(1,progress));
 return <g>
 <rect width="600" height="340" rx="12" fill={dark?"#0f172a":"#ffffff"} stroke={dark?"#334155":"#cbd5e1"}/>
 <text x="20" y="25" fill={ink} fontSize="17" fontWeight="600">{L("Dispersion dans un prisme","Prism dispersion")}</text>
 <text x="20" y="45" fill={muted} fontSize="12">{L("Verre modèle · A = ","Model glass · A = ")}{r.apex.toFixed(1)}° · i = {r.incidence.toFixed(1)}°</text>
 <polygon points={r.vertices.map(p=>p.join(",")).join(" ")} fill={dark?"#164e63":"#e0f2fe"} fillOpacity=".65" stroke="#0891b2" strokeWidth="2"/>
 <text x="300" y="77" textAnchor="middle" fill={muted} fontSize="11">A</text>
 {spread!==null&&<text x="580" y="25" textAnchor="end" fill={muted} fontSize="11">{L("Écart rouge–violet","Red–violet spread")} : {spread.toFixed(3)}°</text>}
 {sim.showNormals!==false&&<>{normal(ref?.events[0])}{normal(event)}</>}
 <path d={line(r.source,r.entry)} stroke={beam} strokeWidth="3" fill="none" pathLength="1" strokeDasharray="1" strokeDashoffset={1-Math.min(1,reveal*3)}/>
 {reveal>.32&&drawn.map(a=><path key={a.nm} d={path(a.points)} stroke={overlap?beam:a.color} strokeWidth={overlap?3:2} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1-Math.min(1,(reveal-.32)/.68)}/>)}
 {ref&&reveal>.32&&<><circle cx={r.entry[0]} cy={r.entry[1]} r="3" fill={ink}/>{event&&<circle cx={event.point[0]} cy={event.point[1]} r="3" fill={ink}/>}</>}
 {ref&&<text x="20" y="278" fontSize="11" fill={muted}>{ref.nm} nm · n = {ref.index.toFixed(4)} · r₁ = {ref.r1.toFixed(1)}° · {L("critique","critical")} = {ref.critical.toFixed(1)}°{event?" · i₂ = "+event.incidence.toFixed(1)+"°":""}{event?.type==="tir"?" · "+L("RTI","TIR"):""}</text>}
 <text x="20" y="290" fontSize="11" fill={muted}>{L("Déviation finale (entre directions) ; * réflexion interne avant sortie.","Final deviation (between directions); * internal reflection before exit.")}</text>
 {visible.map((a,i)=><text key={a.nm} x={20+i*81} y="309" fontSize="11" fill={dark?"#e2e8f0":ink}><tspan fill={a.color} fontWeight="700">{a.nm} nm</tspan><tspan x={20+i*81} dy="15">{label(a)}</tspan></text>)}
 {visible.some(a=>a.status!=="exit")&&<text x="580" y="45" textAnchor="end" fill={muted} fontSize="10">{L("Trajet arrêté à une singularité ou limite","Trace stopped at singularity or limit")}</text>}
 </g>;
}
