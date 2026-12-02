import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Poignée de redimensionnement d'un panneau.
 * Elle ne modifie que la largeur/hauteur du panneau : le canevas récupère
 * l'espace libéré, sans toucher au contenu du support.
 */
export default function ResizeHandle({ orientation = "vertical", onResize, label, className }) {
  const start = useRef(null);
  const vertical = orientation === "vertical";

  return (
    <div
      role="separator"
      aria-orientation={orientation}
      aria-label={label}
      title={label}
      onPointerDown={(event) => {
        event.preventDefault();
        start.current = vertical ? event.clientX : event.clientY;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (start.current === null) return;
        const position = vertical ? event.clientX : event.clientY;
        const delta = position - start.current;
        if (!delta) return;
        start.current = position;
        onResize(delta);
      }}
      onPointerUp={() => {
        start.current = null;
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
      className={cn(
        "group relative z-10 flex shrink-0 touch-none items-center justify-center bg-border/60 transition-colors hover:bg-brand-cyan/60",
        vertical ? "w-1 cursor-col-resize" : "h-1 cursor-row-resize",
        className,
      )}
    >
      <span
        className={cn(
          "rounded-full bg-muted-foreground/40 transition-colors group-hover:bg-brand-cyan-ink",
          vertical ? "h-6 w-0.5" : "h-0.5 w-6",
        )}
      />
    </div>
  );
}