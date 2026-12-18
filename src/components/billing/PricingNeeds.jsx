import { useState, useId } from "react";
import AnimatedPrice from "@/components/ui/AnimatedPrice";
import { SixMonthRate } from "@/components/billing/PlanCard";
import { primaryPeriodPrice, approvedPeriodPrice, planLimit, compatibilityByPlan } from "@/lib/billing/pricing-preview.js";
import { formatPrice } from "@/lib/billing/plans";

function UsageSlider({label,value,onChange,max,freeLimit,lang}){
 const id=useId(),en=lang==="en",pct=max?value/max:0;
 return <div className="space-y-2">
  <div className="flex items-center justify-between gap-2"><label htmlFor={id} className="text-sm font-semibold">{label}</label><span className="text-2xl font-extrabold tabular-nums text-primary">{value}</span></div>
  <div aria-hidden="true" className="flex h-12 items-end gap-[3px] overflow-hidden rounded-md border-b border-border">{Array.from({length:24},(_,i)=><span key={i} className={"pricing-usage-bar min-w-0 flex-1 rounded-t-sm "+(i<Math.ceil(pct*24)?"bg-primary":"bg-muted")} style={{height:(35+65*(i+1)/24)+"%",transform:i<Math.ceil(pct*24)?"scaleY(1)":"scaleY(.56)"}}/>)}</div>
  <input id={id} type="range" min={0} max={max} step={1} value={value} onChange={e=>onChange(Number(e.target.value))} className="h-6 w-full cursor-pointer accent-primary"/>
  <div className="flex justify-between gap-2 text-xs text-muted-foreground"><span>0</span><span>{en?"Current Free limit":"Limite Free actuelle"} : {freeLimit??"—"}</span><span>{max}</span></div>
 </div>;
}
export default function PricingNeeds({plans,period="monthly",lang}){
 const L=(fr,en)=>lang==="en"?en:fr;
 const [projects,setProjects]=useState(0),[ai,setAi]=useState(0),[hd,setHd]=useState(false),[timeline,setTimeline]=useState(false),[automation,setAutomation]=useState(false),[video,setVideo]=useState("none");
 // Slider ranges are input bounds, not proposed Premium quotas.
 const maxProjects=Math.max(planLimit(plans?.free,"projects")??0,planLimit(plans?.plus,"projects")??0,1000);
 const maxAi=Math.max(planLimit(plans?.free,"ai_generations_per_month")??0,planLimit(plans?.plus,"ai_generations_per_month")??0,500);
 const p=Math.min(projects,maxProjects),a=Math.min(ai,maxAi);
 const result=compatibilityByPlan(plans,{projects:p,ai:a,hd,timeline,automation,video});
 const currency=plans?.plus?.currency||"EUR";
 const items=[
  {id:"free",name:"Free",price:{monthlyEquivalentCents:0,totalCents:0,months:1},currency:"EUR"},
  {id:"plus",name:"Pro",price:primaryPeriodPrice("pro",period,plans?.plus?.price_cents,currency),sixMonthPrice:approvedPeriodPrice("pro","semiannual",plans?.plus?.price_cents,currency),currency},
  {id:"premium",name:"Premium",price:primaryPeriodPrice("premium",period),sixMonthPrice:approvedPeriodPrice("premium","semiannual"),currency:"EUR"},
 ];
 const videoId=useId();
 return <section className="mt-8 rounded-2xl border border-border bg-card p-4 sm:p-6">
  <h2 className="text-xl font-extrabold">{L("Comparer les offres selon vos besoins","Compare plans for your needs")}</h2>
  <p className="mt-1 text-sm text-muted-foreground">{L("Toutes les offres sont comparées sans classement. Les limites actuelles Free/Pro servent de référence ; les quotas définitifs IA et vidéo, ainsi que les limites Premium, restent à valider.","All plans are compared without ranking. Current Free/Pro limits are the reference; final AI and video quotas and Premium limits are pending.")}</p>
  <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
   <div className="space-y-5">
    <UsageSlider label={L("Supports en ligne","Online projects")} value={p} onChange={setProjects} max={maxProjects} freeLimit={planLimit(plans?.free,"projects")} lang={lang}/>
    <UsageSlider label={L("Réponses IA générées par mois","AI-generated answers per month")} value={a} onChange={setAi} max={maxAi} freeLimit={planLimit(plans?.free,"ai_generations_per_month")} lang={lang}/>
    <fieldset className="space-y-2 border-t border-border pt-3"><legend className="text-sm font-bold">{L("Fonctions souhaitées (cibles)","Desired features (planned)")}</legend>
     {[[hd,setHd,L("Exports HD","HD exports")],[timeline,setTimeline,L("Timeline de production complète","Full production timeline")],[automation,setAutomation,L("Automatisation et exports par lots","Automation and batch exports")]].map(([v,set,label])=><label key={label} className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"><span>{label}</span><input type="checkbox" checked={v} onChange={e=>set(e.target.checked)} className="peer sr-only"/><span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-muted-foreground/30 transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"/></label>)}
    </fieldset>
    <div><label className="mb-1 block text-sm font-semibold" htmlFor={videoId}>{L("Besoin vidéo","Video needs")}</label><select id={videoId} value={video} onChange={e=>setVideo(e.target.value)} className="w-full rounded-lg border border-border bg-background p-3 text-sm"><option value="none">{L("Aucun","None")}</option><option value="720">{L("Découverte / 720p","Preview / 720p")}</option><option value="1080">1080p</option><option value="4k">4K</option></select></div>
   </div>
   <div className="grid gap-3" aria-live="polite">
    {items.map(item=>{
      const state=result[item.id],price=item.price;
      const label=state==="yes"?L("Compatible selon les limites actuelles","Fits current reference limits"):state==="no"?L("Ne couvre pas ces besoins","Does not cover these needs"):L("Compatibilité à confirmer","Compatibility pending");
      return <article key={item.id} className="rounded-xl border border-border bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{item.name}</h3><span className="text-xs font-semibold">{label}</span></div>
        <p className="mt-2 text-lg font-bold tabular-nums">{price?<><AnimatedPrice cents={price.monthlyEquivalentCents} currency={item.currency} lang={lang}/><span className="ml-1 text-xs font-normal text-muted-foreground">{L("/ mois","/ month")}</span></>:L("Tarif à confirmer","Price pending")}</p>
        {price&&item.id!=="free"&&<p className="mt-1 text-xs text-muted-foreground">{formatPrice(price.totalCents,item.currency,lang)} {price.months===12?L("par an","per year"):L("par mois","per month")} · {L("En préparation","In preparation")}</p>}
        {item.id!=="free"&&<SixMonthRate price={item.sixMonthPrice} currency={item.currency} lang={lang} compact/>}
        {item.id==="premium"&&<p className="mt-1 text-xs text-muted-foreground">{L("Offre future : aucun plafond chiffré n’est encore validé.","Future plan: numerical limits are not yet approved.")}</p>}
      </article>;
    })}
    <p className="text-xs text-muted-foreground">{L("Vidéo et crédits additionnels restent à valider. Aucun achat ni paiement déclenché.","Video and extra credits are pending validation. No purchase or payment is triggered.")}</p>
   </div>
  </div>
 </section>;
}
