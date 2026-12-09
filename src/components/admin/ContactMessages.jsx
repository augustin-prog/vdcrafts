import { Loader2 } from "lucide-react";

/**
 * Liste des messages du formulaire de contact avec statut traité / non traité.
 * L'affichage n'est monté que dans l'espace Administration (rôle admin).
 */
export default function ContactMessages({ messages, onToggle, busyId, lang }) {
  const L = (fr, en) => (lang === "en" ? en : fr);

  if (!messages?.length) {
    return (
      <p className="mt-2 text-[11px] text-muted-foreground">
        {L("Aucun message reçu pour l'instant.", "No message received yet.")}
      </p>
    );
  }

  return (
    <ul className="mt-2 divide-y divide-border">
      {messages.map((row) => {
        const handled = row.status === "traite";
        const busy = busyId === row.id;
        return (
          <li key={row.id} className="py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={
                  handled
                    ? "rounded-full bg-brand-green/12 px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-green-ink"
                    : "rounded-full bg-brand-yellow/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-yellow-ink"
                }
              >
                {handled ? L("Traité", "Handled") : L("Non traité", "Not handled")}
              </span>
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase text-muted-foreground">
                {row.topic || "—"}
              </span>
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-foreground">
                {row.name || L("Nom non indiqué", "No name")} ·{" "}
                <a href={`mailto:${row.email}`} className="text-primary hover:underline">
                  {row.email}
                </a>
              </span>
              <span className="text-[10px] text-muted-foreground">
                {row.created_date
                  ? new Date(row.created_date).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR")
                  : ""}
              </span>
              <button
                type="button"
                onClick={() => onToggle(row)}
                disabled={busy}
                className="inline-flex h-6 items-center gap-1 rounded-md border border-border px-2 text-[10px] font-semibold transition-colors hover:bg-muted disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                {handled ? L("Rouvrir", "Reopen") : L("Marquer traité", "Mark handled")}
              </button>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-[11.5px] leading-relaxed text-foreground/85">{row.message}</p>
            <div className="mt-1 flex flex-wrap gap-3 text-[10px] text-muted-foreground">
              {row.notified_at ? <span>{L("E-mail de notification envoyé", "Notification email sent")}</span> : null}
              {!row.notified_at && row.notify_error ? (
                <span className="text-destructive">
                  {L("Notification non envoyée", "Notification not sent")} : {row.notify_error}
                </span>
              ) : null}
              {row.handled_at ? (
                <span>
                  {L("Traité le", "Handled on")}{" "}
                  {new Date(row.handled_at).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR")}
                  {row.handled_by ? ` · ${row.handled_by}` : ""}
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}