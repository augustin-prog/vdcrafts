import { useState } from "react";
import { Check, LockKeyhole } from "lucide-react";
import AnimatedPrice from "@/components/ui/AnimatedPrice";
import SlidingTabs from "@/components/ui/SlidingTabs";
import { formatPrice } from "@/lib/billing/plans";
import { planLimit } from "@/lib/billing/pricing-preview";
import { EXPERT_DRAFT_QUOTAS, expertPricePreview } from "@/lib/billing/expert-preview";

/** Admin-only visual proposal. No checkout or entitlement change. */
export default function ExpertOfferPreview({ plans, lang }) {
  const [period, setPeriod] = useState("monthly");
  const L = (fr, en) => lang === "en" ? en : fr;
  const price = expertPricePreview(period);
  const money = cents => formatPrice(cents, "EUR", lang);
  const number = value => new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR").format(value);
  const quota = (plan, key) => {
    const limit = planLimit(plan, key);
    return limit === null ? "—" : number(limit);
  };
  const draftQuota = key => number(EXPERT_DRAFT_QUOTAS[key]);
  const quotaNeedsReview = Object.entries(EXPERT_DRAFT_QUOTAS).some(([key, target]) => {
    const pro = planLimit(plans?.plus, key);
    return pro !== null && pro >= target;
  });
  const billingPeriod = price.months === 1 ? L("par mois", "per month") :
    price.months === 6 ? L("pour 6 mois", "for 6 months") : L("par an", "per year");
  const features = [
    L("Tout ce qui est prévu dans Pro", "Everything planned for Pro"),
    L("Montage vidéo multipiste et exports vidéo avancés", "Multitrack video editing and advanced video exports"),
    L("Timeline avancée, images clés et synchronisation des animations", "Advanced timeline, keyframes and animation synchronization"),
    L("Automatisation et exports par lots", "Automation and batch exports"),
    L("IA avancée pour transformer et structurer les créations", "Advanced AI for transforming and structuring projects"),
  ];
  const rows = [
    [L("Projets en ligne", "Online projects"), quota(plans?.free, "projects"), quota(plans?.plus, "projects"), draftQuota("projects")],
    [L("Générations IA / mois", "AI generations / month"), quota(plans?.free, "ai_generations_per_month"), quota(plans?.plus, "ai_generations_per_month"), draftQuota("ai_generations_per_month")],
    [L("Stockage (Mo)", "Storage (MB)"), quota(plans?.free, "storage_mb"), quota(plans?.plus, "storage_mb"), draftQuota("storage_mb")],
    [L("Outils essentiels et présentations", "Essential tools and presentations"), L("Inclus", "Included"), L("Inclus", "Included"), L("Inclus", "Included")],
    [L("Exports HD et animations avancées existantes", "HD exports and existing advanced animations"), L("Standard", "Standard"), L("Inclus prévus", "Planned"), L("Inclus prévus", "Planned")],
    [L("Montage vidéo multipiste et automatisation", "Multitrack video editing and automation"), L("À étudier", "To explore"), L("À étudier", "To explore"), L("Cible Expert", "Expert target")],
  ];
  return (
    <section className="mt-8 rounded-2xl border border-primary/30 bg-card p-4 sm:p-6" aria-labelledby="expert-preview-heading">
      <div className="flex items-start gap-2">
        <LockKeyhole className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true"/>
        <div>
          <h2 id="expert-preview-heading" className="text-xl font-extrabold">{L("Expert — aperçu administrateur", "Expert — admin preview")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{L("Maquette de l’offre haut de gamme. Les fonctionnalités et quotas sont des propositions à valider, pas des droits actifs. Aucun paiement.", "Premium plan concept. Features and limits are proposals for review, not active entitlements. No payment.")}</p>
        </div>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <article className="min-w-0 rounded-xl border border-primary/50 bg-background p-4 sm:p-5">
          <h3 className="text-lg font-extrabold">Expert</h3>
          <p className="mt-1 text-sm text-muted-foreground">{L("Pour les créations et productions avancées", "For advanced creation and production")}</p>
          <SlidingTabs items={[["monthly", L("Mensuel", "Monthly")], ["semiannual", L("6 mois", "6 months")], ["annual", L("Annuel", "Yearly")]]} value={period} onChange={setPeriod} label={L("Périodicité Expert", "Expert billing period")} className="mt-4 w-full"/>
          <p className="mt-5 flex flex-wrap items-baseline gap-1">
            <span className="text-4xl font-extrabold tracking-tight text-primary"><AnimatedPrice cents={price.monthlyEquivalentCents} currency="EUR" lang={lang}/></span>
            <span className="text-sm text-muted-foreground">{L("/ mois", "/ month")}</span>
          </p>
          <p className="mt-2 text-sm font-semibold" aria-live="polite">{money(price.totalCents)} {billingPeriod} · {L("tarif prévisionnel", "planned price")}</p>
          <p className="mt-1 text-xs font-semibold text-brand-green-ink" aria-live="polite">
            {price.savingsCents > 0 ? L(`Économie de ${money(price.savingsCents)} (${price.discountPercent} %) sur la période`, `Save ${money(price.savingsCents)} (${price.discountPercent}%) over the period`) : L("Tarif de référence mensuel", "Monthly reference price")}
          </p>
          <ul className="mt-5 space-y-3">
            {features.map(feature => <li key={feature} className="flex gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true"/><span>{feature}</span></li>)}
          </ul>
          <p className="mt-4 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">{L("Lancement après validation des outils, des coûts, des crédits vidéo et des droits. Non souscriptible.", "Launch after tools, costs, video credits and entitlements are validated. Not available for subscription.")}</p>
        </article>
        <div className="min-w-0">
          <h3 className="mb-3 text-base font-bold">{L("Répartition proposée", "Proposed allocation")}</h3>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[420px] text-left text-xs sm:text-sm">
              <thead className="border-b border-border bg-muted/50"><tr><th scope="col" className="p-3">{L("Fonction", "Feature")}</th><th scope="col" className="p-3">Free</th><th scope="col" className="p-3">Pro</th><th scope="col" className="p-3 text-primary">Expert*</th></tr></thead>
              <tbody>{rows.map(([label, free, pro, expert]) => <tr key={label} className="border-b border-border last:border-0"><th scope="row" className="p-3 font-medium">{label}</th><td className="p-3 text-muted-foreground">{free}</td><td className="p-3">{pro}</td><td className="bg-primary/5 p-3 font-semibold">{expert}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{L("* Cibles Expert à tester. Les quotas Free et Pro proviennent de la configuration actuelle ; aucune modification de ceux-ci.", "* Expert targets for testing. Free and Pro quotas come from current settings; neither is changed.")}</p>
          {quotaNeedsReview && <p className="mt-2 text-xs font-semibold text-destructive">{L("Les limites Pro configurées atteignent au moins une cible Expert : revoir les quotas proposés.", "Configured Pro limits meet at least one Expert target: revise the proposed quotas.")}</p>}
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{L("Les outils pédagogiques essentiels restent gratuits. Les crédits IA et vidéo seront dimensionnés selon leur coût réel ; pas de consommation illimitée promise.", "Essential educational tools remain free. AI and video credits will reflect actual costs; unlimited usage is not promised.")}</p>
        </div>
      </div>
    </section>
  );
}
