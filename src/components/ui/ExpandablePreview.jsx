import {useId,useState} from "react";
import {ChevronDown} from "lucide-react";
export default function ExpandablePreview({label,closeLabel,children}){
 const [open,setOpen]=useState(false),id=useId();
 return <div className="mt-3 border-t border-border pt-2">
  <button type="button" className="ui-press flex w-full items-center justify-between gap-2 rounded-md py-1 text-left text-xs font-semibold text-primary" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(v=>!v)}>{open?closeLabel:label}<ChevronDown aria-hidden="true" className="expandable-chevron h-4 w-4 shrink-0" data-open={open}/></button>
  <div id={id} className="expandable-preview-grid" data-open={open} aria-hidden={!open}><div className="min-h-0 overflow-hidden"><div className="expandable-preview-body pt-2 text-xs leading-relaxed text-muted-foreground">{children}</div></div></div>
 </div>;
}
