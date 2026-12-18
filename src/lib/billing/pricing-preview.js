// Validated commercial display only. Not a checkout or entitlement authority.
const PERIOD_MONTHS = Object.freeze({ monthly: 1, semiannual: 6, annual: 12 });
const TOTALS = Object.freeze({
  pro: Object.freeze({ monthly: 299, semiannual: 1600, annual: 2988 }),
  premium: Object.freeze({ monthly: 699, semiannual: 3900, annual: 7188 }),
});

export function approvedPeriodPrice(tier, period, monthlyCents=299, currency="EUR"){
 if(!Object.hasOwn(TOTALS,tier)||!Object.hasOwn(PERIOD_MONTHS,period))return null;
 const months=PERIOD_MONTHS[period];
 // Do not apply approved EUR discounts to another admin-configured price.
 if(tier==="pro"&&(!Number.isSafeInteger(monthlyCents)||monthlyCents<0))return null;
 if(tier==="pro"&&period!=="monthly"&&(monthlyCents!==299||currency!=="EUR"))return null;
 const reference=tier==="pro"?monthlyCents:TOTALS.premium.monthly;
 const totalCents=tier==="pro"&&period==="monthly"?reference:TOTALS[tier][period];
 const savingsCents=reference*months-totalCents;
 return {months,totalCents,monthlyEquivalentCents:Math.round(totalCents/months),
  approximate:totalCents%months!==0,savingsCents,
  discountPercent:reference>0?Math.round(savingsCents*100/(reference*months)):0};
}
// Only comparable monthly rates belong in the main selector. Six-month totals are separate.
export const PRIMARY_BILLING_PERIODS=Object.freeze(["monthly","annual"]);
export function primaryPeriodPrice(tier,period,monthlyCents=299,currency="EUR"){
 return PRIMARY_BILLING_PERIODS.includes(period)?approvedPeriodPrice(tier,period,monthlyCents,currency):null;
}
// The six-month offer is displayed as its exact total, never as a monthly equivalent.
export function displayPeriodPrice(price){
 if(!price)return null;
 const isSixMonths=price.months===6;
 return {cents:isSixMonths?price.totalCents:price.monthlyEquivalentCents,unit:isSixMonths?"sixMonths":"month",compactWhole:isSixMonths};
}
export function annualPreview(monthlyCents,currency){
 const p=approvedPeriodPrice("pro","annual",monthlyCents,currency);
 if(!p)return null;
 return {annualCents:p.totalCents,monthlyEquivalentCents:p.monthlyEquivalentCents,savingsCents:p.savingsCents,discountPercent:p.discountPercent};
}

// Compare every offer with configured limits without ranking. Premium's
// numerical limits are not yet approved: compatibility remains pending.
export function planLimit(plan,key){
 const n=plan?.quotas?.[key],t=plan?.technical?.[key];
 const value=n===-1||n==null?t:n;
 return Number.isSafeInteger(value)&&value>=0?value:null;
}
export function compatibilityByPlan(plans,{projects,ai,hd=false,timeline=false,automation=false,video="none"}){
 const valid=Number.isSafeInteger(projects)&&projects>=0&&Number.isSafeInteger(ai)&&ai>=0&&["none","720","1080","4k"].includes(video);
 const assess=(plan)=>{
   const p=planLimit(plan,"projects"),a=planLimit(plan,"ai_generations_per_month");
   if((p!==null&&projects>p)||(a!==null&&ai>a))return "no";
   return p===null||a===null?"pending":"yes";
 };
 if(!valid)return {free:"pending",plus:"pending",premium:"pending"};
 const freeUnsupported=hd||timeline||automation||video==="1080"||video==="4k";
 const plusUnsupported=automation||video==="4k";
 const free=freeUnsupported?"no":assess(plans?.free);
 const plus=plusUnsupported?"no":assess(plans?.plus);
 return {
  free:free==="yes"&&video!=="none"?"pending":free,
  plus:plus==="yes"&&video!=="none"?"pending":plus,
  premium:"pending",
 };
}
// Backward compatibility only; public UI uses compatibilityByPlan.
export function recommendPlan(plans,{projects,ai,premium}){
 const result=compatibilityByPlan(plans,{projects,ai,hd:premium});
 return result.free==="yes"?"free":result.plus==="yes"?"plus":null;
}
