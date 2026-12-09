import assert from "node:assert/strict";
import {computeDispersion,computeFall} from "../src/lib/editor/scienceModels.js";
import {computeLens,computeMotion,computeCircuit} from "../src/lib/editor/simulations.js";
function runTests({computeDispersion,computeFall,computeLens,computeMotion,computeCircuit}){
 let checks=0;const failures=[],counts={};let section="prism",tir=0,vertex=0;
 const eq=(a,b,tol=1e-7)=>Math.abs(a-b)<=tol;const check=(v,msg)=>{checks++;counts[section]=(counts[section]||0)+1;if(!v)failures.push(msg);};
 const rad=Math.PI/180,vec=(a,b)=>[b[0]-a[0],b[1]-a[1]],unit=a=>a.map(v=>v/Math.hypot(...a)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1],angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))/rad;
 for(let A=20;A<=65;A++)for(let I=0;I<=80;I+=2)for(const B of [0,.004,.012]){
 const m=computeDispersion({apex:A,incidence:I,dispersion:B});
 check(eq(angle(unit(vec(m.vertices[0],m.vertices[1])),unit(vec(m.vertices[0],m.vertices[2]))),A),"apex");
 for(const r of m.rays){check(r.points.every(pt=>pt.every(Number.isFinite)),"finite");check(r.status!=="degenerate","degenerate");
 if(r.status==="vertex")vertex++;
 for(let j=0;j<r.events.length;j++){const e=r.events[j];if(e.type==="refraction"){check(eq((j===0?1:r.index)*Math.sin(e.incidence*rad),(j===0?r.index:1)*Math.sin(e.refraction*rad)),"snell");}else{tir++;check(e.incidence>=r.critical-1e-7,"critical");if(r.points[j+1]){const before=unit(vec(r.points[j-1],r.points[j])),after=unit(vec(r.points[j],r.points[j+1]));check(eq(dot(before,e.normal),-dot(after,e.normal)),"reflection");}}}
 if(r.exitFace===2&&!r.reflections){const signedR2=A-r.r1;const signedE=Math.sign(signedR2)*r.emergence;check(eq(r.r2,Math.abs(signedR2)),"signed apex identity");check(eq(r.deviation,Math.abs(I+signedE-A)),"signed deviation identity");}
 }
 if(B===0)check(m.rays.every(r=>JSON.stringify(r.points)===JSON.stringify(m.rays[0].points)),"zero dispersion");
 }
 section="fall";
 for(const mass of [.1,1,10])for(const drag of [0,.000001,.1,2])for(const height of [10,50,200])for(const t of [0,.001,1,5,20,300]){
 const r=computeFall({mass,drag,height,t});check(Number.isFinite(r.air)&&Number.isFinite(r.airImpact),"fall finite");check(r.air>=-1e-8&&r.air<=r.vacuum+1e-7&&r.vacuum<=height+1e-7,"fall bounds");check(r.airImpact>=r.vacuumImpact-1e-7&&r.airImpact<=300,"impact bounds");if(drag===0)check(eq(r.air,r.vacuum)&&eq(r.airImpact,r.vacuumImpact),"zero drag");if(t===300)check(eq(r.air,height)&&r.airSpeed===0,"land");
 }
 section="lens";
 for(const f of [-30,-10,0,5,10,30])for(const d of [1,5,10,20,30,100]){const r=computeLens({focal:f,distance:d,height:1});if(f===0)check(r.v===null&&!r.infinite,"zero focal");else if(f===d)check(r.infinite&&r.v===null,"focal image");else{check(eq(r.v,f*d/(d-f),.0051),"lens position");check(r.real===(f>0&&d>f),"lens real");}}
 section="motion";
 for(const x0 of [-20,0,10])for(const v0 of [-10,0,10])for(const a of [-3,0,3]){const r=computeMotion({x0,v0,a,t:2,duration:5});check(eq(r.x,x0+2*v0+2*a)&&eq(r.v,v0+2*a),"motion");}
 section="circuit";
 for(const mode of ["parallel","series"])for(const emf of [-6,0,6])for(const internal of [0,.5,2])for(const r1 of [0,5,10])for(const r2 of [0,5,15])for(const closed of [true,false]){
 const r=computeCircuit({mode,emf,internal,r1,r2,closed});if(!closed)check(r.current===0,"open");else if(r.ok){if(mode==="parallel"&&r.branch1!==null)check(eq(r.branch1+r.branch2,r.current,.00021),"Kirchhoff junction");check(eq(r.ur+(mode==="parallel"?r.u1:r.u1+r.u2),emf,.002),"Kirchhoff voltage");}else check(r.current===null,"undefined current");
 }
 section="math";
 let prob=1;for(let i=0;i<23;i++)prob*=1-i/365;check(eq(1-prob,.5072972343,1e-9),"birthday");
 check(eq(.1*2**42/1e6,439804.6511104),"paper");
 check(eq(3000/400/(3000/500)-1,.25),"shrinkflation");
 return {checks,counts,failures,tir,vertex};
}
const report=runTests({computeDispersion,computeFall,computeLens,computeMotion,computeCircuit});
assert.deepEqual(report.failures,[]);
console.log(report);
