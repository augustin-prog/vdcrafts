import {useEffect,useRef,useState} from "react";
import {countFrame,COUNT_DURATION} from "@/lib/ui-motion.js";

const canAnimate=value=>Number.isSafeInteger(value)&&value>=0;
export default function AnimatedCount({value}){
 const initial=canAnimate(value)?0:value;
 const [frame,setFrame]=useState(()=>({target:value,number:initial}));
 const displayed=useRef(initial);
 useEffect(()=>{
  let request=0;
  let stopped=false;
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const target=value,from=displayed.current;
  const show=number=>{displayed.current=number;setFrame({target,number});};
  const finish=()=>{stopped=true;cancelAnimationFrame(request);show(target);};
  if(media.matches||!canAnimate(target)||!canAnimate(from)||from===target){finish();return;}
  show(from);
  let start;
  const tick=now=>{
   if(stopped)return;
   if(start===undefined)start=now;
   if(media.matches||now-start>=COUNT_DURATION){finish();return;}
   show(countFrame(from,target,now-start));
   request=requestAnimationFrame(tick);
  };
  request=requestAnimationFrame(tick);
  const preferenceChanged=()=>{if(media.matches)finish();};
  media.addEventListener?.("change",preferenceChanged);
  return()=>{stopped=true;cancelAnimationFrame(request);media.removeEventListener?.("change",preferenceChanged);};
 },[value]);
 return <span className="tabular-nums"><span className="sr-only">{value}</span><span className="motion-reduce:hidden" aria-hidden="true">{canAnimate(value)?frame.number:value}</span><span className="hidden motion-reduce:inline" aria-hidden="true">{value}</span></span>;
}
