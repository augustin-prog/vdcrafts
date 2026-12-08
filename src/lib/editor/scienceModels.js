// Local deterministic models. SI units for falling bodies, degrees for prism.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const n=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
const rad=Math.PI/180;
export const SPECTRUM=[[650,"#dc2626"],[590,"#f97316"],[570,"#ca8a04"],[530,"#16a34a"],[480,"#0284c7"],[450,"#4338ca"],[400,"#9333ea"]];
export function computeDispersion(p={}){
 const incidence=clamp(n(p.incidence,45),0,80),apex=clamp(n(p.apex,45),20,65),B=clamp(n(p.dispersion,0.004),0,0.012);
 const rays=SPECTRUM.map(([nm,color])=>{
 const index=1.5+B/((nm/1000)**2);
 const r1=Math.asin(Math.sin(incidence*rad)/index)/rad;
 const r2=apex-r1, s=index*Math.sin(r2*rad);
 const emergence=Math.abs(s)>1?null:Math.asin(s)/rad;
 return {nm,color,index,r1,r2,emergence,deviation:emergence===null?null:incidence+emergence-apex};
 });
 return {kind:"dispersion",incidence,apex,rays,warnings:[]};
}
// Rest release, constant g and quadratic drag F = c*v². No bounce.
export function computeFall(p={}){
 const mass=clamp(n(p.mass,1),0.1,10),drag=clamp(n(p.drag,0.1),0,2),height=clamp(n(p.height,50),10,200),g=9.81,t=clamp(n(p.t,2),0,20);
 const vt=drag===0?Infinity:Math.sqrt(mass*g/drag);
 const vacuumImpact=Math.sqrt(2*height/g);
 const z=height*drag/mass;
 const airImpact=drag===0?vacuumImpact:vt/g*(z+Math.log1p(Math.sqrt(-Math.expm1(-2*z))));
 const sample=time=>{
 const a=Math.min(time,airImpact),b=Math.min(time,vacuumImpact);
 const fall=drag===0?0.5*g*a*a:vt*vt/g*(Math.abs(g*a/vt)+Math.log1p(Math.exp(-2*Math.abs(g*a/vt)))-Math.LN2);
 return {t:time,air:Math.min(height,fall),vacuum:Math.min(height,0.5*g*b*b),airSpeed:time>=airImpact?0:drag===0?g*a:vt*Math.tanh(g*a/vt),vacuumSpeed:time>=vacuumImpact?0:g*b};
 };
 return {kind:"fall",mass,drag,height,t,terminal:Number.isFinite(vt)?vt:null,airImpact,vacuumImpact,...sample(t),warnings:[]};
}
