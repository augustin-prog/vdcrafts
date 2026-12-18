// Money is always represented in integer cents. The animated value is decorative.
export const PRICE_MOTION_DURATION_MS=1250;
export function priceFrame(from,to,elapsed,duration=PRICE_MOTION_DURATION_MS){
 if(!Number.isSafeInteger(from)||from<0||!Number.isSafeInteger(to)||to<0||!Number.isFinite(elapsed)||elapsed>=duration)return to;
 return from+Math.sign(to-from)*Math.floor(Math.abs(to-from)*Math.max(0,elapsed)/duration);
}
export function nextPriceCent(from,to){
 if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to))return to;
 return from===to?to:from+Math.sign(to-from);
}
export function formatAnimatedMoney(cents,currency="EUR",lang="fr",compactWhole=false){
 const decimals=compactWhole&&cents%100===0?0:2;
 try{return new Intl.NumberFormat(lang==="en"?"en-GB":"fr-FR",{style:"currency",currency,minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(cents/100);}
 catch{return (cents/100).toFixed(decimals)+" "+currency;}
}
export function magneticOffset(x,y,width,height,max=10){
 if(![x,y,width,height,max].every(Number.isFinite)||width<=0||height<=0)return {x:0,y:0};
 return {x:Math.max(-max,Math.min(max,(x/width-.5)*max*2)),y:Math.max(-max*.65,Math.min(max*.65,(y/height-.5)*max*1.3))};
}
