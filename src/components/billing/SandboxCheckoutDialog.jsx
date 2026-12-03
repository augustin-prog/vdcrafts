import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CreditCard, Loader2, ShieldCheck, X } from "lucide-react";
import { confirmSandboxPayment, startSandboxSubscription } from "@/lib/billing-fns";

/**
 * Paiement simulé : aucune carte réelle, aucun appel à un prestataire.
 * L'abonnement n'est activé qu'après confirmation côté serveur.
 */
export default function SandboxCheckoutDialog({ open, onClose, onDone, onAlreadyActive, lang = "fr", amountLabel }) {
  const start = useServerFn(startSandboxSubscription);
  const confirm = useServerFn(confirmSandboxPayment);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const L = (fr, en) => (lang === "en" ? en : fr);

  if (!open) return null;

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      const session = await start();
      // Abonnement déjà actif : la page affiche l'offre actuelle et ouvre sa gestion.
      if (session?.status === "already_active") {
        onAlreadyActive?.(session.entitlements);
        return;
      }
      const entitlements = await confirm({ data: { checkout_id: session.checkout_id } });
      onDone?.(entitlements);
    } catch (err) {
      setError(err?.message || L("Le paiement simulé a échoué.", "The simulated payment failed."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-sm"
      onClick={busy ? undefined : onClose}
    >
      <div
        className="animate-ui-pop w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-float"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[13.5px] font-bold text-foreground">
              {L("Abonnement Plus — paiement simulé", "Plus plan — simulated payment")}
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {L("Mode test : aucun débit, aucune carte réelle.", "Test mode: no charge, no real card.")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={L("Fermer", "Close")}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2">
          <span className="text-[11.5px] font-semibold text-foreground">{L("Total mensuel", "Monthly total")}</span>
          <span className="text-[13px] font-extrabold text-foreground">{amountLabel}</span>
        </div>

        <div className="mt-3">
          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
            {L("Carte de test", "Test card")}
          </p>
          <div className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-2">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <span className="font-mono text-[12px] text-foreground">4242 4242 4242 4242</span>
            <span className="ml-auto text-[10.5px] text-muted-foreground">12/30</span>
          </div>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground">
            {L(
              "Cette carte est fictive et ne peut pas être remplacée par un vrai numéro : aucun champ de carte n'est transmis.",
              "This card is fictitious and cannot be replaced by a real number: no card field is submitted.",
            )}
          </p>
        </div>

        <label className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-foreground/85">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 accent-[hsl(var(--primary))]"
          />
          <span>
            {L(
              "Je comprends qu'il s'agit d'une simulation en mode test et que l'offre Plus est en préparation.",
              "I understand this is a test-mode simulation and that the Plus plan is being prepared.",
            )}
          </span>
        </label>

        {error ? (
          <p role="alert" className="mt-2 rounded-md bg-destructive/10 px-2 py-1.5 text-[11px] text-destructive">
            {error}
          </p>
        ) : null}

        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-8 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted disabled:opacity-50"
          >
            {L("Annuler", "Cancel")}
          </button>
          <button
            type="button"
            onClick={run}
            disabled={busy || !accepted}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            {L("Simuler le paiement", "Simulate payment")}
          </button>
        </div>
      </div>
    </div>
  );
}