import {useEffect,useRef,useState} from "react";
import {countFrame,COUNT_DURATION} from "@/lib/ui-motion.js";

export default function AnimatedCount({value}){
 const [frame,setFrame]=useState(null);
 const previous=useRef(0);
 useEffect(()=>{
  let request=0;
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const target=value,from=previous.current;
  previous.current=target;
  const finish=()=>{cancelAnimationFrame(request);setFrame(null);};
  if(media.matches||!Number.isSafeInteger(target)||target<0||!Number.isSafeInteger(from)||from<0||from===target){finish();return;}
  const start=performance.now();
  const tick=now=>{
   if(media.matches||now-start>=COUNT_DURATION){finish();return;}
   setFrame({target,number:countFrame(from,target,now-start)});
   request=requestAnimationFrame(tick);
  };
  request=requestAnimationFrame(tick);
  media.addEventListener?.("change",finish);
  return()=>{cancelAnimationFrame(request);media.removeEventListener?.("change",finish);};
 },[value]);
 return <span className="tabular-nums"><span className="sr-only">{value}</span><span aria-hidden="true">{frame?.target===value?frame.number:value}</span></span>;
}
