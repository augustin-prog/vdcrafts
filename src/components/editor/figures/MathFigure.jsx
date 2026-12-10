import { useLang } from "@/lib/i18n/LanguageContext";
import { MATH_MODES, mathDefaults } from "@/lib/editor/mathModels";
import { rowsOf, evaluateRows, mathViewHeight } from "@/lib/editor/mathRows";
const errors={"zero-denominator":["Division par zéro impossible.","Division by zero is undefined."],"invalid-number":["Nombre invalide ou champ vide.","Invalid number or empty field."],"invalid-integer":["Entier attendu.","Integer expected."],"out-of-range":["Valeur hors limites.","Value outside supported bounds."],"undefined-power":["0⁰ non défini.","0⁰ undefined."],"non-terminating":["Le résultat n'a pas d'écriture décimale finie.","The result has no terminating decimal representation."]};
const superDigits="⁰¹²³⁴⁵⁶⁷⁸⁹";
const exp=n=>String(n).split("").map(c=>c==="-"?"⁻":superDigits[Number(c)]).join("");
const opText=s=>String(s).replace(/ \* /g," × ").replace(/ \/ /g," ÷ ");
function sector(cx,cy,r,start,end){const x=a=>cx+r*Math.cos(a),y=a=>cy+r*Math.sin(a);return "M"+cx+" "+cy+" L"+x(start)+" "+y(start)+" A"+r+" "+r+" 0 "+(end-start>Math.PI?1:0)+" 1 "+x(end)+" "+y(end)+" Z";}
export default function MathFigure({el,w,h,style={}}){
 const {lang}=useLang(),L=(fr,en)=>lang==="en"?en:fr;
 const mode=MATH_MODES.find(m=>m.kind===el.math?.kind)||MATH_MODES[0];
 const s={...mathDefaults(mode.kind),...el.math,kind:mode.kind},rows=rowsOf(s);
 const ink=style.textColor||"#17243C",accent=style.accent||"#2475ED",bg=style.fill||"#ffffff",stroke=style.stroke||"#17243C";
 const show=s.showAnswer!==false,loc=v=>lang==="fr"?String(v).replace(/\./g,","):String(v);
 const dec=v=>(v.approx?"≈ ":"= ")+loc(v.text);
 const T=({x=300,y,size=20,children,max=550,bold=false,anchor="middle",color=ink})=>{
  const value=String(children??"");const fs=Math.min(size,Math.max(7,max/(Math.max(1,value.length)*.56)));
  return <text x={x} y={y} fontSize={fs} fill={color} fontWeight={bold?700:400} textAnchor={anchor} textLength={value.length*fs*.56>max?max:undefined} lengthAdjust="spacingAndGlyphs">{value}</text>;
 };
 let result,error;
 try{result=evaluateRows(s)}catch(e){error=errors[e.message]||["Valeurs invalides.","Invalid values."]}
 const kind=mode.kind;
 const H=mathViewHeight(kind,rows.length);
 let body=null;
 if(error)body=<T y={H/2} size={19}>{L(...error)}</T>;
 else if(kind==="place"){
  body=result.map((r,i)=>{
   const y=65+i*116,cw=Math.min(60,540/r.digits.length),left=(600-cw*r.digits.length)/2;
   return <g key={i}><T y={y+12} size={22} bold>{loc(rows[i][0])+(show?" = "+loc(r.text):"")}</T>
    {r.digits.map(({digit,exponent},j)=><g key={j}><rect x={left+j*cw+1} y={y+24} width={cw-2} height={57} rx="3" fill={accent} fillOpacity={exponent<0?.12:.23} stroke={accent}/><T x={left+(j+.5)*cw} y={y+42} size={13} max={cw-3}>{"10"+exp(exponent)}</T><T x={left+(j+.5)*cw} y={y+69} size={24} bold max={cw-4}>{digit}</T></g>)}
    {show&&<T y={y+101} size={14}>{L("Valeur exacte : ","Exact value: ")+loc(r.text)}</T>}
   </g>;
  });
 }else if(kind==="line"){
  const px=v=>40+(v-result.min)/(result.max-result.min)*520;
  body=<g>
   {rows.map((r,i)=><T key={i} x={100+(i%3)*200} y={57+Math.floor(i/3)*16} size={14} max={190}>{String.fromCharCode(65+i)+" = "+loc(r[0])}</T>)}
   <path d="M40 190 H560 M550 183 L560 190 L550 197" fill="none" stroke={ink} strokeWidth="2"/>
   {result.ticks.map((v,i)=><g key={i}><line x1={px(v)} x2={px(v)} y1="183" y2="197" stroke={ink}/><T x={px(v)} y={213} size={11} max={38}>{loc(v)}</T></g>)}
   {result.values.map((v,i)=>{const y=i%2===0?162-Math.floor(i/2)*10:236+Math.floor(i/2)*12;return <g key={i}><line x1={px(v)} x2={px(v)} y1={190} y2={y} stroke={accent} strokeDasharray="3 3"/><circle cx={px(v)} cy={y} r={5} fill={accent}/><T x={px(v)+8} y={y+4} anchor="start" size={12} bold>{String.fromCharCode(65+i)}</T></g>})}
   {show&&<T y={367} bold size={21}>{result.ranking}</T>}
  </g>;
 }else if(kind==="fraction"){
  body=result.map((r,i)=>{
   const y=60+i*135,abs=Math.abs(r.numerator),count=Math.min(4,Math.max(1,r.wholes)),sign=r.numerator<0?"−":"";
   const discrete=r.denominator<=60&&r.wholes<=4;
   return <g key={i}><T y={y+16} bold size={22}>{sign+abs+"/"+r.denominator}</T>
    {r.wholes>4?<T y={y+62} size={17}>{L("Unités entières : ","Whole units: ")+Math.floor(abs/r.denominator)+" · "+L("reste : ","remainder: ")+(abs%r.denominator)+"/"+r.denominator}</T>:Array.from({length:count},(_,j)=>{
     const portion=Math.min(1,Math.max(0,abs/r.denominator-j)),cw=460/count,x=70+j*cw;
     if(s.visual==="discs"){
      const cx=x+cw/2,cy=y+61,rad=Math.min(34,cw/2-5);
      return <g key={j}><circle cx={cx} cy={cy} r={rad} fill="none" stroke={ink}/>{portion===1?<circle cx={cx} cy={cy} r={rad} fill={accent}/>:portion>0?<path d={sector(cx,cy,rad,-Math.PI/2,-Math.PI/2+portion*Math.PI*2)} fill={accent}/>:null}{discrete&&r.denominator>1&&Array.from({length:r.denominator},(_,k)=>{const a=-Math.PI/2+k*Math.PI*2/r.denominator;return <line key={k} x1={cx} y1={cy} x2={cx+rad*Math.cos(a)} y2={cy+rad*Math.sin(a)} stroke={ink} strokeWidth=".5"/>})}<circle cx={cx} cy={cy} r={rad} fill="none" stroke={ink}/></g>;
     }
     return <g key={j}><rect x={x+2} y={y+42} width={(cw-4)*portion} height={34} fill={accent}/><rect x={x+2} y={y+42} width={cw-4} height={34} stroke={ink} fill="none"/>{discrete&&Array.from({length:r.denominator-1},(_,k)=><line key={k} x1={x+2+(k+1)*(cw-4)/r.denominator} x2={x+2+(k+1)*(cw-4)/r.denominator} y1={y+42} y2={y+76} stroke={ink} strokeWidth=".5"/>)}</g>;
    })}
    {!discrete&&r.wholes<=4&&<T y={y+98} size={12}>{L("Remplissage proportionnel, sans subdivision individuelle.","Proportional fill, without individual subdivisions.")}</T>}
    {show&&<T y={y+120} size={18}>{r.value+"  "+dec(r.decimal)}</T>}
   </g>;
  });
 }else if(kind==="calc"){
  body=<g><T y={78} size={23} bold>{opText(result.expression)}</T>{show&&<g>{result.steps.map((v,i)=><T key={i} y={115+i*30} size={18}>{opText(v)}</T>)}<T y={H-48} size={25} bold>{"= "+result.value}</T><T y={H-22} size={17}>{dec(result.decimal)}</T></g>}</g>;
 }else if(kind==="divisibility"){
  body=<g>{result.items.map((v,i)=><T key={i} y={78+i*27} size={20}>{v.n+(show?" = "+(v.parts.join(" × ")||"1"):"")+(show&&v.parts.length===1?" · "+L("premier","prime"):"")}</T>)}{show&&<g><T y={H-95} size={16}>{result.items.slice(1).every(v=>v.n%result.items[0].n===0)?L("A divise toutes les autres valeurs.","A divides all other values."):L("A ne divise pas toutes les autres valeurs.","A does not divide all other values.")}</T><T y={H-65} bold size={24}>{L("PGCD","GCD")+" = "+result.gcd}</T><T y={H-30} bold size={24}>{L("PPCM","LCM")+" = "+result.lcm}</T></g>}</g>;
 }else if(kind==="power"){
  body=result.map((r,i)=><g key={i}><T y={77+i*90} bold size={24}>{"("+r.base+")"+exp(r.exponent)+(show?" = "+r.value:"")}</T>{show&&<g><T y={105+i*90} size={17}>{r.root===null?L("Pas de racine carrée réelle.","No real square root."):"√("+r.base+") "+(Number.isInteger(r.root)?"= ":"≈ ")+loc(Number(r.root.toPrecision(9)))}</T>{r.scientific&&<T y={129+i*90} size={15}>{L("Écriture scientifique : ","Scientific notation: ")+(r.scientific.coefficient==="0"?"0":loc(r.scientific.coefficient)+" × 10"+exp(r.scientific.exponent))}</T>}</g>}</g>);
 }else if(kind==="ratio"){
  const cw=550/result.columns.length;
  body=<g>{result.columns.map((r,i)=><g key={i}>{[r.x,r.y].map((v,j)=><g key={j}><rect x={25+i*cw} y={100+j*62} width={cw} height={62} fill={show&&r.valid===false?"#F87171":"none"} fillOpacity=".18" stroke={ink}/><T x={25+(i+.5)*cw} y={137+j*62} size={21} max={cw-8} bold={r.missing===(j?"y":"x")} color={r.missing===(j?"y":"x")?accent:ink}>{!show&&r.missing===(j?"y":"x")?"?":v}</T></g>)}</g>)}
    {show&&<g><T y={254} size={20}>{L("Coefficient : ","Coefficient: ")+result.coefficient}</T><T y={283} size={15}>{result.columns.some(c=>c.valid===false)?L("Les colonnes rouges ne sont pas proportionnelles.","Red columns are not proportional."):L("Variation de la première valeur vers la seconde : ","Change from first to second value: ")+(result.percent.approx?"≈ ":"")+loc(result.percent.text)+" %"}</T>{result.columns.some(c=>c.valid===null)&&<T y={308} size={14}>{L("Certaines colonnes ne sont pas déterminées.","Some columns cannot be determined.")}</T>}</g>}
  </g>;
 }
 return <svg width={w} height={h} viewBox={"0 0 600 "+H} preserveAspectRatio="xMidYMid meet" role="img" aria-label={L(mode.fr,mode.en)} fontFamily="Arial, sans-serif"><rect x="1" y="1" width="598" height={H-2} rx="12" fill={bg} stroke={stroke} strokeWidth={style.strokeWidth??1.5} fillOpacity={style.fillOpacity??1}/><T y={35} size={25} bold>{L(mode.fr,mode.en)}</T>{body}</svg>;
}
