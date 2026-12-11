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
export function marqueeSelection(page,box,previous=[]){
 const eligible=page.elements.filter(el=>selectableElement(el,page));
 const hits=new Set(eligible.filter(el=>{
  const b=frameBounds(el);
  return b.x<=box.x+box.w&&b.x+b.w>=box.x&&b.y<=box.y+box.h&&b.y+b.h>=box.y;
 }).map(el=>el.id));
 const groups=new Set(eligible.filter(e=>hits.has(e.id)&&e.groupId).map(e=>e.groupId));
 return eligible.filter(e=>hits.has(e.id)||previous.includes(e.id)||(e.groupId&&groups.has(e.groupId))).map(e=>e.id);
}
export function movableSelection(page,ids){
 const selected=new Set(ids);
 return page.elements.filter(e=>selected.has(e.id)&&selectableElement(e,page));
}
