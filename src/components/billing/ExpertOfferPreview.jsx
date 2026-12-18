import { DRAFT_INNOVATIONS } from "@/lib/billing/pricing-scenarios";
import { PREMIUM_POLICY } from "@/lib/billing/expert-preview";

/** Details of the approved product direction; do not activate any rights. */
export default function ExpertOfferPreview({ lang }) {
  const L=(fr,en)=>lang==="en"?en:fr;
  const languageIndex=lang==="en"?1:0;
  return <details className="mt-5 rounded-xl border border-border bg-card p-3 sm:p-4">
    <summary className="cursor-pointer text-sm font-bold">{L("Répartition des innovations — administrateur","Innovation allocation — admin")}</summary>
    <p className="mt-2 text-xs text-muted-foreground">{L("Répartition validée ; fonctionnalités à développer ou à vérifier. Les quotas IA et vidéo, plafonds de report et limites Premium restent à mesurer. La 3D sera répartie après développement. Connect est retiré.","Approved allocation; features must be developed or verified. AI and video quotas, rollover caps and Premium limits require measurement. 3D allocation follows development. Connect has been removed.")}</p>
    <div className="mt-3 overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[690px] text-left text-xs">
        <thead className="border-b border-border bg-muted/50"><tr><th scope="col" className="p-3">{L("Innovation","Innovation")}</th><th scope="col" className="p-3">Free</th><th scope="col" className="p-3">Pro</th><th scope="col" className="p-3">{PREMIUM_POLICY.name}</th></tr></thead>
        <tbody>{DRAFT_INNOVATIONS.map(item=><tr key={item.id} className="border-b border-border align-top last:border-0"><th scope="row" className="p-3 font-medium">{lang==="en"?item.en:item.fr}<span className="mt-1 block text-[10px] font-normal text-muted-foreground">{item.state==="v1"?L("V1 à valider","V1 to validate"):L("À développer","To develop")}</span></th>{item.levels.map((level,index)=><td key={index} className="p-3">{level[languageIndex]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </details>;
}
