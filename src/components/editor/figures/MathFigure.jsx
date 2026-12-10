import { useLang } from "@/lib/i18n/LanguageContext";
import { evaluateMath, mathDefaults, MATH_MODES } from "@/lib/editor/mathModels";

const errors = {
 "zero-denominator": ["Division par zéro impossible.","Division by zero is undefined."],
 "invalid-number": ["Nombre invalide : entier, décimal ou fraction selon le champ.","Invalid number: enter an integer, decimal or fraction as appropriate."],
 "invalid-integer": ["Saisissez un entier.","Enter an integer."],
 "out-of-range": ["Valeur hors des limites indiquées.","Value outside the indicated range."],
 "undefined-power": ["0⁰ n'est pas défini dans cet outil.","0⁰ is undefined in this tool."],
};

export default function MathFigure({ el, w, h, style = {} }) {
  const { lang } = useLang();
  const L = (fr,en) => lang === "en" ? en : fr;
  const mode = MATH_MODES.find(m=>m.kind===el.math?.kind) || MATH_MODES[0];
  const s = {...mathDefaults(mode.kind), ...el.math, kind:mode.kind};
  const ink = style.textColor || "#17243C", accent=style.accent||"#2475ED";
  const bg=style.fill||"#ffffff", stroke=style.stroke||"#17243C";
  const loc=v=>lang==="fr"?String(v).replace(/\./g,","):String(v);
  const dec=v=>(v.approx?"≈ ":"= ")+loc(v.text);
  const show=s.showAnswer!==false;
  const T=({x=300,y,size=23,children,anchor="middle",color=ink,bold=false,max=540})=>{
    const value=String(children??"");
    const fs=Math.min(size,Math.max(9,max/(Math.max(1,value.length)*.57)));
    return <text x={x} y={y} fontSize={fs} fill={color} fontWeight={bold?700:400} textAnchor={anchor} lengthAdjust="spacingAndGlyphs" textLength={value.length*fs*.57>max?max:undefined}>{value}</text>;
  };
  let r,error;
  try { r=evaluateMath(s); } catch(e) { error=errors[e.message]||[ "Valeurs invalides.","Invalid values."]; }
  let body=null;
  if(error)body=<T y={175} size={19}>{L(...error)}</T>;
  else if(mode.kind==="place"){
    const width=Math.min(68,540/r.digits.length), left=(600-width*r.digits.length)/2;
    body=<g>
      <T y={94} size={28} bold>{loc(s.a)}</T>
      {r.digits.map(({digit,exponent},i)=><g key={i}>
        <rect x={left+i*width+1} y={126} width={width-2} height={83} rx="5" fill={accent} fillOpacity={exponent<0?.12:.23} stroke={accent}/>
        <T x={left+(i+.5)*width} y={150} size={14} max={width-5}>{"10^"+exponent}</T>
        <T x={left+(i+.5)*width} y={190} size={29} bold max={width-5}>{digit}</T>
      </g>)}
      <T y={247} size={16}>{L("Partie entière : exposants ≥ 0 · partie décimale : exposants < 0","Whole part: exponents ≥ 0 · fractional part: exponents < 0")}</T>
      {show&&<T y={283} size={17}>{L("Valeur exacte : ","Exact value: ")+r.value}</T>}
    </g>;
  }else if(mode.kind==="line"){
    const px=v=>45+(v-r.min)/(r.max-r.min)*510;
    body=<g>
      <T y={83} size={22}>{"A = "+loc(s.a)+"     B = "+loc(s.b)}</T>
      <path d="M45 178 H555 M545 171 L555 178 L545 185" stroke={ink} strokeWidth="2" fill="none"/>
      {r.ticks.map((v,i)=><g key={i}><line x1={px(v)} x2={px(v)} y1={170} y2={186} stroke={ink}/><T x={px(v)} y={207} size={12} max={46}>{loc(v)}</T></g>)}
      {r.values.map((v,i)=><g key={i}><line x1={px(v)} x2={px(v)} y1={178} y2={i?242:123} stroke={i?"#D97706":accent} strokeDasharray="4 3"/><circle cx={px(v)} cy={i?242:123} r={8} fill={i?"#D97706":accent}/><T x={px(v)} y={i?265:108} bold size={16}>{i?"B":"A"}</T></g>)}
      {show&&<T y={300} size={24} bold>{"A "+(r.comparison<0?"<":r.comparison>0?">":"=")+" B"}</T>}
    </g>;
  }else if(mode.kind==="fraction"){
    const sign=r.numerator<0?"−":"";
    const cellW=r.visible?510/r.denominator:0, rowH=r.visible?Math.min(33,130/r.wholes):0;
    body=<g>
      <T y={85} size={28} bold>{sign+Math.abs(r.numerator)+"/"+r.denominator}</T>
      {r.visible ? Array.from({length:r.wholes},(_,j)=><g key={j}>
        <T x={30} y={113+j*(rowH+6)+rowH*.72} size={15}>{sign||"+"}</T>
        {Array.from({length:r.denominator},(_,i)=><rect key={i} x={45+i*cellW} y={108+j*(rowH+6)} width={cellW} height={rowH} fill={j*r.denominator+i<Math.abs(r.numerator)?accent:"none"} fillOpacity=".8" stroke={ink} strokeWidth=".7"/>)}
      </g>) : <T y={165} size={17}>{L("Dessin limité à 4 unités et 24 parts par unité.","Drawing limited to 4 units and 24 parts per unit.")}</T>}
      <T y={273} size={15}>{L("Chaque bande entière représente une unité.","Each complete strip represents one unit.")}</T>
      {show&&<T y={307} size={23} bold>{r.value+"  "+dec(r.decimal)}</T>}
    </g>;
  }else if(mode.kind==="calc"){
    body=<g><T y={100} size={31} bold>{r.a+" "+({"*":"×","/":"÷"}[r.op]||r.op)+" "+r.b}</T>
      {show&&<g><T y={153} size={18}>{L("Calcul intermédiaire exact","Exact intermediate calculation")}</T><T y={194} size={23}>{r.step}</T><T y={252} size={30} bold>{"= "+r.value}</T><T y={292} size={19}>{dec(r.decimal)}</T></g>}
    </g>;
  }else if(mode.kind==="divisibility"){
    body=<g><T y={88} size={25} bold>{"A = "+s.a+"     B = "+s.b}</T>
      {show&&<g><T y={132} size={21}>{"A = "+(r.a.join(" × ")||"1")}</T><T y={168} size={21}>{"B = "+(r.b.join(" × ")||"1")}</T><T y={212} size={21} bold>{L("PGCD","GCD")+" = "+r.gcd+"    "+L("PPCM","LCM")+" = "+r.lcm}</T><T y={252} size={17}>{r.prime?L("A est premier.","A is prime."):L("A n'est pas premier.","A is not prime.")}</T><T y={288} size={17}>{r.divides?L("A divise B.","A divides B."):L("A ne divise pas B.","A does not divide B.")}</T></g>}
    </g>;
  }else if(mode.kind==="power"){
    body=<g><T y={93} size={28} bold>{"("+r.base+")^"+r.exponent}</T>
      {show&&<g><T y={145} size={25} bold>{"= "+r.value}</T><T y={205} size={21}>{r.root===null?L("Racine carrée non réelle.","No real square root."):"√("+r.base+") "+(Number.isInteger(r.root)?"= ":"≈ ")+loc(Number(r.root.toPrecision(9)))}</T>{r.scientific&&<T y={261} size={20}>{L("Écriture scientifique : ","Scientific notation: ")+(r.scientific.coefficient==="0"?"0":loc(r.scientific.coefficient)+" × 10^"+r.scientific.exponent)}</T>}</g>}
    </g>;
  }else if(mode.kind==="ratio"){
    body=<g><rect x="105" y="95" width="390" height="118" fill="none" stroke={ink}/><path d="M105 154 H495 M300 95 V213" stroke={ink}/>
      <T x={202.5} y={132} size={23} max={180}>{r.a}</T><T x={397.5} y={132} size={23} max={180}>{r.c}</T><T x={202.5} y={193} size={23} max={180}>{r.b}</T><T x={397.5} y={193} size={23} bold color={accent} max={180}>{show?r.value:"?"}</T>
      {show&&<g><T y={247} size={20}>{L("Coefficient : ","Coefficient: ")+r.coefficient+" · "+r.c+" × "+r.coefficient}</T><T y={286} size={17}>{L("Variation de A vers B : ","Change from A to B: ")+(r.percentDecimal.approx?"≈ ":"")+loc(r.percentDecimal.text)+" %"}</T></g>}
    </g>;
  }
  return <svg width={w} height={h} viewBox="0 0 600 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label={L(mode.fr,mode.en)} fontFamily="Arial, sans-serif">
    <rect x="1" y="1" width="598" height="328" rx="12" fill={bg} stroke={stroke} strokeWidth={style.strokeWidth??1.5} fillOpacity={style.fillOpacity??1}/>
    <T y={38} size={25} bold>{L(mode.fr,mode.en)}</T>
    {body}
  </svg>;
}
