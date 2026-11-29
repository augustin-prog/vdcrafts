import { cn } from "@/lib/utils";

/**
 * Logo officiel VDCraft : l'image fournie (monogramme V/D sur fond bleu nuit).
 * Le cadre est légèrement arrondi et l'image conserve ses proportions
 * (443 × 454) : la hauteur est fixée, la largeur suit, donc aucune déformation.
 */
export function LogoMark({ size = 32, className }) {
  return (
    <img
      src="/logos/vdcraft.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{ height: size, width: "auto" }}
      className={cn(
        "shrink-0 select-none rounded-[22%] object-contain shadow-sm ring-1 ring-black/5 dark:ring-white/10",
        className,
      )}
    />
  );
}

export default function Logo({ size = 30, variant = "full", subtitle, className, markClassName }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} className={markClassName} />
      {variant === "full" ? (
        <span className="min-w-0 leading-none">
          <span className="block text-[17px] font-bold tracking-[-0.03em] text-foreground">VDCraft</span>
          {subtitle ? (
            <span className="mt-1 block text-[10px] font-medium tracking-wide text-muted-foreground">{subtitle}</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}