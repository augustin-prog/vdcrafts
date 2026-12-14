import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, ArrowRight, RefreshCw, Sparkles } from "lucide-react";
import { getMyPlanUsage } from "@/lib/billing-fns";
import UsageMeter from "@/components/billing/UsageMeter";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function PlanUsageCard({ revision = 0 }) {
  const { lang } = useLang();
  const load = useServerFn(getMyPlanUsage);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const L = (fr, en) => (lang === "en" ? en : fr);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setFailed(false);
    Promise.resolve().then(() => load()).then(result => {
      if (!Number.isFinite(result?.usage?.projects) || !Number.isFinite(result?.limits?.projects)) throw new Error("Quota unavailable");
      if (alive) setData(result);
    }).catch(() => {
      if (alive) setFailed(true);
    }).finally(() => {
      if (alive) setLoading(false);
    });
    return () => { alive = false; };
  }, [load, revision, retry]);

  const reached = data && data.limits.projects >= 0 && data.usage.projects >= data.limits.projects;
  const planName = data?.planLabel?.[lang] || data?.plan;

  return (
    <section className="mt-4 rounded-lg border border-border bg-card p-4 shadow-card" aria-label={L("Consommation de l’offre", "Plan usage")}>
      <div className="flex flex-wrap items-center gap-2">
        {data ? <span className="inline-flex items-center gap-1 rounded-full bg-brand-violet/12 px-2 py-1 text-xs font-bold uppercase text-brand-violet-ink">
          <Sparkles className="h-3.5 w-3.5" /> {L("Offre", "Plan")} {planName}
        </span> : <span className="text-sm font-bold">{L("Quotas de votre offre", "Your plan limits")}</span>}
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <Link to="/abonnement" className="text-xs font-semibold text-foreground hover:underline">{L("Mon abonnement", "My subscription")}</Link>
          <Link to="/tarifs" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">{L("Voir les offres", "See plans")} <ArrowRight className="h-3 w-3" /></Link>
        </div>
      </div>
      {loading || failed ? (
        <div role="status" className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {loading ? L("Actualisation des quotas…", "Refreshing usage…") : L("Impossible d’actualiser les quotas.", "Unable to refresh usage.")}
          {data ? L("Dernières valeurs connues.", "Last known values.") : null}
          {failed ? <button type="button" onClick={() => setRetry(n => n + 1)} className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 font-semibold text-foreground"><RefreshCw className="h-3.5 w-3.5" /> {L("Réessayer", "Retry")}</button> : null}
        </div>
      ) : null}
      {data ? <>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <UsageMeter label={L("Supports en ligne", "Online projects")} used={data.usage.projects} limit={data.limits.projects} unlimitedLabel={L("sans quota", "no cap")} prominent />
          <UsageMeter label={L("Réponses générées ce mois", "Generated answers this month")} used={data.usage.ai_generations} limit={data.limits.ai_generations_per_month} hint={L(`${data.usage.ai_remaining} restante(s). La FAQ ne consomme rien.`, `${data.usage.ai_remaining} left. The FAQ uses none.`)} prominent />
        </div>
        {reached ? <div role="status" className="mt-3 flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-foreground">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-destructive">{L("Limite de supports atteinte", "Project limit reached")}</p>
            <p className="mt-1 text-sm leading-relaxed">{L("Placez un support dans la corbeille pour libérer une place, ou consultez les offres. Vos supports existants restent accessibles et modifiables.", "Move a project to the trash to free a slot, or see available plans. Existing projects remain accessible and editable.")}</p>
            <Link to="/tarifs" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Voir les offres", "See plans")} <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div> : null}
      </> : null}
    </section>
  );
}
