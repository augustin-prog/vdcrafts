import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CreditCard,
  Loader2,
  ReceiptText,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/ui/theme-toggle";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import UsageMeter from "@/components/billing/UsageMeter";
import {
  cancelSubscription,
  getMyBilling,
  refundSandboxInvoice,
  resumeSubscription,
  updateSandboxCard,
} from "@/lib/billing-fns";
import { formatPrice } from "@/lib/billing/plans";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/_authed/abonnement")({
  head: () => ({ meta: [{ title: "Abonnement — VDCraft" }] }),
  component: SubscriptionPage,
});

const STATUS_LABELS = {
  active: { fr: "Actif", en: "Active" },
  trialing: { fr: "Période d'essai", en: "Trial" },
  past_due: { fr: "Paiement échoué", en: "Payment failed" },
  canceled: { fr: "Résilié", en: "Canceled" },
  refunded: { fr: "Remboursé (simulation)", en: "Refunded (simulated)" },
  incomplete: { fr: "En attente de confirmation", en: "Awaiting confirmation" },
  inactive: { fr: "Aucun abonnement", en: "No subscription" },
};

function Section({ title, text, icon: Icon, children }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-card">
      <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
        {Icon ? <Icon className="h-3.5 w-3.5 text-brand-cyan-ink" /> : null}
        {title}
      </h2>
      {text ? <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{text}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function SubscriptionPage() {
  const { lang } = useLang();
  const navigate = useNavigate();
  const load = useServerFn(getMyBilling);
  const cancel = useServerFn(cancelSubscription);
  const resume = useServerFn(resumeSubscription);
  const refund = useServerFn(refundSandboxInvoice);
  const updateCard = useServerFn(updateSandboxCard);

  const [data, setData] = useState({ entitlements: null, invoices: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  const L = (fr, en) => (lang === "en" ? en : fr);
  const dateLabel = (value) =>
    value
      ? new Date(value).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      : "—";

  const reload = useCallback(async () => {
    try {
      const result = await load();
      setData({ entitlements: result?.entitlements || null, invoices: result?.invoices || [] });
    } catch {
      toast.error(L("Chargement impossible", "Loading failed"));
    } finally {
      setLoading(false);
    }
  }, [load, lang]);

  useEffect(() => {
    reload();
  }, [reload]);

  const run = async (key, action, success) => {
    setBusy(key);
    try {
      await action();
      await reload();
      toast.success(success);
    } catch (error) {
      toast.error(error?.message || L("Action impossible", "Action failed"));
    } finally {
      setBusy("");
    }
  };

  const entitlements = data.entitlements;
  const subscription = entitlements?.subscription;
  const status = subscription?.status || "inactive";
  const planName = entitlements?.planLabel?.[lang] || entitlements?.plan || "Free";
  const price = formatPrice(entitlements?.price_cents || 0, entitlements?.currency || "EUR", lang);

  return (
    <div className="min-h-screen bg-background">
      <header className="flex h-14 items-center gap-3 border-b border-border bg-card px-3 sm:px-5">
        <button
          type="button"
          onClick={() => navigate({ to: "/dashboard" })}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {L("Mon espace", "My space")}
        </button>
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <span className="hidden sm:block">
          <Logo size={24} />
        </span>
        <span className="ml-auto" />
        <LanguageSwitcher compact className="hidden sm:inline-flex" />
        <ThemeToggle className="h-8 w-8" />
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <h1 className="text-[1.5rem] font-extrabold tracking-[-0.025em] text-foreground">
          {L("Abonnement", "Subscription")}
        </h1>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {L(
            "Offre en cours, consommation, factures et moyen de paiement. Mode test : aucun paiement réel.",
            "Current plan, usage, invoices and payment method. Test mode: no real payment.",
          )}
        </p>

        {loading || !entitlements ? (
          <div className="mt-6 space-y-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-28 animate-pulse rounded-xl border border-border bg-card" />
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <section className="rounded-xl border border-border bg-card p-4 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    {L("Offre actuelle", "Current plan")}
                  </p>
                  <p className="mt-0.5 text-[19px] font-extrabold tracking-[-0.02em] text-foreground">{planName}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {STATUS_LABELS[status]?.[lang] || status}
                    {subscription?.current_period_end
                      ? ` · ${L("jusqu'au", "until")} ${dateLabel(subscription.current_period_end)}`
                      : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[15px] font-extrabold text-foreground">{price}</p>
                  <p className="text-[10.5px] text-muted-foreground">{L("/ mois", "/ month")}</p>
                </div>
              </div>

              {subscription?.cancel_at_period_end ? (
                <p className="mt-3 rounded-md bg-brand-orange/12 px-2 py-1.5 text-[11px] leading-relaxed text-brand-orange-ink">
                  {L(
                    `Résiliation programmée : l'accès Plus reste actif jusqu'au ${dateLabel(subscription.current_period_end)}, puis retour à Free sans suppression de vos supports.`,
                    `Cancellation scheduled: Plus stays active until ${dateLabel(subscription.current_period_end)}, then back to Free without deleting your files.`,
                  )}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to="/tarifs"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground"
                >
                  {L("Voir les offres", "See plans")} <ArrowRight className="h-3 w-3" />
                </Link>

                {entitlements.plan === "plus" ? (
                  subscription?.cancel_at_period_end ? (
                    <button
                      type="button"
                      onClick={() =>
                        run("resume", () => resume(), L("Abonnement repris", "Subscription resumed"))
                      }
                      disabled={busy === "resume"}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted disabled:opacity-60"
                    >
                      {busy === "resume" ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                      {L("Reprendre l'abonnement", "Resume subscription")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        run("cancel", () => cancel(), L("Résiliation programmée", "Cancellation scheduled"))
                      }
                      disabled={busy === "cancel"}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted disabled:opacity-60"
                    >
                      {busy === "cancel" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Ban className="h-3 w-3" />}
                      {L("Résilier en fin de période", "Cancel at period end")}
                    </button>
                  )
                ) : null}
              </div>
            </section>

            <Section
              title={L("Consommation", "Usage")}
              text={L(
                "Les quotas sont vérifiés côté serveur. Un dépassement ne supprime jamais de support : l'accès, l'export et la suppression restent disponibles.",
                "Quotas are checked server-side. An overage never deletes a file: access, export and deletion remain available.",
              )}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <UsageMeter
                  label={L("Supports en ligne", "Online projects")}
                  used={entitlements.usage.projects}
                  limit={entitlements.limits.projects}
                  unlimitedLabel={L("sans quota", "no cap")}
                  hint={
                    entitlements.commercial_cap
                      ? undefined
                      : L("Sans quota commercial : plafond technique appliqué.", "No commercial cap: technical ceiling applied.")
                  }
                />
                <UsageMeter
                  label={L("Dossiers", "Folders")}
                  used={entitlements.usage.folders}
                  limit={entitlements.limits.folders}
                  unlimitedLabel={L("sans quota", "no cap")}
                />
                <UsageMeter
                  label={L("Réponses générées ce mois", "Generated answers this month")}
                  used={entitlements.usage.ai_generations}
                  limit={entitlements.limits.ai_generations_per_month}
                  hint={L(
                    "Seuls les appels génératifs sont comptés. La FAQ et les réponses enregistrées sont illimitées.",
                    "Only generative calls are counted. The FAQ and recorded answers are unlimited.",
                  )}
                />
                <div className="rounded-md bg-muted/50 p-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {L("Budget global de l'app", "App-wide budget")}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-foreground">
                    {entitlements.ai.budget.limit > 0
                      ? `${entitlements.ai.budget.used} / ${entitlements.ai.budget.limit} ${L("crédits ce mois", "credits this month")}`
                      : L("Non plafonné", "Not capped")}
                  </p>
                  {entitlements.ai.budget.reached ? (
                    <p className="mt-1 text-[10.5px] text-brand-orange-ink">
                      {L("Budget atteint : réponses générées suspendues.", "Budget reached: generated answers paused.")}
                    </p>
                  ) : null}
                </div>
              </div>
            </Section>

            <Section
              title={L("Moyen de paiement (test)", "Payment method (test)")}
              text={L(
                "Seuls quatre chiffres et une date sont conservés. Aucun numéro de carte complet n'est reçu.",
                "Only four digits and an expiry are stored. No full card number is ever received.",
              )}
              icon={CreditCard}
            >
              {subscription?.payment_method?.last4 ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-[11.5px] text-foreground">
                    <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                    {subscription.payment_method.brand} ···· {subscription.payment_method.last4}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{subscription.payment_method.exp}</span>
                  <div className="ml-auto flex gap-1.5">
                    {["4242", "5555"].map((last4) => (
                      <button
                        key={last4}
                        type="button"
                        onClick={() =>
                          run(`card-${last4}`, () => updateCard({ data: { last4 } }), L("Carte de test mise à jour", "Test card updated"))
                        }
                        disabled={busy === `card-${last4}` || subscription.payment_method.last4 === last4}
                        className="h-7 rounded-md border border-border px-2 text-[10.5px] font-semibold hover:bg-muted disabled:opacity-50"
                      >
                        {L("Carte", "Card")} {last4}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[11.5px] text-muted-foreground">
                  {L("Aucune carte de test enregistrée.", "No test card stored.")}
                </p>
              )}
            </Section>

            <Section title={L("Factures", "Invoices")} icon={ReceiptText}>
              {data.invoices.length ? (
                <ul className="divide-y divide-border">
                  {data.invoices.map((invoice) => (
                    <li key={invoice.id} className="flex flex-wrap items-center gap-2 py-2 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] font-semibold text-foreground">{invoice.number}</p>
                        <p className="text-[10.5px] text-muted-foreground">
                          {dateLabel(invoice.created_date)} · {invoice.description || L("Abonnement", "Subscription")}
                        </p>
                      </div>
                      <span className="text-[11.5px] font-semibold text-foreground">
                        {formatPrice(invoice.amount_cents, invoice.currency || "EUR", lang)}
                      </span>
                      <span
                        className={
                          invoice.status === "paid"
                            ? "rounded-full bg-brand-green/12 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-brand-green-ink"
                            : invoice.status === "refunded"
                              ? "rounded-full bg-brand-violet/12 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-brand-violet-ink"
                              : invoice.status === "failed"
                                ? "rounded-full bg-destructive/10 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-destructive"
                                : "rounded-full bg-muted px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground"
                        }
                      >
                        {invoice.status}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11.5px] text-muted-foreground">
                  {L("Aucune facture pour le moment.", "No invoice yet.")}
                </p>
              )}
            </Section>

            <Section
              title={L("Mode test et retour à Free", "Test mode and back to Free")}
              text={L(
                "Le remboursement est simulé : il marque la dernière facture comme remboursée et ramène immédiatement le compte à l'offre Free. Vos supports ne sont pas supprimés.",
                "The refund is simulated: it marks the last invoice as refunded and immediately returns the account to Free. Your files are not deleted.",
              )}
              icon={ShieldAlert}
            >
              <button
                type="button"
                onClick={() => {
                  const ok = window.confirm(
                    L(
                      "Simuler un remboursement et revenir à l'offre Free ? Aucun support ne sera supprimé.",
                      "Simulate a refund and return to Free? No file will be deleted.",
                    ),
                  );
                  if (ok) run("refund", () => refund(), L("Remboursement simulé, retour à Free", "Simulated refund, back to Free"));
                }}
                disabled={busy === "refund" || entitlements.plan !== "plus"}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted disabled:opacity-50"
              >
                {busy === "refund" ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                {L("Rembourser (simulation)", "Refund (simulated)")}
              </button>
            </Section>
          </div>
        )}
      </main>
    </div>
  );
}