import { cn } from "@/lib/utils";
import LogoImage from "./LogoImage";
import { LOGO_ASSETS } from "./logoAssets";

/**
 * Logo officiel VDCrafts : monogramme V/D sur fond bleu nuit.
 * Le cadre est carré et recadré sur le symbole (voir logoAssets), donc le
 * symbole est centré et les proportions sont conservées.
 */
export function LogoMark({ size = 32, className }) {
  return (
    <LogoImage
      asset={LOGO_ASSETS.vdcraft}
      size={size}
      className={cn("rounded-[22%] shadow-sm ring-1 ring-black/5 dark:ring-white/10", className)}
    />
  );
}

export default function Logo({ size = 30, variant = "full", subtitle, className, markClassName }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} className={markClassName} />
      {variant === "full" ? (
        <span className="min-w-0 leading-none">
          <span className="block text-[17px] font-bold tracking-[-0.03em] text-foreground">VDCrafts</span>
          {subtitle ? (
            <span className="mt-1 block text-[10px] font-medium tracking-wide text-muted-foreground">{subtitle}</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}