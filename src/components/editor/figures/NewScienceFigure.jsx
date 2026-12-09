import PrismFigure from "./PrismFigure";
import { computeFall } from "@/lib/editor/scienceModels";
export default function NewScienceFigure({sim,w=600,h=340,en=false}){
 const L=(fr,english)=>en?english:fr;
 const r=computeFall(sim);
 const k=Math.min(w/600,h/340),x=(w-600*k)/2,y=(h-340*k)/2;
 return <g transform={`translate(${x} ${y}) scale(${k})`}>
 {sim.kind==="dispersion"?<PrismFigure sim={sim} en={en}/>:<><rect width="600" height="340" rx="12" fill="#fff" stroke="#cbd5e1"/>
 <text x="150" y="34" textAnchor="middle" fill="#17243c" fontSize="18">{L("Dans le vide","In vacuum")}</text><text x="450" y="34" textAnchor="middle" fill="#17243c" fontSize="18">{L("Dans l’air","In air")}</text>
 {[{x:150,d:r.vacuum,v:r.vacuumSpeed,color:"#2475ed"},{x:450,d:r.air,v:r.airSpeed,color:"#28a56b"}].map(a=><g key={a.x}><path d={`M${a.x} 66V266`} stroke="#cbd5e1" strokeDasharray="5 5"/><circle cx={a.x} cy={66+200*a.d/r.height} r="12" fill={a.color}/><text x={a.x} y="302" textAnchor="middle" fontSize="15" fill="#17243c">{a.d.toFixed(1)} m · {a.v.toFixed(1)} m/s</text></g>)}
 <path d="M25 280H575" stroke="#64748b" strokeWidth="2"/><text x="300" y="325" textAnchor="middle" fontSize="14" fill="#17243c">t = {r.t.toFixed(1)} s</text></>}
 </g>;
}
