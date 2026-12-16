// Only the approved EUR launch prices are advertised. Other admin prices
// do not silently inherit an annual discount. This is display-only, not billing.
export function annualPreview(monthlyCents,currency) {
 if(monthlyCents!==299||currency!=="EUR")return null;
 const annualCents=2988;
 return {annualCents,monthlyEquivalentCents:249,savingsCents:monthlyCents*12-annualCents,discountPercent:Math.round((1-annualCents/(monthlyCents*12))*100)};
}
