import { cn } from "@/lib/utils";

/** Consommation et limite : le texte explique toujours la limite affichée. */
export default function UsageMeter({ label, used = 0, limit = 0, hint, unlimitedLabel = "sans quota" }) {
  const unlimited = limit < 0;
  const percent = unlimited ? 0 : limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  const tone = percent >= 100 ? "bg-destructive" : percent >= 80 ? "bg-brand-orange" : "bg-brand-cyan";

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11.5px] font-semibold text-foreground">{label}</span>
        <span className="shrink-0 text-[11px] text-muted-foreground">
          {used}
          {" / "}
          {unlimited ? unlimitedLabel : limit}
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-[width] duration-150", tone)}
          style={{ width: `${unlimited ? Math.min(12, Math.max(4, used / 4)) : percent}%` }}
        />
      </div>
      {hint ? <p className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}