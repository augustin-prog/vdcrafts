import { questionIssues } from "./quiz-logic.js";
import { readScale } from "./scale.js";
export function inspectDocument(doc) {
 const issues=[],max=200;
 const add=(code,page,element,detail)=>{if(issues.length<max)issues.push({code,pageId:page?.id,elementId:element?.id,detail});};
 const pages=Array.isArray(doc?.pages)?doc.pages:[];
 const W=doc?.settings?.width,H=doc?.settings?.height;
 if(!Number.isFinite(W)||!Number.isFinite(H)||W<=0||H<=0)add("pageSize");
 if(doc?.settings?.measurementScale!=null&&!readScale(doc.settings.measurementScale))add("scale");
 const seenPages=new Set();
 for(const p of pages){
  if(issues.length>=max)break;
  if(!p||typeof p.id!=="string"){add("invalidPage");continue;}
  if(seenPages.has(p.id))add("duplicatePage",p);
  seenPages.add(p.id);
  const elements=Array.isArray(p.elements)?p.elements:[],layers=Array.isArray(p.layers)?p.layers:[];
  const ids=new Map(elements.filter(Boolean).map(e=>[e.id,e])),layerIds=new Set(layers.filter(Boolean).map(l=>l.id)),seen=new Set();
  for(const e of elements){
   if(issues.length>=max)break;
   if(!e||typeof e.id!=="string"){add("invalidElement",p);continue;}
   if(seen.has(e.id))add("duplicateElement",p,e);
   seen.add(e.id);
   if(!layerIds.has(e.layerId))add("layer",p,e);
   if(![e.x,e.y,e.w,e.h,e.rotation??0].every(Number.isFinite)||e.w<0||e.h<0)add("geometry",p,e);
   else if(e.visible!==false && Number.isFinite(W)&&Number.isFinite(H)){
    const a=(e.rotation||0)*Math.PI/180, w=Math.abs(Math.cos(a))*e.w+Math.abs(Math.sin(a))*e.h,h=Math.abs(Math.sin(a))*e.w+Math.abs(Math.cos(a))*e.h;
    const x=e.x+(e.w-w)/2,y=e.y+(e.h-h)/2;
    if(x < -0.5 || y < -0.5 || x+w>W+0.5 || y+h>H+0.5)add("outside",p,e);
   }
   if(e.type==="chart"&&e.chart?.sourceTableId&&ids.get(e.chart.sourceTableId)?.type!=="table")add("chartLink",p,e);
   if(e.type==="quiz"){
    const qs=Array.isArray(e.quiz?.questions)?e.quiz.questions:[];
    if(!qs.length)add("emptyQuiz",p,e);
    const qids=new Set();
    for(let i=0;i<qs.length;i++){
     const q=qs[i];
     if(!q||typeof q.id!=="string"||qids.has(q.id)||questionIssues(q).length)add("quizQuestion",p,e,i+1);
     qids.add(q?.id);
    }
    for(const key of ["gotoCorrect","gotoWrong"]){const v=e.quiz?.[key];if(v!=null&&(!Number.isInteger(v)||v<0||v>=pages.length))add("quizDestination",p,e);}
   }
  }
 }
 return {issues,limited:issues.length>=max};
}
