import { useLang } from "@/lib/i18n/LanguageContext";
import { MATH_MODES, mathDefaults } from "@/lib/editor/mathModels";
import { rowsOf, evaluateRows, mathViewHeight, displayExact } from "@/lib/editor/mathRows";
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
 const readable=v=>loc(displayExact(v,s.preferDecimal!==false));
 const T=({x=300,y,size=20,children,max=550,bold=false,anchor="middle",color=ink})=>{
  const value=String(children??"");const fs=Math.min(size,Math.max(7,max/(Math.max(1,value.length)*.56)));
  return <text x={x} y={y} fontSize={fs} fill={color} fontWeight={bold?700:400} textAnchor={anchor} textLength={value.length*fs*.56>max?max:undefined} lengthAdjust="spacingAndGlyphs">{value}</text>;
 };
 let result,error;
 try{result=evaluateRows(s)}catch(e){error=errors[e.message]||["Valeurs invalides.","Invalid values."]}
 const kind=mode.kind;
 const H=mathViewHeight(kind,rows.length);
 const divider=(y)=><line x1="25" x2="575" y1={y} y2={y} stroke={ink} strokeOpacity=".15"/>;
 const resultBand=(y,height)=><rect x="25" y={y} width="550" height={height} rx="8" fill={accent} fillOpacity=".09"/>;
 let body=null;
 if(error)body=<T y={H/2} size={19}>{L(...error)}</T>;
 else if(kind==="place"){
  body=result.map((r,i)=>{
   const y=65+i*116,cw=Math.min(60,540/r.digits.length),left=(600-cw*r.digits.length)/2;
   return <g key={i}><T y={y+12} size={22} bold>{loc(rows[i][0])+(show&&loc(rows[i][0]).trim()!==loc(r.text)?" = "+loc(r.text):"")}</T>
    {r.digits.map(({digit,exponent},j)=><g key={j}><rect x={left+j*cw+1} y={y+24} width={cw-2} height={57} rx="3" fill={accent} fillOpacity={exponent<0?.12:.23} stroke={accent}/><T x={left+(j+.5)*cw} y={y+42} size={13} max={cw-3}>{"10"+exp(exponent)}</T><T x={left+(j+.5)*cw} y={y+69} size={24} bold max={cw-4}>{digit}</T></g>)}
    {i<result.length-1&&divider(y+108)}
   </g>;
  });
 }else if(kind==="line"){
  const px=v=>40+(v-result.min)/(result.max-result.min)*520;
  body=<g>
   {rows.map((r,i)=><T key={i} x={100+(i%3)*200} y={57+Math.floor(i/3)*16} size={14} max={190}>{String.fromCharCode(65+i)+" = "+loc(r[0])}</T>)}
   <path d="M40 204 H560 M550 197 L560 204 L550 211" fill="none" stroke={ink} strokeWidth="2"/>
   {result.ticks.map((v,i)=><g key={i}><line x1={px(v)} x2={px(v)} y1="197" y2="211" stroke={ink}/><T x={px(v)} y={226} size={11} max={38}>{loc(v)}</T></g>)}
   {result.values.map((v,i)=>{const y=i%2===0?181-Math.floor(i/2)*10:247+Math.floor(i/2)*10;return <g key={i}><line x1={px(v)} x2={px(v)} y1={204} y2={y} stroke={accent} strokeDasharray="3 3"/><circle cx={px(v)} cy={y} r={5} fill={accent}/><T x={px(v)+8} y={y+4} anchor="start" size={12} bold>{String.fromCharCode(65+i)}</T></g>})}
   {show&&<g>{resultBand(H-50,32)}<T y={H-29} bold size={21} color={accent}>{result.ranking}</T></g>}
  </g>;
 }else if(kind==="fraction"){
  body=result.map((r,i)=>{
   const y=55+i*124,abs=Math.abs(r.numerator),count=Math.min(4,Math.max(1,r.wholes)),sign=r.numerator<0?"−":"";
   const discrete=r.denominator<=60&&r.wholes<=4;
   const cw=260/count;
   return <g key={i}>
    {i>0&&divider(y-4)}
    {r.wholes>4?<g><T x={150} y={y+37} size={20} bold>{sign+Math.floor(abs/r.denominator)+" "+L("unités","units")}</T><T x={150} y={y+64} size={16}>{L("Reste : ","Remainder: ")+(abs%r.denominator)+"/"+r.denominator}</T></g>:Array.from({length:count},(_,j)=>{
     const portion=Math.min(1,Math.max(0,abs/r.denominator-j)),x=20+j*cw;
     if(s.visual==="discs"){
      const cx=x+cw/2,cy=y+48,rad=Math.min(43,cw/2-5);
      return <g key={j}><circle cx={cx} cy={cy} r={rad} fill={accent} fillOpacity=".08"/>{portion===1?<circle cx={cx} cy={cy} r={rad} fill={accent}/>:portion>0?<path d={sector(cx,cy,rad,-Math.PI/2,-Math.PI/2+portion*Math.PI*2)} fill={accent}/>:null}{discrete&&r.denominator>1&&Array.from({length:r.denominator},(_,k)=>{const a=-Math.PI/2+k*Math.PI*2/r.denominator;return <line key={k} x1={cx} y1={cy} x2={cx+rad*Math.cos(a)} y2={cy+rad*Math.sin(a)} stroke={ink} strokeWidth=".5"/>})}<circle cx={cx} cy={cy} r={rad} fill="none" stroke={ink}/></g>;
     }
     return <g key={j}><rect x={x+2} y={y+30} width={cw-4} height={36} fill={accent} fillOpacity=".08"/><rect x={x+2} y={y+30} width={(cw-4)*portion} height={36} fill={accent}/><rect x={x+2} y={y+30} width={cw-4} height={36} stroke={ink} fill="none"/>{discrete&&Array.from({length:r.denominator-1},(_,k)=><line key={k} x1={x+2+(k+1)*(cw-4)/r.denominator} x2={x+2+(k+1)*(cw-4)/r.denominator} y1={y+30} y2={y+66} stroke={ink} strokeWidth=".5"/>)}</g>;
    })}
    {sign&&<T x={25} y={y+14} size={18} bold>{sign}</T>}
    <T x={365} y={y+23} size={25} bold max={150}>{sign+abs}</T><line x1="292" x2="438" y1={y+32} y2={y+32} stroke={ink} strokeWidth="1.5"/><T x={365} y={y+58} size={25} bold max={150}>{r.denominator}</T>
    {show&&<T x={505} y={y+38} size={19} color={accent} max={126} bold>{dec(r.decimal)}</T>}
    {show&&r.value!==String(r.numerator)+"/"+r.denominator&&<T x={440} y={y+80} size={14} max={270}>{L("Forme simplifiée : ","Simplified: ")+r.value}</T>}
    {!discrete&&r.wholes<=4&&<T x={150} y={y+109} size={11} max={270}>{L("Remplissage proportionnel, sans subdivisions.","Proportional fill, without subdivisions.")}</T>}
   </g>;
  });
 }else if(kind==="calc"){
  const pretty=opText(result.expression).replace(/\((\d+)\)/g,"$1");
  const duplicate=result.decimal.approx===false&&result.decimal.text===result.value.replace("-","−");
  body=<g>
   <T x={30} y={69} anchor="start" size={25} bold>{pretty}</T>
   {show&&<g>{result.steps.map((v,i)=><g key={i}><circle cx="40" cy={93+i*30} r="11" fill={accent} fillOpacity=".16"/><T x={40} y={97+i*30} size={12} bold>{i+1}</T><T x={60} y={100+i*30} anchor="start" max={510} size={18}>{opText(v).replace(/\((\d+)\)/g,"$1")}</T></g>)}
    {resultBand(H-62,44)}<T x={40} y={H-34} size={15} anchor="start">{L("Résultat","Result")}</T><T x={duplicate?570:375} y={H-33} size={25} anchor="end" max={duplicate?390:230} bold color={accent}>{"= "+result.value}</T>{!duplicate&&<T x={565} y={H-34} size={17} anchor="end" max={175}>{dec(result.decimal)}</T>}
   </g>}
  </g>;
 }else if(kind==="divisibility"){
  body=<g>{result.items.map((v,i)=><g key={i}><rect x="25" y={48+i*32} width="550" height="28" rx="4" fill={ink} fillOpacity={i%2?.035:.065}/><T x={40} y={68+i*32} anchor="start" size={18} bold max={130}>{v.n}</T>{show&&<T x={165} y={68+i*32} anchor="start" max={395} size={18}>{"= "+(v.parts.join(" × ")||"1")+(v.parts.length===1?" · "+L("premier","prime"):"")}</T>}</g>)}
   {show&&<g><T y={H-65} size={13}>{result.items.slice(1).every(v=>v.n%result.items[0].n===0)?L("A divise toutes les autres valeurs.","A divides all other values."):L("A ne divise pas toutes les autres valeurs.","A does not divide all other values.")}</T>{resultBand(H-53,37)}<T x={160} y={H-29} size={19} max={250} bold color={accent}>{L("PGCD","GCD")+" = "+result.gcd}</T><T x={440} y={H-29} size={19} max={250} bold color={accent}>{L("PPCM","LCM")+" = "+result.lcm}</T><line x1="300" x2="300" y1={H-46} y2={H-23} stroke={accent} strokeOpacity=".4"/></g>}
  </g>;
 }else if(kind==="power"){
  body=result.map((r,i)=>{
   const y=54+i*112;
   const base=r.base.startsWith("-")||r.base.includes("/")?"("+r.base+")":r.base;
   return <g key={i}>{i>0&&divider(y-3)}
    <T x={30} y={y+23} anchor="start" max={280} size={25} bold>{base+exp(r.exponent)}</T>
    {show&&<g><T x={570} y={y+23} anchor="end" max={270} size={25} bold color={accent}>{"= "+readable(r.value)}</T>
    {s.showRoot!==false&&<g><T x={30} y={y+53} anchor="start" size={14} max={280}>{L("Racine de la base","Square root of base")}</T><T x={570} y={y+53} anchor="end" size={16} max={250}>{r.root===null?L("Non réelle","Not real"):"√("+r.base+") "+(r.rootExact?"= "+readable(r.rootValue):"≈ "+loc(Number(r.root.toPrecision(9))))}</T></g>}
    {s.showScientific!==false&&<g><T x={30} y={y+82} anchor="start" size={14} max={280}>{L("Notation scientifique du résultat","Scientific notation of result")}</T><T x={570} y={y+82} anchor="end" size={16} max={250}>{(r.scientific.approx?"≈ ":"")+(r.scientific.coefficient==="0"?"0":loc(r.scientific.coefficient)+" × 10"+exp(r.scientific.exponent))}</T></g>}</g>}
   </g>;
  });
 }else if(kind==="ratio"){
  const cw=550/result.columns.length;
  body=<g>{result.columns.map((r,i)=><g key={i}>{[r.x,r.y].map((v,j)=>{const computed=r.missing===(j?"y":"x");return <g key={j}><rect x={25+i*cw} y={61+j*47} width={cw} height={47} fill={show&&r.valid===false?"#F87171":show&&computed?accent:j===0?ink:"none"} fillOpacity={show&&(r.valid===false||computed)?.13:.035} stroke={ink} strokeOpacity=".5"/><T x={25+(i+.5)*cw} y={90+j*47} size={22} max={cw-8} bold={computed} color={computed&&show?accent:ink}>{!show&&computed?"?":readable(v)}</T></g>;})}</g>)}
    {show&&<g>{resultBand(167,30)}<T x={300} y={187} size={18} bold color={accent}>{L("Coefficient : ","Coefficient: ")+readable(result.coefficient)}</T><T y={214} size={13}>{result.columns.some(c=>c.valid===false)?L("Colonnes rouges : non proportionnelles.","Red columns: not proportional."):L("Variation de la ligne 1 vers la ligne 2 : ","Change from row 1 to row 2: ")+(result.percent.approx?"≈ ":"")+loc(result.percent.text)+" %"}</T>{result.columns.some(c=>c.valid===null)&&<T y={230} size={12}>{L("Certaines colonnes ne sont pas déterminées.","Some columns cannot be determined.")}</T>}</g>}
  </g>;
 }
 return <svg width={w} height={h} viewBox={"0 0 600 "+H} preserveAspectRatio="xMidYMid meet" role="img" aria-label={L(mode.fr,mode.en)} fontFamily="Arial, sans-serif"><rect x="1" y="1" width="598" height={H-2} rx="12" fill={bg} stroke={s.showFrame===false?"none":stroke} strokeWidth={style.strokeWidth??1.5} fillOpacity={style.fillOpacity??1}/>{s.showTitle!==false&&<T y={33} size={24} bold>{L(mode.fr,mode.en)}</T>}{body}</svg>;
}
