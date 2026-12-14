import { cn } from "@/lib/utils";

/** Consommation et limite : le texte explique toujours la limite affichée. */
export default function UsageMeter({ label, used = 0, limit = 0, hint, unlimitedLabel = "sans quota", prominent = false }) {
  const unlimited = limit < 0;
  const percent = unlimited ? 0 : limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  const tone = percent >= 100 ? "bg-destructive" : percent >= 80 ? "bg-brand-orange" : "bg-brand-cyan";

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className={cn("font-semibold text-foreground", prominent ? "text-sm" : "text-[11.5px]")}>{label}</span>
        <span className={cn("shrink-0 tabular-nums", prominent ? "text-sm font-bold" : "text-[11px]", !unlimited && percent >= 100 ? "text-destructive" : "text-muted-foreground")}>
          {used}
          {" / "}
          {unlimited ? unlimitedLabel : limit}
        </span>
      </div>
      <div className={cn("mt-1 w-full overflow-hidden rounded-full bg-muted", prominent ? "h-2.5" : "h-1.5")}>
        <div
          className={cn("h-full rounded-full transition-[width] duration-150", tone)}
          style={{ width: `${unlimited ? Math.min(12, Math.max(4, used / 4)) : percent}%` }}
        />
      </div>
      {hint ? <p className={cn("mt-1 leading-relaxed text-muted-foreground", prominent ? "text-xs" : "text-[10.5px]")}>{hint}</p> : null}
    </div>
  );
}