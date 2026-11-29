import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Une proposition de la bibliothèque historique. */
export default function HistoricalResultCard({ title, subtitle, active, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        "w-full rounded-md border p-2 text-left transition-colors",
        active
          ? "border-primary bg-accent shadow-card"
          : "border-border bg-card hover:border-primary/35 hover:bg-muted/50",
      )}
    >
      <span className="flex items-center gap-1.5">
        <span className="text-[11.5px] font-bold text-foreground">{title}</span>
        {active ? <Check className="h-3 w-3 shrink-0 text-primary" strokeWidth={3} aria-hidden="true" /> : null}
      </span>
      <span className="mt-0.5 block text-[10px] leading-snug text-muted-foreground">{subtitle}</span>
    </button>
  );
}