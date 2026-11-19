import { cn } from "@/lib/utils";

/**
 * Symbole EduCroquis : un pli cartographique stylisé, tracé d'un seul geste,
 * avec un nœud interactif. Lisible à 16 px comme à 96 px.
 */
export function LogoMark({ size = 32, className, tone = "auto" }) {
  const toneClass =
    tone === "mono"
      ? "bg-current text-background"
      : "bg-brand text-brand-foreground";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[0.5rem] shadow-sm ring-1 ring-black/5 dark:ring-white/10",
        toneClass,
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" width={size * 0.72} height={size * 0.72} fill="none">
        <path
          d="M7.6 21.9V12.2l5.7-2.9 5 2.6 5.1-2.5v9.7l-5.1 2.5-5-2.6-5.7 2.9Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path d="M13.3 9.3v10.2M18.3 11.9v10.2" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.1" />
        <circle cx="23.4" cy="11.9" r="2.35" className="fill-teal" />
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
          <span className="block text-[15px] font-extrabold tracking-[-0.02em] text-foreground">
            Edu<span className="text-brand dark:text-brand">Croquis</span>
          </span>
          {subtitle ? (
            <span className="mt-1 block text-[10px] font-medium tracking-wide text-muted-foreground">{subtitle}</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}