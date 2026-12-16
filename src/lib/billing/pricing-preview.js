// Only the approved EUR launch prices are advertised. Other admin prices
// do not silently inherit an annual discount. This is display-only, not billing.
export function annualPreview(monthlyCents,currency) {
 if(monthlyCents!==299||currency!=="EUR")return null;
 const annualCents=2988;
 return {annualCents,monthlyEquivalentCents:249,savingsCents:monthlyCents*12-annualCents,discountPercent:Math.round((1-annualCents/(monthlyCents*12))*100)};
}

// A needs simulator compares published plan limits, never sells optional credits.
export function planLimit(plan,key){
 const n=plan?.quotas?.[key],t=plan?.technical?.[key];
 const value=n===-1||n==null?t:n;
 return Number.isSafeInteger(value)&&value>=0?value:null;
}
export function recommendPlan(plans,{projects,ai,premium}){
 if(!Number.isSafeInteger(projects)||projects<0||!Number.isSafeInteger(ai)||ai<0)return null;
 const fits=plan=>{const p=planLimit(plan,"projects"),a=planLimit(plan,"ai_generations_per_month");return p!==null&&a!==null&&projects<=p&&ai<=a;};
 if(!premium&&fits(plans?.free))return "free";
 if(fits(plans?.plus))return "plus";
 return null;
}
