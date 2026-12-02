import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, MailX } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { useLang } from "@/lib/i18n/LanguageContext";

/**
 * Page publique de désabonnement.
 *
 * Le jeton arrive dans le fragment d'URL (#token=...), jamais dans le chemin :
 * il n'apparaît donc pas dans les journaux serveur. Le désabonnement est
 * appliqué immédiatement au chargement, par un appel au service d'emails de la
 * plateforme, qui tient la liste des adresses désabonnées.
 */
export const Route = createFileRoute("/unsubscribe")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Désabonnement — VDCrafts" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: UnsubscribePage,
});

function UnsubscribePage() {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);
  const [status, setStatus] = useState("loading");

  const run = useCallback(async () => {
    const inPreview =
      window.self !== window.top || /^preview(-sandbox)?--/.test(window.location.hostname);
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");

    if (!token) {
      // Dans l'éditeur, aucun jeton n'est présent : on montre la page finale
      // sans rien désabonner. Hors aperçu, le lien est simplement invalide.
      setStatus(inPreview ? "preview" : "invalid");
      return;
    }

    setStatus("loading");
    try {
      const response = await fetch("/api/app-emails/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (response.ok) setStatus("done");
      else if (response.status === 400) setStatus("invalid");
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    run();
  }, [run]);

  const content = {
    loading: {
      icon: Loader2,
      spin: true,
      tone: "text-brand-cyan-ink bg-brand-cyan/10",
      title: L("Désabonnement en cours…", "Unsubscribing…"),
      text: L(
        "Nous traitons votre demande, cela ne prend qu'un instant.",
        "We are processing your request, this only takes a moment.",
      ),
    },
    done: {
      icon: CheckCircle2,
      tone: "text-brand-green-ink bg-brand-green/10",
      title: L("Vous êtes désabonné", "You are unsubscribed"),
      text: L(
        "Vous ne recevrez plus nos emails d'information. Les emails transactionnels, comme les reçus ou la réinitialisation de mot de passe, continuent de vous être envoyés.",
        "You will no longer receive our informational emails. Transactional emails, such as receipts or password resets, will still reach you.",
      ),
    },
    preview: {
      icon: CheckCircle2,
      tone: "text-brand-green-ink bg-brand-green/10",
      title: L("Vous êtes désabonné", "You are unsubscribed"),
      text: L(
        "Vous ne recevrez plus nos emails d'information. Les emails transactionnels, comme les reçus ou la réinitialisation de mot de passe, continuent de vous être envoyés.",
        "You will no longer receive our informational emails. Transactional emails, such as receipts or password resets, will still reach you.",
      ),
      badge: L("Aperçu", "Preview"),
    },
    invalid: {
      icon: MailX,
      tone: "text-brand-orange-ink bg-brand-orange/10",
      title: L("Lien invalide ou expiré", "Invalid or expired link"),
      text: L(
        "Ce lien de désabonnement n'est plus valable. Utilisez le lien présent dans le dernier email que vous avez reçu.",
        "This unsubscribe link is no longer valid. Use the link in the most recent email you received.",
      ),
    },
    error: {
      icon: AlertTriangle,
      tone: "text-brand-orange-ink bg-brand-orange/10",
      title: L("Le désabonnement n'a pas abouti", "The unsubscribe did not complete"),
      text: L(
        "Une erreur est survenue. Vous pouvez réessayer, ou utiliser le lien présent dans le dernier email reçu.",
        "Something went wrong. You can try again, or use the link in the most recent email you received.",
      ),
    },
  }[status];

  const Icon = content.icon;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 items-center px-4 sm:px-6">
        <Link to="/" aria-label="VDCrafts">
          <Logo size={26} />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-card sm:p-8">
          <span className={`flex h-11 w-11 items-center justify-center rounded-lg ${content.tone}`}>
            <Icon className={`h-5 w-5 ${content.spin ? "animate-spin" : ""}`} strokeWidth={2} />
          </span>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <h1 className="text-[1.15rem] font-extrabold tracking-[-0.025em] text-foreground">
              {content.title}
            </h1>
            {content.badge ? (
              <span className="rounded-full border border-border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">
                {content.badge}
              </span>
            ) : null}
          </div>

          <p role="status" className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            {content.text}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {status === "error" ? (
              <button
                type="button"
                onClick={run}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {L("Réessayer", "Try again")}
              </button>
            ) : null}
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3.5 text-[12px] font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {L("Retour à VDCrafts", "Back to VDCrafts")}
            </Link>
          </div>

          <p className="mt-5 border-t border-border pt-3 text-[10.5px] leading-relaxed text-muted-foreground">
            {L(
              "Vous pouvez aussi nous écrire depuis la page Contact pour toute question sur vos données.",
              "You can also reach us from the Contact page for any question about your data.",
            )}
          </p>
        </div>
      </main>
    </div>
  );
}