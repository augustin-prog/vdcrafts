// Decorative animation only: never use interpolated values in calculations.
export const COUNT_DURATION = 850;
export function countFrame(from,to,elapsed) {
  if(!Number.isSafeInteger(from)||from<0||!Number.isSafeInteger(to)||to<0||!Number.isFinite(elapsed)||elapsed>=COUNT_DURATION)return to;
  const t=Math.max(0,elapsed)/COUNT_DURATION;
  return Math.round(from+(to-from)*(t*t*(3-2*t)));
}
export function movePage(previous,index){
  if(!Number.isInteger(index)||index<0||index===previous.index)return previous;
  return {index,direction:index<previous.index?"backward":"forward"};
}
export function pageTransitionClass(transition,direction){
  if(!["fade","slide","zoom","rise"].includes(transition))return "";
  return "page-transition page-transition-"+(transition==="slide"&&direction==="backward"?"slide-backward":transition);
}

// Arrow keys change slides; Space advances interaction steps. Never hijack text fields.
export function presentationKey(key,{editing=false,button=false,popup=false,modified=false}={}) {
 if(editing||popup||modified)return null;
 if(key==="ArrowRight"||key==="PageDown")return "next-page";
 if(key==="ArrowLeft"||key==="PageUp")return "previous-page";
 if((key===" "||key==="Spacebar")&&!button)return "next-step";
 return null;
}
