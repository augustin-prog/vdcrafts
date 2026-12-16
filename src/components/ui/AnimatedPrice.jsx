import {useEffect,useRef,useState} from "react";
import {formatAnimatedMoney,nextPriceCent,priceFrame} from "@/lib/ui-price-motion.js";

/** Only presentation is animated. The accessible value and billing stay exact. */
export default function AnimatedPrice({cents,currency="EUR",lang="fr"}){
 const [shown,setShown]=useState(cents);
 const current=useRef(cents);
 useEffect(()=>{
  let timer=0,stopped=false;
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const show=n=>{current.current=n;setShown(n);};
  const finish=()=>{stopped=true;clearTimeout(timer);show(cents);};
  const from=current.current;
  if(media.matches||!Number.isSafeInteger(cents)||!Number.isSafeInteger(from)||from===cents){finish();return;}
  const start=performance.now(),small=Math.abs(cents-from)<=100;
  const tick=()=>{
   if(stopped)return;
   if(media.matches||document.hidden){finish();return;}
   const next=small?nextPriceCent(current.current,cents):priceFrame(from,cents,performance.now()-start);
   show(next);
   if(next!==cents)timer=window.setTimeout(tick,small?22:16);
  };
  timer=window.setTimeout(tick,small?22:16);
  const preferenceChanged=()=>{if(media.matches)finish();};
  const visibility=()=>{if(document.hidden)finish();};
  media.addEventListener?.("change",preferenceChanged);
  document.addEventListener("visibilitychange",visibility);
  return()=>{stopped=true;clearTimeout(timer);media.removeEventListener?.("change",preferenceChanged);document.removeEventListener("visibilitychange",visibility);};
 },[cents]);
 const format=n=>formatAnimatedMoney(n,currency,lang);
 return <span className="inline-block whitespace-nowrap tabular-nums"><span className="sr-only">{format(cents)}</span><span aria-hidden="true" className="motion-reduce:hidden">{format(shown)}</span><span aria-hidden="true" className="hidden motion-reduce:inline">{format(cents)}</span></span>;
}
