import { cn } from "@/lib/utils";

/**
 * Symbole Velysim : un V géométrique dont les deux branches colorées se
 * rejoignent en un sommet, entouré de petits points évoquant les poignées
 * d'un logiciel vectoriel. Lisible à 16 px comme à 96 px.
 */
export function LogoMark({ size = 32, className, tone = "auto" }) {
  const mono = tone === "mono";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[24%] shadow-sm ring-1 ring-black/5 dark:ring-white/10",
        mono && "text-foreground",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 80" width={size} height={size} fill="none">
        <rect width="80" height="80" rx="19" fill={mono ? "currentColor" : "#121C36"} />
        <path d="M18 23 39 60" stroke={mono ? "#FFFFFF" : "#818CF8"} strokeWidth="9" strokeLinecap="round" />
        <path d="M39 60 62 21" stroke={mono ? "#FFFFFF" : "#14B8A6"} strokeWidth="9" strokeLinecap="round" opacity={mono ? 0.7 : 1} />
        <circle cx="18" cy="23" r="2.4" fill="#F7F8FC" opacity="0.85" />
        <circle cx="39" cy="60" r="2.4" fill="#F7F8FC" opacity="0.85" />
        <circle cx="62" cy="21" r="2.4" fill="#F7F8FC" opacity="0.85" />
      </svg>
    </span>
  );
}

export default function Logo({ size = 30, variant = "full", subtitle, className, markClassName }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} className={markClassName} />
      {variant === "full" ? (
        <span className="min-w-0 leading-none">
          <span className="block text-[17px] font-bold lowercase tracking-[-0.03em] text-foreground">velysim</span>
          {subtitle ? (
            <span className="mt-1 block text-[10px] font-medium tracking-wide text-muted-foreground">{subtitle}</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}