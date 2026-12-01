import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Sparkles } from "lucide-react";
import { getMyBilling } from "@/lib/billing-fns";
import UsageMeter from "@/components/billing/UsageMeter";
import { useLang } from "@/lib/i18n/LanguageContext";

/** Bandeau de consommation dans Mon espace : plan, supports, réponses générées. */
export default function PlanUsageCard() {
  const { lang } = useLang();
  const load = useServerFn(getMyBilling);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const L = (fr, en) => (lang === "en" ? en : fr);

  useEffect(() => {
    let alive = true;
    load()
      .then((result) => {
        if (alive) setData(result?.entitlements || null);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [load]);

  if (failed) return null;

  if (!data) {
    return <div className="mt-4 h-[74px] animate-pulse rounded-lg border border-border bg-card" />;
  }

  const planName = data.planLabel?.[lang] || data.plan;
  const projectsLimit = data.limits.projects;
  const aiLimit = data.limits.ai_generations_per_month;

  return (
    <section className="mt-4 rounded-lg border border-border bg-card p-3 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-violet/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-brand-violet-ink">
          <Sparkles className="h-3 w-3" /> {L("Offre", "Plan")} {planName}
        </span>
        <span className="text-[10.5px] text-muted-foreground">
          {data.commercial_cap
            ? L("Quotas appliqués côté serveur.", "Quotas enforced server-side.")
            : L("Sans quota commercial fixe : plafonds techniques indiqués.", "No commercial cap: technical ceilings shown.")}
        </span>
        <div className="ml-auto flex items-center gap-3">
          <Link to="/abonnement" className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground hover:underline">
            {L("Mon abonnement", "My subscription")}
          </Link>
          <Link
            to="/tarifs"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
          >
            {L("Voir les offres", "See plans")} <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
        <UsageMeter
          label={L("Supports en ligne", "Online projects")}
          used={data.usage.projects}
          limit={projectsLimit}
          unlimitedLabel={L("sans quota", "no cap")}
        />
        <UsageMeter
          label={L("Réponses générées ce mois", "Generated answers this month")}
          used={data.usage.ai_generations}
          limit={aiLimit}
          hint={
            aiLimit > 0
              ? L(
                  `${data.usage.ai_remaining} restante(s). La FAQ ne consomme rien.`,
                  `${data.usage.ai_remaining} left. The FAQ uses none.`,
                )
              : L("La FAQ et les réponses enregistrées restent disponibles.", "The FAQ and recorded answers remain available.")
          }
        />
      </div>

      {projectsLimit >= 0 && data.usage.projects >= projectsLimit ? (
        <p className="mt-2 rounded-md bg-brand-orange/12 px-2 py-1.5 text-[10.5px] leading-relaxed text-brand-orange-ink">
          {L(
            "Vous avez atteint le nombre de supports de votre offre. Vos supports restent accessibles, exportables et supprimables.",
            "You have reached your plan's project limit. Your files remain accessible, exportable and deletable.",
          )}
        </p>
      ) : null}
    </section>
  );
}