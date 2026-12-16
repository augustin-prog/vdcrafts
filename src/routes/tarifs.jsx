import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Info } from "lucide-react";
import { toast } from "sonner";
import PageShell from "@/components/site/PageShell";
import PlanCard from "@/components/billing/PlanCard";
import PricingNeeds from "@/components/billing/PricingNeeds";
import SandboxCheckoutDialog from "@/components/billing/SandboxCheckoutDialog";
import { getMyBilling, getPublicPlans } from "@/lib/billing-fns";
import { DEFAULT_PLANS, formatPrice, isUnlimited } from "@/lib/billing/plans";
import { annualPreview } from "@/lib/billing/pricing-preview.js";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/tarifs")({
  head: () => ({
    meta: [
      { title: "Offres et tarifs — VDCrafts" },
      {
        name: "description",
        content:
          "Découvrez les offres VDCrafts : création sans compte, compte Free gratuit et future offre Pro. Aucun abonnement nécessaire pour commencer.",
      },
      { property: "og:url", content: "https://vdcrafts.com/tarifs" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.com/tarifs" }],
  }),
  loader: () => getPublicPlans(),
  component: PricingPage,
});

function PricingPage() {
  const data = Route.useLoaderData();
  const { lang } = useLang();
  const { isAuthenticated, user, navigateToLogin } = useAuth();
  const navigate = useNavigate();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [period, setPeriod] = useState("monthly");
  // Offre réellement active : un abonné Pro ne se voit pas proposer de souscrire à nouveau.
  const [currentPlan, setCurrentPlan] = useState(null);
  const getBilling = useServerFn(getMyBilling);

  useEffect(() => {
    if (!isAuthenticated) {
      setCurrentPlan(null);
      return undefined;
    }
    let alive = true;
    getBilling()
      .then((data) => {
        if (alive) setCurrentPlan(data?.entitlements?.plan || null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const L = (fr, en) => (lang === "en" ? en : fr);
  const plans = data?.plans || DEFAULT_PLANS;
  // Le paiement simulé peut être coupé par l'administrateur : l'offre Plus n'est
  // alors plus activable et n'accorde plus aucun droit.
  const sandboxOpen = data?.billing?.sandbox_checkout_enabled === true && isAuthenticated && user?.role === "admin";
  const plusPrice = formatPrice(plans.plus.price_cents, plans.plus.currency, lang);
  const annual=annualPreview(plans.plus.price_cents,plans.plus.currency);
  const yearly=Boolean(annual&&period==="annual");
  const displayCents=yearly?annual.monthlyEquivalentCents:plans.plus.price_cents;
  const annualTotal=annual?formatPrice(annual.annualCents,plans.plus.currency,lang):"";
  const savings=annual?formatPrice(annual.savingsCents,plans.plus.currency,lang):"";
  const priceDetail=yearly?L(`${annualTotal} par an · ${savings} économisés`,`${annualTotal} per year · save ${savings}`):L("Facturation mensuelle prévue","Planned monthly billing");
  const n = (value) => (isUnlimited(value) ? L("sans quota", "no cap") : String(value));

  const guestPoints = [
    L("Création immédiate, sans compte", "Start right away, without an account"),
    L("Pensez à exporter votre support avant de quitter", "Export your project before leaving"),
    L("Aucun support enregistré en ligne", "No project stored online"),
    L(
      `${plans.guest.quotas.pages_per_project} pages, ${plans.guest.quotas.objects_per_project} objets et ${plans.guest.quotas.layers_per_project} calques par support`,
      `${plans.guest.quotas.pages_per_project} pages, ${plans.guest.quotas.objects_per_project} objects and ${plans.guest.quotas.layers_per_project} layers per file`,
    ),
    L("Export PNG/JPEG et fichier projet", "PNG/JPEG export and project file"),
  ];

  const freePoints = [
    L(`${n(plans.free.quotas.projects)} supports en ligne`, `${n(plans.free.quotas.projects)} online projects`),
    L(`${n(plans.free.quotas.pages_per_project)} pages par support`, `${n(plans.free.quotas.pages_per_project)} pages per file`),
    L(
      `${n(plans.free.quotas.objects_per_project)} objets et ${n(plans.free.quotas.layers_per_project)} calques par support`,
      `${n(plans.free.quotas.objects_per_project)} objects and ${n(plans.free.quotas.layers_per_project)} layers per file`,
    ),
    L(`${n(plans.free.quotas.folders)} dossiers`, `${n(plans.free.quotas.folders)} folders`),
    L("Exports standards, dont PDF et SVG", "Standard exports, including PDF and SVG"),
    L("Partage privé par lien révocable", "Private sharing with a revocable link"),
    L(
      `${plans.free.quotas.ai_generations_per_month} réponses IA générées par mois`,
      `${plans.free.quotas.ai_generations_per_month} AI-generated answers per month`,
    ),
  ];

  const plusPoints = [
    L(
      "Des limites plus élevées pour vos créations",
      "Higher limits for your creations",
    ),
    L(
      `Limites maximales : ${plans.plus.technical.projects} projets, ${plans.plus.technical.pages_per_project} pages, ${plans.plus.technical.folders} dossiers, ${plans.plus.technical.layers_per_project} calques`,
      `Maximum limits: ${plans.plus.technical.projects} projects, ${plans.plus.technical.pages_per_project} pages, ${plans.plus.technical.folders} folders, ${plans.plus.technical.layers_per_project} layers`,
    ),
    L(`${n(plans.plus.quotas.objects_per_project)} objets par support`, `${n(plans.plus.quotas.objects_per_project)} objects per file`),
    L("Exports HD", "HD exports"),
    L("Modèles premium", "Premium templates"),
    L("Animations avancées complètes", "Full advanced animations"),
    L(
      `${plans.plus.quotas.ai_generations_per_month} réponses IA générées par mois`,
      `${plans.plus.quotas.ai_generations_per_month} AI-generated answers per month`,
    ),
  ];

  const rows = [
    {
      label: L("Supports en ligne", "Online projects"),
      guest: "0",
      free: n(plans.free.quotas.projects),
      plus: n(plans.plus.quotas.projects),
    },
    {
      label: L("Pages par support", "Pages per file"),
      guest: String(plans.guest.quotas.pages_per_project),
      free: n(plans.free.quotas.pages_per_project),
      plus: n(plans.plus.quotas.pages_per_project),
    },
    {
      label: L("Objets par support", "Objects per file"),
      guest: String(plans.guest.quotas.objects_per_project),
      free: n(plans.free.quotas.objects_per_project),
      plus: n(plans.plus.quotas.objects_per_project),
    },
    {
      label: L("Dossiers", "Folders"),
      guest: "0",
      free: n(plans.free.quotas.folders),
      plus: n(plans.plus.quotas.folders),
    },
    {
      label: L("Calques par support", "Layers per file"),
      guest: String(plans.guest.quotas.layers_per_project),
      free: n(plans.free.quotas.layers_per_project),
      plus: n(plans.plus.quotas.layers_per_project),
    },
    {
      label: L("Exports", "Exports"),
      guest: L("PNG, JPEG, projet", "PNG, JPEG, project"),
      free: L("+ PDF, SVG", "+ PDF, SVG"),
      plus: L("+ exports HD", "+ HD exports"),
    },
    {
      label: L("Partage privé", "Private sharing"),
      guest: L("Non", "No"),
      free: L("Oui", "Yes"),
      plus: L("Oui", "Yes"),
    },
    {
      label: L("Réponses IA générées / mois", "AI answers / month"),
      guest: "0",
      free: String(plans.free.quotas.ai_generations_per_month),
      plus: String(plans.plus.quotas.ai_generations_per_month),
    },
  ];

  return (
    <PageShell
      eyebrow={L("Offres", "Plans")}
      title={L("Créez librement, payez seulement si vous en avez besoin.", "Create freely, pay only if you need to.")}
      intro={L(
        "Créez gratuitement, avec ou sans compte. L'offre Free permet de conserver vos supports en ligne. L'offre Pro, en préparation, sera facultative.",
        "Create for free, with or without an account. The Free plan lets you keep projects online. The upcoming Pro plan will be optional.",
      )}
      wide
    >
      <div className="mb-5 flex items-start gap-2 rounded-xl border border-brand-yellow/40 bg-brand-yellow/10 p-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brand-yellow-ink" />
        <p className="text-[11.5px] leading-relaxed text-foreground/85">
          {L(
            "L'offre Pro n'est pas encore ouverte à la souscription publique. Aucun paiement réel n'est effectué pour le moment.",
            "The Pro plan is not yet open for public subscriptions. No real payments are processed at present.",
          )}
        </p>
      </div>

      {annual&&<div className="mb-7 flex flex-col items-center gap-2 text-center">
        <div role="group" aria-label={L("Périodicité de facturation","Billing period")} className="relative grid w-full max-w-[290px] grid-cols-2 rounded-full border border-border bg-muted p-1">
          <span aria-hidden="true" className="pricing-toggle-thumb pointer-events-none absolute inset-y-1 left-1 w-[calc(50%_-_0.25rem)] rounded-full bg-primary shadow-sm" style={{transform:yearly?"translateX(100%)":"translateX(0)"}}/>
          {[["monthly",L("Mensuel","Monthly")],["annual",L("Annuel","Yearly")]].map(([id,label])=><button key={id} type="button" aria-pressed={period===id} onClick={()=>setPeriod(id)} className={`ui-press relative z-10 rounded-full px-4 py-2.5 text-sm font-bold transition-colors ${period===id?"text-primary-foreground":"text-muted-foreground"}`}>{label}</button>)}
        </div>
        <p className="text-sm font-semibold text-brand-green-ink">{L(`Économisez ${savings} par an (environ ${annual.discountPercent} %) avec Pro annuel.`,`Save ${savings} per year (about ${annual.discountPercent}%) with yearly Pro.`)}</p>
        <p className="text-xs text-muted-foreground">{L("Tarifs prévisionnels · aucun paiement réel disponible.","Planned pricing · no real payments available.")}</p>
      </div>}
      <div className="grid gap-3 md:grid-cols-3">
        <PlanCard
          name={L("Invité", "Guest")}
          tagline={L("Sans compte, tout de suite", "No account, right away")}
          price={L("Gratuit", "Free")}
          points={guestPoints}
          note={L(
            "Essayez les outils sans inscription. Pour conserver vos supports en ligne et profiter de davantage de possibilités, créez un compte Free gratuit.",
            "Try the tools without signing up. To keep projects online and access more options, create a free account.",
          )}
          cta={isAuthenticated ? L("Ouvrir mon espace","Open my space") : L("Essayer sans compte", "Try without an account")}
          onChoose={() => navigate({ to: isAuthenticated?"/dashboard":"/demo" })}
        />

        <PlanCard
          name={L("Free", "Free")}
          tagline={L("Pour conserver et partager", "To keep and share")}
          price={L("0 €", "€0")}
          period={L("/ mois", "/ month")}
          points={freePoints}
          note={L(
            "Toutes les catégories, les présentations, les QCM, les interactions, les simulations et la géométrie dynamique restent incluses.",
            "All categories, presentations, quizzes, interactions, simulations and dynamic geometry remain included.",
          )}
          cta={isAuthenticated ? L("Ouvrir mon espace", "Open my space") : L("Créer un compte gratuit", "Create a free account")}
          onChoose={() => navigate({ to: isAuthenticated ? "/dashboard" : "/register" })}
        />

        <PlanCard
          name={L("Pro", "Pro")}
          tagline={L("Pour aller plus loin", "To go further")}
          priceCents={displayCents}
          currency={plans.plus.currency}
          lang={lang}
          highlight
          priceDetail={priceDetail}
          period={L("/ mois", "/ month")}
          badge={L("En préparation", "In preparation")}
          disabled={!sandboxOpen||yearly}
          current={currentPlan === "plus"}
          currentLabel={L("Offre actuelle", "Current plan")}
          points={plusPoints}
          note={sandboxOpen ? L("Paiement simulé réservé aux administrateurs. Aucun débit réel.", "Simulated payment for administrators only. No real charge.") : L("Abonnement en préparation. Aucun paiement disponible pour le moment.", "Subscription in preparation. Payments are not available yet.")}
          cta={
            yearly ? L("Annuel en préparation","Yearly coming soon") : !sandboxOpen
              ? L("Bientôt disponible", "Coming soon")
              : isAuthenticated
                ? L("Tester l'abonnement", "Test the subscription")
                : L("Se connecter pour tester", "Sign in to test")
          }
          onChoose={() => {
            if (!sandboxOpen||yearly) return;
            if (!isAuthenticated) {
              navigateToLogin();
              return;
            }
            setCheckoutOpen(true);
          }}
        />
      </div>

      <PricingNeeds plans={plans} yearly={yearly} annual={annual} lang={lang}/>
      <section className="mt-8 overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[13.5px] font-bold text-foreground">{L("Comparer les offres", "Compare plans")}</h2>
        </div>
        <div className="thin-scrollbar overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-border text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2 font-bold">{L("Inclus", "Included")}</th>
                <th className="px-3 py-2 font-bold">{L("Invité", "Guest")}</th>
                <th className="px-3 py-2 font-bold">Free</th>
                <th className="px-3 py-2 font-bold">Pro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-border/60 last:border-0">
                  <th scope="row" className="px-4 py-2 text-[11.5px] font-medium text-foreground/85">
                    {row.label}
                  </th>
                  <td className="px-3 py-2 text-[11.5px] text-muted-foreground">{row.guest}</td>
                  <td className="px-3 py-2 text-[11.5px] text-foreground">{row.free}</td>
                  <td className="px-3 py-2 text-[11.5px] font-semibold text-foreground">{row.plus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-4">
        <h2 className="flex items-center gap-1.5 text-[13.5px] font-bold text-foreground">
          <Info className="h-4 w-4 text-brand-cyan-ink" /> {L("Toujours accessible gratuitement", "Always free")}
        </h2>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
          {L(
            "Toutes les catégories de supports, les outils essentiels, les présentations, les QCM, les interactions, les simulations scientifiques, la géométrie dynamique, les modèles standards, les thèmes, la confidentialité, la compatibilité mobile et l'aide préenregistrée restent disponibles sans payer. Les réponses enregistrées de l'assistant sont illimitées et ne consomment aucun crédit.",
            "All file categories, essential tools, presentations, quizzes, interactions, scientific simulations, dynamic geometry, standard templates, themes, privacy, mobile compatibility and prerecorded help remain available at no cost. The assistant's recorded answers are unlimited and consume no credits.",
          )}
        </p>
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-[12.5px] font-bold text-foreground">{L("Résiliation et dépassement", "Cancellation and overage")}</h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            {L(
              "Aucun support n'est supprimé en cas de résiliation ou de dépassement. L'accès, l'export et la suppression restent possibles ; seule la création au-delà du quota est bloquée jusqu'au retour sous la limite ou au changement d'offre.",
              "No file is deleted on cancellation or overage. Access, export and deletion remain possible; only creation beyond the quota is blocked until you are back under the limit or change plans.",
            )}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-[12.5px] font-bold text-foreground">{L("Changer d'offre", "Changing plans")}</h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            {L(
              "Choisissez l'offre adaptée à vos besoins. Vous pouvez continuer à utiliser Free sans abonnement payant. Le retour à Free intervient à la fin effective de votre abonnement.",
              "Choose the plan that suits your needs. You can keep using Free without a paid subscription. You return to Free when your subscription effectively ends.",
            )}
          </p>
        </div>
      </section>

      <div className="mt-7 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <p className="min-w-0 flex-1 text-[12px] text-muted-foreground">
          {L(
            "Vous pouvez commencer sans compte. Exportez votre support avant de quitter l'éditeur pour en conserver une copie. Créer un compte Free permet d'enregistrer vos futurs supports en ligne.",
            "You can start without an account. Export your project before leaving the editor to keep a copy. A Free account lets you save future projects online.",
          )}
        </p>
        <button
          type="button"
          onClick={() => navigate({ to: isAuthenticated?"/dashboard":"/demo" })}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground"
        >
          {L("Créer maintenant", "Create now")} <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <SandboxCheckoutDialog
        open={checkoutOpen}
        lang={lang}
        amountLabel={`${plusPrice} ${L("/ mois", "/ month")}`}
        onClose={() => setCheckoutOpen(false)}
        onDone={() => {
          setCheckoutOpen(false);
          toast.success(L("Abonnement de test activé", "Test subscription activated"), {
            description: L(
              "Aucun paiement réel n'a été effectué. Gérez-le depuis Abonnement.",
              "No real payment was made. Manage it from Subscription.",
            ),
          });
          navigate({ to: "/abonnement" });
        }}
        onAlreadyActive={() => {
          setCheckoutOpen(false);
          setCurrentPlan("plus");
          toast.info(L("Votre offre Pro est déjà active", "Your Pro plan is already active"), {
            description: L("Gérez-la depuis Abonnement.", "Manage it from Subscription."),
          });
          navigate({ to: "/abonnement" });
        }}
      />
    </PageShell>
  );
}