// Selection uses the rotated object frame, not its unrotated bounding box.
export function selectableElement(el,page){
 const layer=page.layers.find(l=>l.id===el.layerId);
 return el.visible!==false&&!el.locked&&layer?.visible!==false&&!layer?.locked;
}
export function frameBounds(el){
 const a=(el.rotation||0)*Math.PI/180;
 const w=Math.abs(Math.cos(a))*el.w+Math.abs(Math.sin(a))*el.h;
 const h=Math.abs(Math.sin(a))*el.w+Math.abs(Math.cos(a))*el.h;
 return {x:el.x+(el.w-w)/2,y:el.y+(el.h-h)/2,w,h};
}
// Separating axis test: excludes the empty corners of a rotated object's bounding box.
export function frameIntersects(el,box){
 const a=(el.rotation||0)*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]];
 const dx=el.x+el.w/2-(box.x+box.w/2),dy=el.y+el.h/2-(box.y+box.h/2);
 return [[1,0],[0,1],u,v].every(([x,y])=>{
  const distance=Math.abs(dx*x+dy*y);
  const objectRadius=el.w/2*Math.abs(u[0]*x+u[1]*y)+el.h/2*Math.abs(v[0]*x+v[1]*y);
  const selectionRadius=box.w/2*Math.abs(x)+box.h/2*Math.abs(y);
  return distance<=objectRadius+selectionRadius+1e-8;
 });
}
export function marqueeSelection(page,box,previous=[]){
 const eligible=page.elements.filter(el=>selectableElement(el,page));
 const hits=new Set(eligible.filter(el=>frameIntersects(el,box)).map(el=>el.id));
 const groups=new Set(eligible.filter(e=>hits.has(e.id)&&e.groupId).map(e=>e.groupId));
 return eligible.filter(e=>hits.has(e.id)||previous.includes(e.id)||(e.groupId&&groups.has(e.groupId))).map(e=>e.id);
}
export function movableSelection(page,ids){
 const selected=new Set(ids);
 return page.elements.filter(e=>selected.has(e.id)&&selectableElement(e,page));
}
