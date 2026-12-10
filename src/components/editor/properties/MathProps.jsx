import { useLang } from "@/lib/i18n/LanguageContext";
import { MATH_MODES, mathDefaults } from "@/lib/editor/mathModels";
import { PanelSection, TextField, SelectField, ToggleRow, SmallButton, ColorField } from "../controls";

export default function MathProps({el,onChange,onStyle}) {
  const {lang}=useLang();
  const L=(fr,en)=>lang==="en"?en:fr;
  const mode=MATH_MODES.find(m=>m.kind===el.math?.kind)||MATH_MODES[0];
  const math={...mathDefaults(mode.kind),...el.math,kind:mode.kind};
  const patch=values=>onChange(current=>({math:{...mathDefaults(mode.kind),...current.math,...values,kind:mode.kind}}));
  return <PanelSection title={L(mode.fr,mode.en)}>
    {mode.fields.map(([key,fr,en])=><TextField key={key} label={L(fr,en)} value={math[key]} onChange={v=>patch({[key]:v.slice(0,24)})}/>)}
    {mode.kind==="calc"&&<SelectField label={L("Opération","Operation")} value={math.op} options={[{value:"+",label:"+"},{value:"-",label:"−"},{value:"*",label:"×"},{value:"/",label:"÷"}]} onChange={v=>patch({op:v})}/>}
    <p className="text-[11px] text-muted-foreground">{L("Saisie bornée : 8 chiffres entiers et 6 décimales au maximum ; fractions a/b pour les champs compatibles. Les calculs exacts sont locaux.","Bounded input: up to 8 whole digits and 6 decimal places; a/b fractions in compatible fields. Exact calculations run locally.")}</p>
    <ToggleRow label={L("Afficher les réponses","Show answers")} checked={math.showAnswer!==false} onChange={v=>patch({showAnswer:v})}/>
    <ColorField label={L("Couleur principale","Accent colour")} value={el.style.accent||"#2475ED"} onChange={v=>onStyle({accent:v})}/>
    <SmallButton variant="outline" className="w-full" onClick={()=>onChange({math:mathDefaults(mode.kind)})}>{L("Réinitialiser","Reset")}</SmallButton>
  </PanelSection>;
}
