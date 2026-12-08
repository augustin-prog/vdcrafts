import { computeDispersion, computeFall } from "@/lib/editor/scienceModels";
export default function NewScienceFigure({sim,w=600,h=340,en=false}){
 const L=(fr,english)=>en?english:fr;
 const fall=sim.kind==="fall",r=fall?computeFall(sim):computeDispersion(sim);
 const k=Math.min(w/600,h/340),x=(w-600*k)/2,y=(h-340*k)/2;
 return <g transform={`translate(${x} ${y}) scale(${k})`}>
 <rect width="600" height="340" rx="12" fill="#fff" stroke="#cbd5e1"/>
 {fall?<><text x="150" y="34" textAnchor="middle" fill="#17243c" fontSize="18">{L("Dans le vide","In vacuum")}</text><text x="450" y="34" textAnchor="middle" fill="#17243c" fontSize="18">{L("Dans l’air","In air")}</text>
 {[{x:150,d:r.vacuum,v:r.vacuumSpeed,color:"#2475ed"},{x:450,d:r.air,v:r.airSpeed,color:"#28a56b"}].map(a=><g key={a.x}><path d={`M${a.x} 66V266`} stroke="#cbd5e1" strokeDasharray="5 5"/><circle cx={a.x} cy={66+200*a.d/r.height} r="12" fill={a.color}/><text x={a.x} y="302" textAnchor="middle" fontSize="15" fill="#17243c">{a.d.toFixed(1)} m · {a.v.toFixed(1)} m/s</text></g>)}
 <path d="M25 280H575" stroke="#64748b" strokeWidth="2"/><text x="300" y="325" textAnchor="middle" fontSize="14" fill="#17243c">t = {r.t.toFixed(1)} s</text></>:<>
 <text x="24" y="30" fill="#17243c" fontSize="18">{L("Dispersion dans un prisme","Prism dispersion")}</text>
 <text x="24" y="51" fill="#64748b" fontSize="12">{L("Schéma de principe ; angles calculés","Schematic; calculated angles")}</text>
 <path d="M250 65L165 245H335Z" fill="#e0f2fe" stroke="#0891b2" strokeWidth="2"/>
 <path d="M35 145H212" stroke="#64748b" strokeWidth="5"/>
 {r.rays.map((a,i)=>a.deviation===null?<path key={a.nm} d={`M212 145L292 170L244 ${215+i*3}`} stroke={a.color} strokeWidth="2" fill="none"/>:<path key={a.nm} d={`M212 145L292 170L550 ${170+Math.max(-100,Math.min(135,a.deviation*2.4))}`} stroke={a.color} strokeWidth="2.5" fill="none"/>)}
 {r.rays.map((a,i)=><text key={a.nm} x={24+i*80} y="310" fontSize="11" fill={a.color}>{a.nm} nm<tspan x={24+i*80} dy="15">{a.deviation===null?L("Réfl.","Refl."):a.deviation.toFixed(1)+"°"}</tspan></text>)}
 </>}
 </g>;
}
