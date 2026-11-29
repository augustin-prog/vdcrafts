import { cn } from "@/lib/utils";
import { resolveAssistant } from "@/lib/assistant/identities";

/**
 * Logos officiels des deux identités : images carrées 1:1, fond transparent,
 * donc lisibles sur les deux thèmes. Le cadre reste carré et l'image est
 * contenue (object-contain) : aucune déformation quelle que soit la taille.
 */
export default function AssistantLogo({ assistant, size = 32, className }) {
  const current = resolveAssistant(assistant?.id);
  return (
    <img
      src={current.logoSrc}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={cn("shrink-0 select-none object-contain", className)}
    />
  );
}