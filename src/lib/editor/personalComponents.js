import { utf8Bytes } from "../project-security.js";
// Snapshots never carry cross-project interactions, external media or source layer ids.
export const MAX_COMPONENTS=50, MAX_COMPONENT_BYTES=100000, MAX_COMPONENT_OBJECTS=50;
const types=new Set(["shape","text","line","draw","icon","science","table","chart","legend","timeline","graph","geometry","sim","formula","math","quiz","button"]);
const clone=value=>JSON.parse(JSON.stringify(value));
export function componentSnapshot(input){
 if(!Array.isArray(input)||input.length<1||input.length>MAX_COMPONENT_OBJECTS)throw new Error("Sélectionnez entre 1 et 50 objets.");
 const json=JSON.stringify(input);
 if(typeof json!=="string"||utf8Bytes(json)>MAX_COMPONENT_BYTES)throw new Error("La sélection dépasse 100 ko.");
 const elements=clone(input),ids=new Set();
 for(const el of elements){
  if(!el||typeof el!=="object"||!types.has(el.type)||typeof el.id!=="string"||!el.id||ids.has(el.id)||![el.x,el.y,el.w,el.h].every(Number.isFinite)||el.w<0||el.h<0||[el.x,el.y,el.w,el.h].some(n=>Math.abs(n)>100000))throw new Error("Objet non pris en charge dans la bibliothèque.");
  ids.add(el.id);
  delete el.layerId;delete el.locked;delete el.groupId;delete el.connectSource;
  el.interactions=[];el.animations=[];
  if(el.quiz){el.quiz.gotoCorrect=null;el.quiz.gotoWrong=null;for(const q of el.quiz.questions||[]){delete q.gotoCorrect;delete q.gotoWrong;}}
  const stack=[el];
  while(stack.length){
   const obj=stack.pop();if(!obj||typeof obj!=="object")continue;
   for(const [key,value] of Object.entries(obj)){
    if(["__proto__","prototype","constructor"].includes(key))throw new Error("Objet invalide.");
    if(["src","fileUri","file_uri","image","link","url","href","file_id"].includes(key)&&typeof value==="string"&&value.trim())throw new Error("Les fichiers et liens externes ne sont pas pris en charge dans cette version.");
    if(typeof value==="string"&&/^(?:https?:|data:|blob:|file:|javascript:|\/\/)/i.test(value.trim())&&!["text","label","name","title","description","prompt","answer","explanation","note"].includes(key))throw new Error("Référence externe non prise en charge.");
    if(value&&typeof value==="object")stack.push(value);
   }
  }
 }
 for(const el of elements)if(el.chart?.sourceTableId&&!elements.some(e=>e.id===el.chart.sourceTableId&&e.type==="table"))delete el.chart.sourceTableId;
 return {elements};
}
export function componentCopies(content,{layerId,width,height,uid}){
 const {elements}=componentSnapshot(content.elements);
 // Bound rotated shapes as well, preserving original sizes and relative positions.
 const bounds=elements.map(e=>{
  const angle=(Number(e.rotation)||0)*Math.PI/180,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),w=c*e.w+s*e.h,h=s*e.w+c*e.h;
  return {x:e.x+(e.w-w)/2,y:e.y+(e.h-h)/2,w,h};
 });
 const x0=Math.min(...bounds.map(e=>e.x)),y0=Math.min(...bounds.map(e=>e.y)),x1=Math.max(...bounds.map(e=>e.x+e.w)),y1=Math.max(...bounds.map(e=>e.y+e.h));
 if(x1-x0>width||y1-y0>height)throw new Error("Le composant dépasse le format de la page. Agrandissez la page avant de l’insérer.");
 const dx=(width-(x1-x0))/2-x0,dy=(height-(y1-y0))/2-y0;
 const ids=new Map(elements.map(e=>[e.id,uid()]));
 const group=elements.length>1?uid():null;
 return elements.map(e=>({...e,id:ids.get(e.id),layerId,groupId:group,locked:false,visible:e.visible!==false,x:e.x+dx,y:e.y+dy,...(e.chart?{chart:{...e.chart,sourceTableId:ids.get(e.chart.sourceTableId)||undefined}}:{})}));
}
