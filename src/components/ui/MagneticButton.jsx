import {useRef} from "react";
import {magneticOffset} from "@/lib/ui-price-motion.js";
import {cn} from "@/lib/utils";

/** Stationary hit target: only the inner visual surface follows the mouse. */
export default function MagneticButton({children,className,visualClassName,disabled,...props}){
 const visual=useRef(null);
 const reset=()=>{visual.current?.style.setProperty("--mx","0px");visual.current?.style.setProperty("--my","0px");};
 const move=e=>{
  if(disabled||e.pointerType!=="mouse"||!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches){reset();return;}
  const r=e.currentTarget.getBoundingClientRect();
  const p=magneticOffset(e.clientX-r.left,e.clientY-r.top,r.width,r.height);
  visual.current?.style.setProperty("--mx",p.x.toFixed(2)+"px");
  visual.current?.style.setProperty("--my",p.y.toFixed(2)+"px");
 };
 return <button {...props} type={props.type||"button"} disabled={disabled} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset} onBlur={reset} className={cn("magnetic-target inline-flex rounded-xl disabled:opacity-70",className)}><span ref={visual} className={cn("magnetic-surface pointer-events-none flex w-full items-center justify-center gap-2",visualClassName)}>{children}</span></button>;
}
