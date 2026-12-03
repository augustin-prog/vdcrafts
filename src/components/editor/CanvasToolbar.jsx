import { Maximize2, Minimize2, Scan, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";

function ToolButton({ icon: Icon, label, onClick, active }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full text-foreground/80 transition-colors duration-150 hover:bg-muted hover:text-foreground active:bg-muted",
        active && "bg-primary/10 text-primary",
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={1.9} />
    </button>
  );
}

/**
 * Commandes de zoom flottantes du plan de travail.
 * Elles restent visibles sur téléphone et tablette, en portrait comme en paysage,
 * et permettent aussi de masquer les panneaux (mode plein écran).
 */
export default function CanvasToolbar({
  zoom,
  onZoomIn,
  onZoomOut,
  onFit,
  onZoomTo,
  focusMode,
  onToggleFocus,
}) {
  const percent = Math.round(Number.isFinite(zoom) ? zoom : 100);

  return (
    <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-border bg-card/95 p-1 shadow-pop backdrop-blur">
      <ToolButton icon={ZoomOut} label="Dézoomer" onClick={onZoomOut} />
      <button
        type="button"
        onClick={() => onZoomTo(100)}
        title="Revenir à 100 %"
        aria-label={`Zoom ${percent} %, revenir à 100 %`}
        className="h-9 min-w-[48px] rounded-full px-1 text-[11px] font-bold tabular-nums text-foreground transition-colors duration-150 hover:bg-muted"
      >
        {percent}%
      </button>
      <ToolButton icon={ZoomIn} label="Zoomer" onClick={onZoomIn} />
      <span className="mx-0.5 h-5 w-px bg-border" />
      <ToolButton icon={Scan} label="Ajuster à l'écran" onClick={onFit} />
      <ToolButton
        icon={focusMode ? Minimize2 : Maximize2}
        label={focusMode ? "Quitter le mode plein écran" : "Mode plein écran : masquer les panneaux"}
        onClick={onToggleFocus}
        active={focusMode}
      />
    </div>
  );
}