const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const n=(v,d)=>v!==null&&v!==""&&Number.isFinite(Number(v))?Number(v):d;
const rad=0.017453292519943295;
const SPECTRUM=[[650,"#dc2626"],[590,"#f97316"],[570,"#ca8a04"],[530,"#16a34a"],[480,"#0284c7"],[450,"#4338ca"],[400,"#9333ea"]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const mul=(a,k)=>[a[0]*k,a[1]*k];
const sub=(a,b)=>add(a,mul(b,-1));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const unit=a=>mul(a,1/Math.hypot(...a));
const rot=(a,t)=>[a[0]*Math.cos(t)-a[1]*Math.sin(t),a[0]*Math.sin(t)+a[1]*Math.cos(t)];
function rayHit(p,d,a,b){
 const s=sub(b,a),den=cross(d,s);
 if(Math.abs(den)<1e-10)return null;
 const t=cross(sub(a,p),s)/den,u=cross(sub(a,p),d)/den;
 return t>1e-7&&u>=-1e-8&&u<=1+1e-8?{t,u,point:add(p,mul(d,t))}:null;
}
function clipRay(p,d){
 const rect=[[15,65],[585,65],[585,260],[15,260]];
 const hits=rect.map((a,i)=>rayHit(p,d,a,rect[(i+1)%4])).filter(Boolean).sort((a,b)=>a.t-b.t);
 return hits[0]?.point||p;
}
function refract(d,normal,from,to){
 // normal points into the destination medium; tangential component obeys Snell.
 const cos=clamp(dot(d,normal),0,1),tangent=sub(d,mul(normal,cos));
 const t=mul(tangent,from/to),s2=dot(t,t);
 if(s2>1+1e-12)return null;
 return unit(add(t,mul(normal,Math.sqrt(Math.max(0,1-s2)))));
}
export function computeDispersion(p={}){
 const incidence=clamp(n(p.incidence,45),0,80),apex=clamp(n(p.apex,45),20,65),B=clamp(n(p.dispersion,0.004),0,0.012);
 const half=apex*rad/2,h=145,top=[300,85],left=[300-h*Math.tan(half),230],right=[300+h*Math.tan(half),230];
 const vertices=[top,left,right],faces=vertices.map((a,i)=>{
 const b=vertices[(i+1)%3],edge=unit(sub(b,a));
 // Vertex order is clockwise in numeric x/y coordinates; left normal is outward.
 const outward=[-edge[1],edge[0]];
 return {a,b,outward};
 });
 const entry=add(top,mul(sub(left,top),.5)),inward=mul(faces[0].outward,-1);
 const incoming=rot(inward,-incidence*rad),source=clipRay(entry,mul(incoming,-1));
 const angle=(a,b)=>Math.atan2(Math.abs(cross(a,b)),dot(a,b))/rad;
 const rays=SPECTRUM.map(([nm,color])=>{
 const index=1.5+B/((nm/1000)**2);
 let d=refract(incoming,inward,1,index),at=entry,last=0;
 const r1=angle(d,inward),points=[entry],events=[{point:entry,normal:inward,incidence,refraction:r1,type:"refraction",face:0}];
 let exitFace=null,exitDirection=null,emergence=null,r2=null,status="limit",reflections=0;
 for(let bounce=0;bounce<12;bounce++){
 const hits=faces.map((face,i)=>i===last?null:(()=>{const hit=rayHit(at,d,face.a,face.b);return hit?{...hit,i}:null;})()).filter(Boolean).sort((a,b)=>a.t-b.t);
 const hit=hits[0];if(!hit){status="degenerate";break;}
 at=hit.point;points.push(at);
 if(hit.u<1e-7||hit.u>1-1e-7){status="vertex";break;}
 const normal=faces[hit.i].outward,i=angle(d,normal),out=refract(d,normal,index,1);
 if(r2===null)r2=i;
 if(out){emergence=angle(out,normal);events.push({point:at,normal,incidence:i,refraction:emergence,type:"refraction",face:hit.i});exitFace=hit.i;exitDirection=out;points.push(clipRay(at,out));status="exit";break;}
 events.push({point:at,normal,incidence:i,refraction:null,type:"tir",face:hit.i});
 d=unit(sub(d,mul(normal,2*dot(d,normal))));last=hit.i;reflections++;
 }
 return {nm,color,index,r1,r2,emergence,deviation:exitDirection?angle(incoming,exitDirection):null,points,events,exitFace,reflections,status,critical:Math.asin(1/index)/rad};
 });
 const warnings=[];
 if(rays.some(r=>r.status==="vertex"))warnings.push("Rayon sur une arête : le trajet géométrique est arrêté à ce sommet.");
 if(rays.some(r=>r.status==="limit"||r.status==="degenerate"))warnings.push("Tracé interrompu après 12 rencontres de faces ou à une singularité.");
 return {kind:"dispersion",incidence,apex,dispersion:B,vertices,source,entry,rays,warnings};
}
export { SPECTRUM };
// Rest release, constant g and quadratic drag F = c*v². No bounce.
export function computeFall(p={}){
 const mass=clamp(n(p.mass,1),0.1,10),drag=clamp(n(p.drag,0.1),0,2),height=clamp(n(p.height,50),10,200),g=9.81,t=clamp(n(p.t,2),0,300);
 const vt=drag===0?Infinity:Math.sqrt(mass*g/drag);
 const vacuumImpact=Math.sqrt(2*height/g);
 const z=height*drag/mass;
 const airImpact=drag===0?vacuumImpact:vt/g*(z+Math.log1p(Math.sqrt(-Math.expm1(-2*z))));
 const sample=time=>{
 const a=Math.min(time,airImpact),b=Math.min(time,vacuumImpact);
 const u=g*a/vt;
 const logCosh=u<1?Math.log1p(2*Math.sinh(u/2)**2):u+Math.log1p(Math.exp(-2*u))-Math.LN2;
 const fall=drag===0?0.5*g*a*a:vt*vt/g*logCosh;
 return {t:time,air:time>=airImpact?height:Math.min(height,Math.max(0,fall)),vacuum:time>=vacuumImpact?height:Math.min(height,0.5*g*b*b),airSpeed:time>=airImpact?0:drag===0?g*a:vt*Math.tanh(g*a/vt),vacuumSpeed:time>=vacuumImpact?0:g*b};
 };
 return {kind:"fall",mass,drag,height,t,terminal:Number.isFinite(vt)?vt:null,airImpact,vacuumImpact,...sample(t),warnings:[]};
}
