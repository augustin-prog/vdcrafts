import { cn } from "@/lib/utils";

/**
 * Logos des deux identités de l'assistant : même cadre, même épaisseur de trait,
 * deux marques distinctes mais cohérentes avec l'identité VDCraft.
 * Le dessin reste carré (viewBox 40 × 40) : aucune déformation à l'agrandissement.
 */
function VizioMark({ size, className }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id="vizio-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#2475ED" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#vizio-mark)" />
      <path
        d="M11.5 12.5 20 28 28.5 12.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="11.5" cy="12.5" r="1.5" fill="#FFFFFF" opacity="0.85" />
      <circle cx="28.5" cy="12.5" r="1.5" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

function CraftaMark({ size, className }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id="crafta-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EC65B4" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#crafta-mark)" />
      <path
        d="M26.4 12.8a9.6 9.6 0 1 0 0 14.4"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M20 15.6l1.15 2.6 2.6 1.15-2.6 1.15L20 23.1l-1.15-2.6-2.6-1.15 2.6-1.15z"
        fill="#FFFFFF"
        opacity="0.95"
      />
    </svg>
  );
}

export default function AssistantLogo({ assistant, size = 32, className }) {
  const Mark = assistant?.id === "crafta" ? CraftaMark : VizioMark;
  return <Mark size={size} className={className} />;
}