import { AlertTriangle, Database, HardDrive, Sparkles } from "lucide-react";
import AnimatedCount from "@/components/ui/AnimatedCount";

const formatBytes = (bytes) => {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} o`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} Ko`;
  return `${(value / (1024 * 1024)).toFixed(1)} Mo`;
};

/** Statistiques, stockage estimé et incidents d'abonnement. */
export default function AdminStatsPanel({ stats, counters = [], events = [], invoices = [], lang = "fr" }) {
  const L = (fr, en) => (lang === "en" ? en : fr);
  const global = counters.find((row) => row.scope === "global");
  const aiGenerations = counters
    .filter((row) => row.scope === "user")
    .reduce((sum, row) => sum + Number(row.ai_generations || 0), 0);
  const denied = counters.reduce((sum, row) => sum + Number(row.blocked || 0), 0);
  const sandboxInvoices = invoices.filter((row) => row.sandbox).length;

  const cards = [
    {
      icon: Database,
      label: L("Supports enregistrés", "Stored projects"),
      value: stats?.project_total ?? 0,
    },
    {
      icon: HardDrive,
      label: L("Stockage estimé", "Estimated storage"),
      value: formatBytes(stats?.storage?.estimated_bytes),
      hint: L(
        `Estimation sur ${stats?.storage?.sampled ?? 0} supports récents.`,
        `Estimate from ${stats?.storage?.sampled ?? 0} recent files.`,
      ),
    },
    {
      icon: Sparkles,
      label: L("Réponses générées (mois)", "Generated answers (month)"),
      value: aiGenerations,
      hint: L(
        `${global?.ai_credits || 0} crédits au total, ${denied} refus.`,
        `${global?.ai_credits || 0} credits total, ${denied} denied.`,
      ),
    },
    {
      icon: AlertTriangle,
      label: L("Factures de test", "Test invoices"),
      value: sandboxInvoices,
    },
  ];

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border border-border bg-background p-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-accent text-accent-foreground">
              <card.icon className="h-3 w-3" />
            </span>
            <p className="mt-1.5 text-[14px] font-extrabold leading-none text-foreground">{typeof card.value==="number"?<AnimatedCount value={card.value}/>:card.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-foreground">{card.label}</p>
            {card.hint ? <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{card.hint}</p> : null}
          </div>
        ))}
      </div>

      <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {L("Incidents et événements récents", "Recent incidents and events")}
      </p>
      {events.length ? (
        <ul className="mt-1.5 divide-y divide-border">
          {events.map((event) => (
            <li key={event.id} className="flex flex-wrap items-center gap-2 py-1.5">
              <span
                className={
                  event.status === "failed"
                    ? "rounded-full bg-destructive/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-destructive"
                    : event.status === "processed"
                      ? "rounded-full bg-brand-green/12 px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-green-ink"
                      : "rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase text-muted-foreground"
                }
              >
                {event.status}
              </span>
              <span className="min-w-0 flex-1 truncate text-[10.5px] text-foreground">{event.type}</span>
              <span className="truncate text-[10px] text-muted-foreground">{event.message || "—"}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          {L("Aucun événement enregistré.", "No event recorded.")}
        </p>
      )}
    </div>
  );
}