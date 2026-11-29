import { cn } from "@/lib/utils";
import { resolveAssistant } from "@/lib/assistant/identities";
import LogoImage from "@/components/brand/LogoImage";
import { LOGO_ASSETS } from "@/components/brand/logoAssets";

/**
 * Logos officiels des deux identités, cadrés sur leur symbole (voir logoAssets) :
 * le symbole est centré dans un carré, sans déformation, sur les deux thèmes.
 */
export default function AssistantLogo({ assistant, size = 32, className }) {
  const current = resolveAssistant(assistant?.id);
  const asset = LOGO_ASSETS[current.id];
  if (!asset) return null;
  return <LogoImage asset={asset} size={size} className={cn("shrink-0 select-none", className)} />;
}