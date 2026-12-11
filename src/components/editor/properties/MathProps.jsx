import { useLang } from "@/lib/i18n/LanguageContext";
import { MATH_MODES, mathDefaults } from "@/lib/editor/mathModels";
import { LIMITS, rowsOf, resizeRows, operatorsOf, mathViewHeight } from "@/lib/editor/mathRows";
import { PanelSection, TextField, SelectField, ToggleRow, SmallButton, ColorField } from "../controls";

export default function MathProps({el,onChange,onStyle}) {
  const {lang}=useLang();
  const L=(fr,en)=>lang==="en"?en:fr;
  const mode=MATH_MODES.find(m=>m.kind===el.math?.kind)||MATH_MODES[0];
  const math={...mathDefaults(mode.kind),...el.math,kind:mode.kind};
  const rows=rowsOf(math),[min,max]=LIMITS[mode.kind],ops=operatorsOf(math,rows.length);
  const patch=values=>onChange(current=>({math:{...mathDefaults(mode.kind),...current.math,...values,kind:mode.kind}}));
  const edit=(index,col,value)=>onChange(current=>{
    const state={...mathDefaults(mode.kind),...current.math,kind:mode.kind};
    const next=rowsOf(state).map(r=>[...r]);
    if(next[index])next[index][col]=value.slice(0,40);
    return {math:{...state,rows:next}};
  });
  const labels=mode.kind==="ratio"?[[L("Ligne 1","Row 1"),L("Ligne 2","Row 2")]]:null;
  return <PanelSection title={L(mode.fr,mode.en)}>
    <SelectField label={mode.kind==="ratio"?L("Nombre de colonnes","Number of columns"):mode.kind==="fraction"?L("Nombre de fractions","Number of fractions"):mode.kind==="power"?L("Nombre de puissances","Number of powers"):L("Nombre de valeurs","Number of values")} value={String(rows.length)} options={Array.from({length:max-min+1},(_,i)=>({value:String(min+i),label:String(min+i)}))} onChange={v=>onChange(current=>{const state={...mathDefaults(mode.kind),...current.math,kind:mode.kind};const next=resizeRows(state,Number(v));return {math:{...state,rows:next,ops:operatorsOf(state,next.length)}};})}/>
    {rows.map((row,i)=><div key={i} className="mb-2 rounded-md border border-border p-2">
      <div className="mb-1 text-[11px] font-semibold">{mode.kind==="ratio"?L("Colonne ","Column ")+(i+1):String.fromCharCode(65+i)}</div>
      {mode.kind==="calc"&&i>0&&<SelectField label={L("Opération précédente","Previous operation")} value={ops[i-1]} options={[{value:"+",label:"+"},{value:"-",label:"−"},{value:"*",label:"×"},{value:"/",label:"÷"}]} onChange={v=>onChange(current=>{const state={...mathDefaults(mode.kind),...current.math,kind:mode.kind};const next=operatorsOf(state,rowsOf(state).length);next[i-1]=v;return {math:{...state,ops:next}};})}/>}
      {row.map((v,j)=><TextField key={j} label={labels?labels[0][j]:mode.kind==="fraction"||mode.kind==="power"?L(mode.fields[j][1],mode.fields[j][2]):L("Valeur","Value")} value={v} onChange={value=>edit(i,j,value)} placeholder={mode.kind==="ratio"&&i>0?L("Vide = inconnue","Blank = unknown"):undefined}/>)}
    </div>)}
    {mode.kind==="place"&&<p className="text-[11px] text-muted-foreground">{L("Exemples : 123,45 ; 10^3 ; 2,5 × 10^-3 ; 2³ ; (-2)^4. Exposants de −12 à 12, résultat décimal fini.","Examples: 123.45; 10^3; 2.5 × 10^-3; 2³; (-2)^4. Exponents −12 to 12, terminating decimal result.")}</p>}
    {mode.kind==="ratio"&&<p className="text-[11px] text-muted-foreground">{L("Renseignez les deux valeurs de la première colonne (première valeur non nulle). Les colonnes suivantes peuvent avoir une case vide ou être vérifiées.","Fill both values in column 1 (first value nonzero). Later columns may have one blank cell or be checked.")}</p>}
    {mode.kind==="calc"&&<p className="text-[11px] text-muted-foreground">{L("Les priorités opératoires sont respectées (× et ÷ avant + et −).","Standard operation precedence applies (× and ÷ before + and −).")}</p>}
    {mode.kind==="fraction"&&<SelectField label={L("Représentation","Representation")} value={math.visual||"bars"} options={[{value:"bars",label:L("Bandes","Bars")},{value:"discs",label:L("Disques","Discs")}]} onChange={v=>patch({visual:v})}/>}
    {mode.kind==="ratio"&&<ToggleRow label={L("Décimaux exacts si possible","Exact decimals when possible")} checked={math.preferDecimal!==false} onChange={v=>patch({preferDecimal:v})}/>}
    {mode.kind==="power"&&<><ToggleRow label={L("Racine de la base","Square root of base")} checked={math.showRoot!==false} onChange={v=>patch({showRoot:v})}/><ToggleRow label={L("Notation scientifique du résultat","Scientific notation of result")} checked={math.showScientific!==false} onChange={v=>patch({showScientific:v})}/></>}
    <ToggleRow label={L("Afficher le titre","Show title")} checked={math.showTitle!==false} onChange={v=>patch({showTitle:v})}/>
    <ToggleRow label={L("Afficher le cadre","Show frame")} checked={math.showFrame!==false} onChange={v=>patch({showFrame:v})}/>
    <ToggleRow label={L("Afficher les réponses","Show answers")} checked={math.showAnswer!==false} onChange={v=>patch({showAnswer:v})}/>
    <ColorField label={L("Couleur principale","Accent colour")} value={el.style.accent||"#2475ED"} onChange={v=>onStyle({accent:v})}/>
    <ColorField label={L("Couleur du texte","Text colour")} value={el.style.textColor||"#17243C"} onChange={v=>onStyle({textColor:v})}/>
    <SmallButton variant="outline" className="w-full" onClick={()=>onChange({h:Math.round((el.w||600)*mathViewHeight(mode.kind,rows.length)/600)})}>{L("Adapter la hauteur au contenu","Fit height to content")}</SmallButton>
    <SmallButton variant="outline" className="w-full" onClick={()=>onChange({math:mathDefaults(mode.kind)})}>{L("Réinitialiser","Reset")}</SmallButton>
  </PanelSection>;
}
