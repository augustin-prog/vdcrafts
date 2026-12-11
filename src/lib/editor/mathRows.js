import { parseRational, rational, operate, exact, decimal, compare, boundedInt, gcd, factors, power, fractionParts, mathDefaults } from "./mathModels.js";

export const LIMITS={place:[1,6],line:[2,12],fraction:[1,6],calc:[2,8],divisibility:[2,8],power:[1,6],ratio:[2,8]};
const symbols={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-"};
export function normalizePowerText(raw) {
 return String(raw??"").trim().replace(/−/g,"-").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g,seq=>"^"+[...seq].map(c=>symbols[c]).join("")).replace(/,/g,".").replace(/\s+/g,"");
}
export function terminatingDecimal(v) {
 let d=v.d, twos=0,fives=0;
 while(d%2n===0n){d/=2n;twos++}
 while(d%5n===0n){d/=5n;fives++}
 if(d!==1n)throw Error("non-terminating");
 const places=Math.max(twos,fives);
 if(places>24)throw Error("out-of-range");
 const n=v.n*2n**BigInt(places-twos)*5n**BigInt(places-fives);
 const digits=String(n<0n?-n:n).padStart(places+1,"0");
 const text=(n<0n?"-":"")+(places?digits.slice(0,-places)+"."+digits.slice(-places):digits);
 if(text.replace(/[-.]/g,"").length>28)throw Error("out-of-range");
 return text;
}
export function placeExpression(raw) {
 const s=normalizePowerText(raw);
 if(s.length>40)throw Error("invalid-number");
 const numeric="[+-]?\\d{1,8}(?:\\.\\d{1,6})?";
 const sci=s.match(new RegExp("^("+numeric+")(?:[eE]|[×*]10\\^)([+-]?\\d{1,2})$"));
 const pow=s.match(new RegExp("^(?:\\(("+numeric+")\\)|("+numeric+"))\\^([+-]?\\d{1,2})$"));
 let value,text;
 if(sci){value=operate(parseRational(sci[1]),power(rational(10n),boundedInt(sci[2],-12,12)),"*");text=terminatingDecimal(value);}
 else if(pow){
   const base=parseRational(pow[1]||pow[2]);const e=boundedInt(pow[3],-12,12);
   // -2^2 means -(2^2); (-2)^2 means (+4).
   value=pow[2]?.startsWith("-")?operate(rational(-1n),power(rational(-base.n,base.d),e),"*"):power(base,e);
   text=terminatingDecimal(value);
 }else{value=parseRational(s);if(s.includes("/"))throw Error("invalid-number");text=s.replace(/^\+/,"");}
 const [whole,part=""]=text.replace(/^-/,"").split(".");
 return {text,exact:exact(value),digits:[...whole,...part].map((digit,i)=>({digit,exponent:whole.length-i-1}))};
}
export function rowsOf(state) {
 const s={...mathDefaults(state?.kind),...state};
 const kind=s.kind,limit=LIMITS[kind]||LIMITS.place;
 const legacy=kind==="place"?[[s.a]]:kind==="fraction"||kind==="power"?[[s.a,s.b]]:kind==="ratio"?[[s.a,s.b],[s.c,""]]:[[s.a],[s.b]];
 const width=["fraction","power","ratio"].includes(kind)?2:1;
 if(!Array.isArray(s.rows))return legacy;
 const rows=s.rows.slice(0,limit[1]).map(row=>Array.from({length:width},(_,i)=>String(Array.isArray(row)?row[i]??"": "").slice(0,40)));
 while(rows.length<limit[0])rows.push(Array(width).fill(""));
 return rows;
}
export function operatorsOf(s, count) {
 const valid=["+","-","*","/"];
 return Array.from({length:count-1},(_,i)=>valid.includes(s.ops?.[i])?s.ops[i]:valid.includes(s.op)?s.op:"+");
}
export function resizeRows(s,count) {
 const rows=rowsOf(s), [min,max]=LIMITS[s.kind]||LIMITS.place;
 const size=Math.max(min,Math.min(max,Math.trunc(count)||min));
 const width=rows[0].length;
 while(rows.length<size)rows.push(Array(width).fill(""));
 return rows.slice(0,size);
}
export function multiCalculate(rows,ops) {
 const values=rows.map(row=>parseRational(row[0]));
 const terms=[values[0]], low=[],steps=[];
 for(let i=0;i<ops.length;i++){
  const op=ops[i],b=values[i+1];
  if(op==="*"||op==="/"){const a=terms.pop(),r=operate(a,b,op);steps.push("("+exact(a)+") "+op+" ("+exact(b)+") = "+exact(r));terms.push(r);}
  else{low.push(op);terms.push(b);}
 }
 let result=terms[0];
 for(let i=0;i<low.length;i++){const a=result,b=terms[i+1];result=operate(a,b,low[i]);steps.push("("+exact(a)+") "+low[i]+" ("+exact(b)+") = "+exact(result));}
 return {expression:values.map((v,i)=>(i?" "+ops[i-1]+" ":"")+"("+exact(v)+")").join(""),steps,value:exact(result),decimal:decimal(result)};
}
export function multiLine(rows) {
 const exactValues=rows.map(r=>parseRational(r[0]));
 const values=exactValues.map(v=>Number(v.n)/Number(v.d));
 const lo=Math.min(0,...values),hi=Math.max(0,...values),span=Math.max(2,hi-lo);
 const raw=span/7,p=10**Math.floor(Math.log10(raw)),step=[1,2,5,10].find(v=>v*p>=raw)*p;
 const min=Math.floor(lo/step)*step-step,max=Math.ceil(hi/step)*step+step;
 const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>Number((min+i*step).toPrecision(12)));
 const order=exactValues.map((v,i)=>({v,i})).sort((a,b)=>compare(a.v,b.v));
 const ranking=order.map((o,i)=>(i?(compare(order[i-1].v,o.v)===0?" = ":" < "):"")+String.fromCharCode(65+o.i)).join("");
 return {values,min,max,ticks,ranking};
}
export function multiFactors(rows) {
 const values=rows.map(r=>boundedInt(r[0],1,1000000));
 let g=BigInt(values[0]),l=g;
 for(const n of values.slice(1)){const b=BigInt(n);g=gcd(g,b);l=l/gcd(l,b)*b;}
 return {items:values.map(n=>({n,parts:factors(n)})),gcd:String(g),lcm:String(l)};
}
export function multiRatio(rows) {
 const a=parseRational(rows[0][0]),b=parseRational(rows[0][1]),k=operate(b,a,"/");
 const columns=rows.map(([x,y],i)=>{
  if(i===0)return {x:exact(a),y:exact(b),missing:null,valid:true};
  const hasX=x.trim()!=="",hasY=y.trim()!=="";
  if(!hasX&&!hasY)return {x:"?",y:"?",missing:"both",valid:null};
  if(hasX){const vx=parseRational(x),expected=operate(vx,k,"*");if(!hasY)return {x:exact(vx),y:exact(expected),missing:"y",valid:true};const vy=parseRational(y);return {x:exact(vx),y:exact(vy),missing:null,valid:compare(expected,vy)===0};}
  const vy=parseRational(y);if(k.n===0n)return {x:"?",y:exact(vy),missing:"x",valid:null};
  return {x:exact(operate(vy,k,"/")),y:exact(vy),missing:"x",valid:true};
 });
 return {columns,coefficient:exact(k),percent:decimal(operate(operate(operate(b,a,"-"),a,"/"),rational(100n),"*"))};
}
// Compact intrinsic layout, shared by renderer and properties. All coordinates in a 600-unit canvas.
export function mathViewHeight(kind,count) {
 return kind==="place"?66+count*116:kind==="fraction"?64+count*124:kind==="power"?64+count*112:kind==="calc"?143+Math.max(1,count-1)*30:kind==="divisibility"?135+count*32:kind==="line"?370:242;
}
// Exact fraction results can be larger than the input limits: parse the internal representation only.
function resultRational(text) {
 const m=String(text).match(/^(-?\d+)(?:\/(\d+))?$/);
 if(!m)throw Error("invalid-number");
 return rational(BigInt(m[1]),BigInt(m[2]||"1"));
}
export function displayExact(text, preferDecimal=true) {
 if(!preferDecimal)return String(text);
 try{return terminatingDecimal(resultRational(text));}catch{return String(text);}
}
export function scientificResult(text) {
 const v=resultRational(text);
 if(v.n===0n)return {coefficient:"0",exponent:0,approx:false};
 const n=v.n<0n?-v.n:v.n;
 let exponent=String(n).length-String(v.d).length;
 const below=exponent>=0?n<v.d*10n**BigInt(exponent):n*10n**BigInt(-exponent)<v.d;
 if(below)exponent--;
 let scaled=exponent>=0?rational(v.n,v.d*10n**BigInt(exponent)):rational(v.n*10n**BigInt(-exponent),v.d);
 let result=decimal(scaled,6);
 if(Math.abs(Number(result.text.replace("−","-")))>=10){exponent++;scaled=operate(scaled,rational(10n),"/");result=decimal(scaled,6);}
 return {coefficient:result.text,exponent,approx:result.approx};
}
export function powerDetails(base, exponent) {
 const a=parseRational(base),e=boundedInt(exponent,-12,12),r=power(a,e);
 const root=a.n<0n?null:Math.sqrt(Number(a.n)/Number(a.d));
 const nr=root===null?null:BigInt(Math.floor(Math.sqrt(Number(a.n))));
 const dr=BigInt(Math.floor(Math.sqrt(Number(a.d))));
 const rootValue=nr!==null&&nr*nr===a.n&&dr*dr===a.d?exact(rational(nr,dr)):null;
 return {base:exact(a),exponent:e,value:exact(r),root,rootExact:rootValue!==null,rootValue,scientific:scientificResult(exact(r))};
}
export function evaluateRows(s) {
 const rows=rowsOf(s);
 switch(s.kind){
 case "place":return rows.map(r=>placeExpression(r[0]));
 case "line":return multiLine(rows);
 case "fraction":return rows.map(r=>fractionParts(r[0],r[1]));
 case "calc":return multiCalculate(rows,operatorsOf(s,rows.length));
 case "divisibility":return multiFactors(rows);
 case "power":return rows.map(r=>powerDetails(r[0],r[1]));
 case "ratio":return multiRatio(rows);
 default:throw Error("unknown-tool");
 }
}
