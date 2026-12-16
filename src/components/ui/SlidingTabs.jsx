import {useEffect,useRef,useState} from "react";
import {cn} from "@/lib/utils";
/** One indicator follows both position and width of the actual selected button. */
export default function SlidingTabs({items,value,onChange,label,className}){
 const root=useRef(null);
 const [thumb,setThumb]=useState(null);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const measure=()=>{const active=el.querySelector('[aria-pressed="true"]');if(!active)return;const next={x:active.offsetLeft,w:active.offsetWidth};setThumb(old=>old?.x===next.x&&old?.w===next.w?old:next);};
  measure();
  const observer=typeof ResizeObserver==="function"?new ResizeObserver(measure):null;
  observer?.observe(el);for(const b of el.querySelectorAll("button"))observer?.observe(b);
  window.addEventListener("resize",measure);
  return()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
 },[value,items.length]);
 return <div ref={root} role="group" aria-label={label} className={cn("relative flex rounded-xl border border-border bg-muted p-1",className)}>
  {thumb&&<span aria-hidden="true" className="motion-tab-thumb pointer-events-none absolute inset-y-1 left-0 rounded-lg bg-primary shadow-sm" style={{width:thumb.w,transform:"translateX("+thumb.x+"px)"}}/>}
  {items.map(([id,text])=><button type="button" key={id} aria-pressed={id===value} onClick={()=>onChange(id)} className={cn("ui-press relative z-10 min-h-11 min-w-0 flex-auto rounded-lg px-2 py-2 text-center text-xs font-semibold transition-colors sm:px-4 sm:text-sm",id===value?thumb?"text-primary-foreground":"bg-primary text-primary-foreground":"text-muted-foreground")}>{text}</button>)}
 </div>;
}
