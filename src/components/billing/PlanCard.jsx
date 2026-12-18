import { Check } from "lucide-react";
import AnimatedPrice from "@/components/ui/AnimatedPrice";
import MagneticButton from "@/components/ui/MagneticButton";
import { cn } from "@/lib/utils";

/** Carte d'offre : prix, points inclus, action. Aucune logique de paiement ici. */
export default function PlanCard({
  name,
  tagline,
  price,
  period,
  priceDetail,
  priceCents,
  approximate = false,
  currency = "EUR",
  lang = "fr",
  points = [],
  note,
  badge,
  cta,
  onChoose,
  highlight = false,
  current = false,
  disabled = false,
  currentLabel = "Offre actuelle",
}) {
  return (
    <article
      className={cn(
        "flex flex-col rounded-xl border bg-card p-4 shadow-card sm:p-5",
        highlight ? "border-primary ring-2 ring-primary/25" : "border-border",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-foreground">{name}</h2>
          {tagline ? <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">{tagline}</p> : null}
        </div>
        {badge ? (
          <span className="shrink-0 rounded-full bg-brand-cyan/12 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-brand-cyan-ink">
            {badge}
          </span>
        ) : null}
      </div>

      <p className="mt-3 flex flex-wrap items-baseline gap-1">
        <span className={cn("inline-block text-[26px] font-extrabold leading-none tracking-[-0.03em] text-foreground",Number.isSafeInteger(priceCents)&&"text-[34px] text-primary")}>{Number.isSafeInteger(priceCents)?<>{approximate&&<span aria-label={lang==="en"?"approximately":"environ"}>≈ </span>}<AnimatedPrice cents={priceCents} currency={currency} lang={lang}/></>:price}</span>
        {period ? <span className="text-[11.5px] text-muted-foreground">{period}</span> : null}
      </p>
      {priceDetail?<p aria-live="polite" className="mt-2 text-xs font-semibold text-muted-foreground">{priceDetail}</p>:null}

      <ul className="mt-4 flex-1 space-y-1.5">
        {points.map((point) => (
          <li key={point} className="flex gap-1.5 text-[11.5px] leading-relaxed text-foreground/85">
            <Check className="mt-0.5 h-3 w-3 shrink-0 text-brand-green-ink" strokeWidth={3} />
            <span className="min-w-0">{point}</span>
          </li>
        ))}
      </ul>

      {note ? (
        <p className="mt-3 rounded-md bg-muted/60 p-2 text-[10.5px] leading-relaxed text-muted-foreground">{note}</p>
      ) : null}

      <MagneticButton
        type="button"
        onClick={onChoose}
        disabled={disabled || current}
        className="mt-4 w-full"
        visualClassName={cn(
          "min-h-10 rounded-lg px-3 text-[12px] font-semibold",
          current
            ? "border border-border text-muted-foreground"
            : highlight
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "border border-border text-foreground hover:bg-accent",
        )}
      >
        {current ? currentLabel : cta}
      </MagneticButton>
    </article>
  );
}