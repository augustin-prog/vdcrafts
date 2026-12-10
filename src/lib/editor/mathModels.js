// Deterministic local arithmetic; BigInt is never stored in project state.
export function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b!==0n){[a,b]=[b,a%b]}return a}

export function rational(n,d=1n){if(d===0n)throw Error("zero-denominator");if(d<0n){n=-n;d=-d}const g=gcd(n,d);return {n:n/g,d:d/g}}

export function parseRational(raw){const s=String(raw??"").trim().replace(/,/g,".");if(s.length>24)throw Error("invalid-number");const f=s.match(/^([+-]?\d{1,8})\s*\/\s*([+-]?\d{1,8})$/);if(f)return rational(BigInt(f[1]),BigInt(f[2]));const m=s.match(/^([+-]?)(\d{1,8})(?:\.(\d{1,6}))?$/);if(!m)throw Error("invalid-number");return rational(BigInt((m[1]==="-"?"-":"")+m[2]+(m[3]||"")),10n**BigInt((m[3]||"").length))}

export function operate(a,b,op){switch(op){case "+":return rational(a.n*b.d+b.n*a.d,a.d*b.d);case "-":return rational(a.n*b.d-b.n*a.d,a.d*b.d);case "*":return rational(a.n*b.n,a.d*b.d);case "/":return rational(a.n*b.d,a.d*b.n);default:throw Error("invalid-operation")}}

export function exact(v){return v.d===1n?String(v.n):`${v.n}/${v.d}`}

export function decimal(v,places=6){const sign=v.n<0n?"−":"";const a=v.n<0n?-v.n:v.n;const scale=10n**BigInt(places);const quotient=a*scale/v.d,rem=a*scale%v.d;const rounded=quotient+(rem*2n>=v.d?1n:0n);const s=String(rounded).padStart(places+1,"0");return {text:sign+s.slice(0,-places)+(s.slice(-places).replace(/0+$/,"")?"."+s.slice(-places).replace(/0+$/,""):""),approx:rem!==0n}}

export function compare(a,b){const x=a.n*b.d-b.n*a.d;return x<0n?-1:x>0n?1:0}

export function boundedInt(raw,min,max){if(!/^[+-]?\d{1,8}$/.test(String(raw??"").trim()))throw Error("invalid-integer");const n=Number(raw);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error("out-of-range");return n}

export function factors(n){const out=[];for(let p=2;p*p<=n;p++){while(n%p===0){out.push(p);n/=p}}if(n>1)out.push(n);return out}

export function factorInfo(a,b){const g=Number(gcd(BigInt(a),BigInt(b)));return {a:factors(a),b:factors(b),gcd:g,lcm:a/g*b,divides:b%a===0,prime:a>1&&factors(a).length===1}}

export function power(base,exponent){if(exponent===0&&base.n===0n)throw Error("undefined-power");const e=BigInt(Math.abs(exponent));return exponent<0?rational(base.d**e,base.n**e):rational(base.n**e,base.d**e)}

export function placeValue(raw){const s=String(raw??"").trim().replace(",",".");const m=s.match(/^([+-]?)(\d{1,8})(?:\.(\d{1,6}))?$/);if(!m)throw Error("invalid-number");const whole=m[2],part=m[3]||"";return {negative:m[1]==="-",digits:[...whole,...part].map((digit,i)=>({digit,exponent:whole.length-i-1})),value:exact(parseRational(s))}}

export function lineInfo(a,b){const values=[a,b].map(v=>Number(v.n)/Number(v.d));const span=Math.max(2,Math.abs(values[0]-values[1]),Math.abs(values[0]),Math.abs(values[1]));const raw=span/4;const p=10**Math.floor(Math.log10(raw));const step=[1,2,5,10].find(v=>v*p>=raw)*p;const min=Math.floor(Math.min(0,...values)/step)*step-step,max=Math.ceil(Math.max(0,...values)/step)*step+step;const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>Number((min+i*step).toPrecision(12)));return {min,max,ticks,values,comparison:compare(a,b)}}

export function fractionParts(n,d){const numerator=boundedInt(n,-99999999,99999999),denominator=boundedInt(d,1,99999999);const v=rational(BigInt(numerator),BigInt(denominator));return {numerator,denominator,value:exact(v),decimal:decimal(v),visible:denominator<=24&&Math.abs(numerator)<=4*denominator,wholes:Math.max(1,Math.ceil(Math.abs(numerator)/denominator))}}

export function scientific(raw){const s=String(raw??"").trim().replace(",",".");const m=s.match(/^([+-]?)(\d{1,8})(?:\.(\d{1,6}))?$/);if(!m)throw Error("invalid-number");const all=m[2]+(m[3]||"");const first=all.search(/[1-9]/);if(first===-1)return {coefficient:"0",exponent:0};const sig=all.slice(first).replace(/0+$/,"");return {coefficient:(m[1]==="-"?"−":"")+sig[0]+(sig.length>1?"."+sig.slice(1):""),exponent:m[2].length-first-1}}

export function evaluateMath(s){const kind=s.kind;switch(kind){case "place":return placeValue(s.a);case "line":return lineInfo(parseRational(s.a),parseRational(s.b));case "fraction":return fractionParts(s.a,s.b);case "calc":{const a=parseRational(s.a),b=parseRational(s.b),op=s.op||"+";const r=operate(a,b,op);const cross=op==="+"||op==="-"?`${a.n*b.d} ${op} ${b.n*a.d} / ${a.d*b.d}`:op==="*"?`(${a.n} × ${b.n}) / (${a.d} × ${b.d})`:`(${a.n} × ${b.d}) / (${a.d} × ${b.n})`;return {a:exact(a),b:exact(b),op,value:exact(r),decimal:decimal(r),step:op==="+"||op==="-"?`(${a.n*b.d} ${op} ${b.n*a.d}) / ${a.d*b.d}`:cross}}case "divisibility":return factorInfo(boundedInt(s.a,1,1000000),boundedInt(s.b,1,1000000));case "power":{const a=parseRational(s.a),e=boundedInt(s.b,-12,12),r=power(a,e);const root=a.n<0n?null:Math.sqrt(Number(a.n)/Number(a.d));let sci=null;try{sci=scientific(s.a)}catch{/* a fraction is not decimal input */}return {base:exact(a),exponent:e,value:exact(r),root,scientific:sci}}case "ratio":{const a=parseRational(s.a),b=parseRational(s.b),c=parseRational(s.c),k=operate(b,a,"/"),r=operate(c,k,"*"),pct=operate(operate(operate(b,a,"-"),a,"/"),rational(100n),"*");return {a:exact(a),b:exact(b),c:exact(c),coefficient:exact(k),value:exact(r),percent:exact(pct),percentDecimal:decimal(pct),decimal:decimal(r)}}default:throw Error("unknown-tool")}}
export const MATH_MODES = [
  {
    "kind": "place",
    "fr": "Numération",
    "en": "Place value",
    "hintFr": "Entiers et décimaux",
    "hintEn": "Whole numbers and decimals",
    "fields": [
      [
        "a",
        "Nombre",
        "Number",
        "1234,56"
      ]
    ]
  },
  {
    "kind": "line",
    "fr": "Droite graduée",
    "en": "Number line",
    "hintFr": "Relatifs et comparaison",
    "hintEn": "Signed numbers and comparison",
    "fields": [
      [
        "a",
        "Nombre A",
        "Number A",
        "-3"
      ],
      [
        "b",
        "Nombre B",
        "Number B",
        "1/2"
      ]
    ]
  },
  {
    "kind": "fraction",
    "fr": "Fractions visuelles",
    "en": "Visual fractions",
    "hintFr": "Bandes, équivalences et signes",
    "hintEn": "Fraction strips and equivalents",
    "fields": [
      [
        "a",
        "Numérateur",
        "Numerator",
        "3"
      ],
      [
        "b",
        "Dénominateur positif",
        "Positive denominator",
        "8"
      ]
    ]
  },
  {
    "kind": "calc",
    "fr": "Calcul exact",
    "en": "Exact arithmetic",
    "hintFr": "Quatre opérations, décimaux et fractions",
    "hintEn": "Four operations, decimals and fractions",
    "fields": [
      [
        "a",
        "Nombre A",
        "Number A",
        "1/3"
      ],
      [
        "b",
        "Nombre B",
        "Number B",
        "1/6"
      ]
    ]
  },
  {
    "kind": "divisibility",
    "fr": "Divisibilité",
    "en": "Divisibility",
    "hintFr": "Facteurs premiers, PGCD et PPCM",
    "hintEn": "Prime factors, GCD and LCM",
    "fields": [
      [
        "a",
        "Entier A (1 à 1 000 000)",
        "Integer A (1 to 1,000,000)",
        "36"
      ],
      [
        "b",
        "Entier B (1 à 1 000 000)",
        "Integer B (1 to 1,000,000)",
        "48"
      ]
    ]
  },
  {
    "kind": "power",
    "fr": "Puissances et racines",
    "en": "Powers and roots",
    "hintFr": "Exposants, racine carrée, écriture scientifique",
    "hintEn": "Exponents, square root, scientific notation",
    "fields": [
      [
        "a",
        "Base décimale ou fraction",
        "Decimal or fraction base",
        "2"
      ],
      [
        "b",
        "Exposant entier (−12 à 12)",
        "Integer exponent (−12 to 12)",
        "3"
      ]
    ]
  },
  {
    "kind": "ratio",
    "fr": "Proportionnalité",
    "en": "Proportionality",
    "hintFr": "Produit en croix et pourcentages",
    "hintEn": "Cross multiplication and percentages",
    "fields": [
      [
        "a",
        "Valeur de départ non nulle",
        "Nonzero starting value",
        "4"
      ],
      [
        "b",
        "Valeur correspondante",
        "Corresponding value",
        "10"
      ],
      [
        "c",
        "Nouvelle valeur de départ",
        "New starting value",
        "6"
      ]
    ]
  }
];
export function mathDefaults(kind) { const mode=MATH_MODES.find(m=>m.kind===kind)||MATH_MODES[0]; return {kind:mode.kind, ...Object.fromEntries(mode.fields.map(([key,,,value])=>[key,value])), op:"+", showAnswer:true}; }
