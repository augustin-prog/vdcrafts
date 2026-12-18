import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Info } from "lucide-react";
import { toast } from "sonner";
import PageShell from "@/components/site/PageShell";
import PlanCard from "@/components/billing/PlanCard";
import PricingNeeds from "@/components/billing/PricingNeeds";
import ExpertOfferPreview from "@/components/billing/ExpertOfferPreview";
import SlidingTabs from "@/components/ui/SlidingTabs";
import SandboxCheckoutDialog from "@/components/billing/SandboxCheckoutDialog";
import { getMyBilling, getPublicPlans } from "@/lib/billing-fns";
import { DEFAULT_PLANS, formatPrice, isUnlimited, effectiveLimit } from "@/lib/billing/plans";
import { approvedPeriodPrice, primaryPeriodPrice, PRIMARY_BILLING_PERIODS } from "@/lib/billing/pricing-preview.js";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/tarifs")({
  head: () => ({
    meta: [
      { title: "Offres et tarifs — VDCrafts" },
      {
        name: "description",
        content:
          "Découvrez les offres VDCrafts : création sans compte, compte Free gratuit et futures offres Pro et Premium. Aucun abonnement nécessaire pour commencer.",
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
  const proPrice=primaryPeriodPrice("pro",period,plans.plus.price_cents,plans.plus.currency);
  const premiumPrice=primaryPeriodPrice("premium",period);
  const sixMonthOffers=[
    {name:"Pro",price:approvedPeriodPrice("pro","semiannual",plans.plus.price_cents,plans.plus.currency),currency:plans.plus.currency},
    {name:"Premium",price:approvedPeriodPrice("premium","semiannual"),currency:"EUR"},
  ];
  const periodDetail=(price,currency)=>{
    if(!price)return L("Tarif de cette période à confirmer","Price for this period to be confirmed");
    const total=formatPrice(price.totalCents,currency,lang);
    const savings=formatPrice(price.savingsCents,currency,lang);
    if(price.months===1)return L(`${total} par mois`,`${total} per month`);
    return L(`${total} par an · ${savings} économisés (env. ${price.discountPercent} %)`,`${total} per year · save ${savings} (about ${price.discountPercent}%)`);
  };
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
    L("Effets standards et images clés simples (prévues)", "Standard effects and simple keyframes (planned)"),
    L("Découverte vidéo, export 720p selon les coûts (prévu)", "Video preview, 720p export depending on costs (planned)"),
    L("Partage privé par lien révocable", "Private sharing with a revocable link"),
    L(
      `${plans.free.quotas.ai_generations_per_month} réponses IA/mois actuellement`,
      `${plans.free.quotas.ai_generations_per_month} AI answers/month currently`,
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
    L(`${n(effectiveLimit(plans.plus,"objects_per_project"))} objets par support`, `${n(effectiveLimit(plans.plus,"objects_per_project"))} objects per file`),
    L("Exports HD", "HD exports"),
    L("Modèles premium", "Premium templates"),
    L("Timeline de production complète (prévue)", "Full production timeline (planned)"),
    L("Montage multipiste limité, vidéo 1080p (prévu)", "Limited multitrack editing, 1080p video (planned)"),
    L(
      `${plans.plus.quotas.ai_generations_per_month} réponses IA/mois (configuration actuelle, quota final à valider)`,
      `${plans.plus.quotas.ai_generations_per_month} AI answers/month (current settings; final quota pending)`,
    ),
  ];

  const premiumPoints = [
    L("Tout Pro, avec automatisation avancée", "Everything planned for Pro, with advanced automation"),
    L("Très haute résolution et exports par lots", "Very high resolution and batch exports"),
    L("Montage vidéo complet, jusqu’à 4K si viable", "Full video editing, up to 4K if viable"),
    L("Fonctions et quotas IA renforcés, à déterminer", "Enhanced AI features and quotas, to be determined"),
    L("Capacités de projets et stockage à valider", "Project and storage capacity to be confirmed"),
  ];
  const pending=L("À définir", "To be defined");
  const rows = [
    {
      label: L("Supports en ligne", "Online projects"),
      guest: "0",
      free: n(plans.free.quotas.projects),
      plus: n(effectiveLimit(plans.plus,"projects")),
    },
    {
      label: L("Pages par support", "Pages per file"),
      guest: String(plans.guest.quotas.pages_per_project),
      free: n(plans.free.quotas.pages_per_project),
      plus: n(effectiveLimit(plans.plus,"pages_per_project")),
    },
    {
      label: L("Objets par support", "Objects per file"),
      guest: String(plans.guest.quotas.objects_per_project),
      free: n(plans.free.quotas.objects_per_project),
      plus: n(effectiveLimit(plans.plus,"objects_per_project")),
    },
    {
      label: L("Dossiers", "Folders"),
      guest: "0",
      free: n(plans.free.quotas.folders),
      plus: n(effectiveLimit(plans.plus,"folders")),
    },
    {
      label: L("Calques par support", "Layers per file"),
      guest: String(plans.guest.quotas.layers_per_project),
      free: n(plans.free.quotas.layers_per_project),
      plus: n(effectiveLimit(plans.plus,"layers_per_project")),
    },
    {
      label: L("Exports", "Exports"),
      guest: L("PNG, JPEG, projet", "PNG, JPEG, project"),
      free: L("+ PDF, SVG", "+ PDF, SVG"),
      plus: L("+ exports HD", "+ HD exports"),
      premium: L("Très haute résolution et lots (prévu)", "Very high resolution and batches (planned)"),
    },
    {
      label: L("Partage privé", "Private sharing"),
      guest: L("Non", "No"),
      free: L("Oui", "Yes"),
      plus: L("Oui", "Yes"), premium: L("Oui, prévu", "Yes, planned"),
    },
    {
      label: L("Réponses IA générées / mois", "AI answers / month"),
      guest: "0",
      free: String(plans.free.quotas.ai_generations_per_month),
      plus: String(plans.plus.quotas.ai_generations_per_month),
    },
    {label:L("Animation (cible)", "Animation (target)"),free:L("Effets et images clés simples","Effects and basic keyframes"),plus:L("Timeline complète","Full timeline"),premium:L("Automatisation","Automation")},
    {label:L("Vidéo (cible)","Video (target)"),free:L("Découverte, jusqu’à 720p si viable","Preview, up to 720p if viable"),plus:L("Multipiste limité · 1080p","Limited multitrack · 1080p"),premium:L("Complet · 4K si viable","Full · 4K if viable")},
  ];

  return (
    <PageShell
      eyebrow={L("Offres", "Plans")}
      title={L("Créez librement, payez seulement si vous en avez besoin.", "Create freely, pay only if you need to.")}
      intro={L(
        "Créez gratuitement, avec ou sans compte. L'offre Free permet de conserver vos supports en ligne. Les offres Pro et Premium sont en préparation et resteront facultatives.",
        "Create for free, with or without an account. The Free plan lets you keep projects online. The upcoming Pro and Premium plans will be optional.",
      )}
      wide
    >
      <div className="mb-5 flex items-start gap-2 rounded-xl border border-brand-yellow/40 bg-brand-yellow/10 p-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brand-yellow-ink" />
        <p className="text-[11.5px] leading-relaxed text-foreground/85">
          {L(
            "Les offres Pro et Premium ne sont pas encore ouvertes à la souscription publique. Aucun paiement réel n'est effectué pour le moment.",
            "Pro and Premium are not yet open for public subscriptions. No real payments are processed at present.",
          )}
        </p>
      </div>

      <div className="mb-7 flex flex-col items-center gap-2 text-center">
        <SlidingTabs items={PRIMARY_BILLING_PERIODS.map(id=>[id,id==="monthly"?L("Mensuel","Monthly"):L("Annuel","Yearly")])} value={period} onChange={setPeriod} label={L("Périodicité de facturation","Billing period")} className="w-full max-w-[390px]"/>
        <p className="text-xs text-muted-foreground">{L("Tarifs prévisionnels · paiement non disponible.","Planned pricing · payments not available.")}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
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
          priceCents={proPrice?.monthlyEquivalentCents}
          price={L("À confirmer","To be confirmed")}
          currency={plans.plus.currency}
          lang={lang}
          priceDetail={periodDetail(proPrice,plans.plus.currency)}
          period={proPrice?L("/ mois","/ month"):""}
          badge={L("En préparation", "In preparation")}
          disabled={!sandboxOpen||period!=="monthly"}
          current={currentPlan === "plus"}
          currentLabel={L("Offre actuelle", "Current plan")}
          points={plusPoints}
          note={sandboxOpen ? L("Paiement simulé réservé aux administrateurs. Aucun débit réel.", "Simulated payment for administrators only. No real charge.") : L("Abonnement en préparation. Aucun paiement disponible pour le moment.", "Subscription in preparation. Payments are not available yet.")}
          cta={
            period!=="monthly" ? L("En préparation","In preparation") : !sandboxOpen
              ? L("Bientôt disponible", "Coming soon")
              : isAuthenticated
                ? L("Tester l'abonnement", "Test the subscription")
                : L("Se connecter pour tester", "Sign in to test")
          }
          onChoose={() => {
            if (!sandboxOpen||period!=="monthly") return;
            if (!isAuthenticated) {
              navigateToLogin();
              return;
            }
            setCheckoutOpen(true);
          }}
        />
        <PlanCard
          name="Premium"
          tagline={L("Production avancée", "Advanced production")}
          priceCents={premiumPrice.monthlyEquivalentCents}
          currency="EUR"
          lang={lang}
          priceDetail={periodDetail(premiumPrice,"EUR")}
          period={L("/ mois","/ month")}
          badge={L("En préparation", "In preparation")}
          points={premiumPoints}
          note={L("Fonctions, crédits et quotas à valider avant ouverture. Aucun abonnement disponible.", "Features, credits and quotas to be validated before launch. No subscription available.")}
          cta={L("Bientôt disponible", "Coming soon")}
          disabled
        />
      </div>
      <section aria-labelledby="six-month-options" className="mt-5 rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="six-month-options" className="text-sm font-bold">{L("Option 6 mois","6-month option")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {sixMonthOffers.map(({name,price,currency})=>(
            <article key={name} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-border bg-background p-3">
              <h3 className="text-sm font-semibold">{name}</h3>
              <p className="flex flex-wrap items-baseline gap-1">
                {price?<><span className="text-xl font-extrabold tabular-nums">{formatPrice(price.totalCents,currency,lang)}</span><span className="text-xs text-muted-foreground">{L("pour 6 mois","for 6 months")}</span></>:<span className="text-xs text-muted-foreground">{L("Tarif à confirmer","Price pending")}</span>}
              </p>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">{L("Essayer sans compte", "Try without an account")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{guestPoints.join(" · ")}</p>
        </div>
        <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-accent" onClick={()=>navigate({to:isAuthenticated?"/dashboard":"/demo"})}>{L("Commencer","Get started")}</button>
      </section>

      <PricingNeeds plans={plans} period={period} lang={lang}/>
      {isAuthenticated && user?.role === "admin" && <ExpertOfferPreview plans={plans} lang={lang}/>}
      <section className="mt-8 overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[13.5px] font-bold text-foreground">{L("Comparer les offres", "Compare plans")}</h2>
        </div>
        <div className="thin-scrollbar overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-border text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2 font-bold">{L("Inclus", "Included")}</th>
                <th className="px-3 py-2 font-bold">Free</th>
                <th className="px-3 py-2 font-bold">Pro</th>
                <th className="px-3 py-2 font-bold">Premium</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-border/60 last:border-0">
                  <th scope="row" className="px-4 py-2 text-[11.5px] font-medium text-foreground/85">
                    {row.label}
                  </th>
                  <td className="px-3 py-2 text-[11.5px] text-foreground">{row.free}</td>
                  <td className="px-3 py-2 text-[11.5px] text-foreground">{row.plus}</td>
                  <td className="px-3 py-2 text-[11.5px] text-foreground">{row.premium??pending}</td>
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

      <section className="mt-4 rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-bold">{L("Crédits IA et vidéo (prévus)","AI and video credits (planned)")}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{L("Deux soldes distincts, crédits inclus reportables dans un plafond propre à chaque offre, et solde séparé pour les crédits achetés. Après épuisement : attendre le renouvellement, acheter des crédits ou changer d’offre. Aucun achat automatique. Quotas, plafonds et prix des packs à définir après mesure des coûts.","Separate AI and video balances, included credits rolled over up to a plan-specific cap, and separately tracked purchased credits. On exhaustion: wait for renewal, buy credits, or change plans. No automatic purchases. Quotas, caps and pack prices depend on measured costs.")}</p>
      </section>
      <section className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-[12.5px] font-bold text-foreground">{L("Résiliation et dépassement", "Cancellation and overage")}</h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            {L(
              "Politique prévue : aucune création n’est supprimée après résiliation. Consultation, modification avec les outils Free, export standard et suppression restent possibles. La création de nouveaux projets au-delà du quota Free est bloquée. Les éléments existants sont conservés ; l’ajout de nouvelles fonctions payantes nécessite une offre compatible.",
              "Planned policy: no project is deleted on cancellation. Viewing, editing with Free tools, standard export and deletion remain possible. New projects above the Free quota are blocked. Existing elements are retained; adding new paid features requires an eligible plan.",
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