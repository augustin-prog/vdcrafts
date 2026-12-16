import {useState,useId} from "react";
import AnimatedPrice from "@/components/ui/AnimatedPrice";
import AnimatedCount from "@/components/ui/AnimatedCount";
import {planLimit,recommendPlan} from "@/lib/billing/pricing-preview.js";
import {formatPrice} from "@/lib/billing/plans";

function UsageSlider({label,value,onChange,max,freeLimit,lang}){
 const id=useId(),en=lang==="en",pct=max?value/max:0;
 return <div className="space-y-2">
  <div className="flex items-center justify-between gap-2"><label htmlFor={id} className="text-sm font-semibold">{label}</label><span className="text-2xl font-extrabold tabular-nums text-primary">{value}</span></div>
  <div aria-hidden="true" className="flex h-12 items-end gap-[3px] overflow-hidden rounded-md border-b border-border">{Array.from({length:24},(_,i)=><span key={i} className={"pricing-usage-bar min-w-0 flex-1 rounded-t-sm "+(i<Math.ceil(pct*24)?"bg-primary":"bg-muted")} style={{height:(35+65*(i+1)/24)+"%",transform:i<Math.ceil(pct*24)?"scaleY(1)":"scaleY(.56)"}}/>)}</div>
  <input id={id} type="range" min={0} max={max} step={1} value={value} onChange={e=>onChange(Number(e.target.value))} className="h-6 w-full cursor-pointer accent-primary"/>
  <div className="flex justify-between gap-2 text-xs text-muted-foreground"><span>0</span><span>{en?"Free limit":"Limite Free"} : {freeLimit??"—"}</span><span>{max}</span></div>
 </div>;
}
export default function PricingNeeds({plans,yearly,annual,lang}){
 const en=lang==="en",L=(fr,english)=>en?english:fr;
 const [projects,setProjects]=useState(0),[ai,setAi]=useState(0),[hd,setHd]=useState(false),[advanced,setAdvanced]=useState(false);
 const maxProjects=Math.max(planLimit(plans?.free,"projects")??0,planLimit(plans?.plus,"projects")??0,1);
 const maxAi=Math.max(planLimit(plans?.free,"ai_generations_per_month")??0,planLimit(plans?.plus,"ai_generations_per_month")??0,1);
 const p=Math.min(projects,maxProjects),a=Math.min(ai,maxAi);
 const recommended=recommendPlan(plans,{projects:p,ai:a,premium:hd||advanced});
 const price=recommended==="free"?0:recommended==="plus"?(yearly&&annual?annual.monthlyEquivalentCents:plans.plus.price_cents):null;
 const currency=plans?.plus?.currency||"EUR";
 return <section className="mt-8 rounded-2xl border border-border bg-card p-4 sm:p-6">
  <h2 className="text-xl font-extrabold">{L("Trouvez l’offre adaptée à vos besoins","Find a plan that fits your needs")}</h2>
  <p className="mt-1 text-sm text-muted-foreground">{L("Ajustez votre utilisation et vos besoins. Les montants sont prévisionnels ; aucun achat ni supplément n’est déclenché.","Adjust your expected usage and needs. Prices are planned; no purchase or extra charge is triggered.")}</p>
  <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(230px,0.65fr)]">
   <div className="space-y-5">
    <UsageSlider label={L("Supports en ligne","Online projects")} value={p} onChange={setProjects} max={maxProjects} freeLimit={planLimit(plans?.free,"projects")} lang={lang}/>
    <UsageSlider label={L("Réponses IA générées par mois","AI-generated answers per month")} value={a} onChange={setAi} max={maxAi} freeLimit={planLimit(plans?.free,"ai_generations_per_month")} lang={lang}/>
    <fieldset className="space-y-2 border-t border-border pt-3"><legend className="text-sm font-bold">{L("Fonctions souhaitées (Pro prévu)","Desired features (planned Pro)")}</legend>
     {[[hd,setHd,L("Exports HD","HD exports")],[advanced,setAdvanced,L("Animations avancées complètes","Full advanced animations")]].map(([v,set,label])=><label key={label} className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"><span>{label}</span><input type="checkbox" checked={v} onChange={e=>set(e.target.checked)} className="peer sr-only"/><span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-muted-foreground/30 transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"/></label>)}
    </fieldset>
   </div>
   <div className="flex flex-col justify-center rounded-xl border border-primary/40 bg-primary/5 p-4">
    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{L("Offre estimée","Estimated plan")}</span>
    <p className="mt-2 text-xl font-extrabold" aria-live="polite">{recommended==="free"?"Free":recommended==="plus"?"Pro":L("Hors limites","Outside limits")}</p>
    {price!==null?<><p className="mt-3 text-3xl font-extrabold text-primary"><AnimatedPrice cents={price} currency={currency} lang={lang}/><span className="ml-1 text-sm text-muted-foreground">{L("/ mois","/ month")}</span></p><p className="mt-2 text-xs font-medium text-muted-foreground">{recommended==="free"?L("Gratuit, sans abonnement payant.","Free, no paid subscription."):yearly&&annual?L(`${formatPrice(annual.annualCents,currency,lang)} par an (prévisionnel)`,`${formatPrice(annual.annualCents,currency,lang)} per year (planned)`):L("Tarif mensuel prévisionnel.","Planned monthly price.")}</p></>:<p className="mt-3 text-sm">{L("Aucune offre ne couvre ces besoins. Aucun prix supplémentaire n’est défini.","No plan covers these needs. No additional price has been set.")}</p>}
    <div className="mt-4 space-y-2 border-t border-border pt-3 text-xs"><p>{L("Supports demandés","Requested projects")} : <strong>{p}</strong></p><p>{L("Réponses IA demandées","Requested AI answers")} : <strong>{a}</strong></p><p>{L("Options sélectionnées","Selected features")} : <strong><AnimatedCount value={Number(hd)+Number(advanced)}/></strong></p></div>
    <p className="mt-4 text-xs text-muted-foreground">{L("Les futurs crédits additionnels ne sont pas encore tarifés. Pro n’est pas ouvert au public.","Future extra credits are not priced yet. Pro is not publicly available.")}</p>
   </div>
  </div>
 </section>;
}
