import { useEffect, useState } from "react";
import { ChevronDown, Crosshair, Maximize2, Scan, ZoomIn, ZoomOut } from "lucide-react";

function Btn({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <Icon className="h-4 w-4" strokeWidth={1.9} />
    </button>
  );
}

export default function ZoomControl({
  zoom,
  hasSelection,
  onZoomIn,
  onZoomOut,
  onFit,
  onZoomTo,
  onZoomToSelection,
  onRecenter,
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(String(Math.round(zoom)));

  useEffect(() => {
    setText(String(Math.round(zoom)));
  }, [zoom]);

  const commit = () => {
    const value = Number.parseFloat(text.replace(",", "."));
    if (Number.isFinite(value) && value > 0) onZoomTo(Math.min(Math.max(value, 5), 2000));
    else setText(String(Math.round(zoom)));
  };

  const run = (action) => () => {
    action();
    setOpen(false);
  };

  return (
    <div className="flex items-center gap-0.5">
      <Btn icon={ZoomOut} label="Dézoomer" onClick={onZoomOut} />

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          title="Niveau de zoom et options"
          className="flex h-8 items-center gap-0.5 rounded-md px-1.5 text-[10.5px] font-semibold tabular-nums text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {Math.round(zoom)}%
          <ChevronDown className="h-3 w-3 opacity-60" />
        </button>

        {open ? (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <div className="animate-ui-pop absolute left-1/2 top-full z-20 mt-1 w-60 -translate-x-1/2 rounded-lg border border-border bg-popover p-2.5 shadow-pop">
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-medium text-muted-foreground">Niveau</span>
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onBlur={commit}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commit();
                    }
                  }}
                  inputMode="decimal"
                  aria-label="Niveau de zoom en pourcentage"
                  className="h-7 w-16 rounded border border-border bg-background px-1.5 text-right text-[11px] tabular-nums text-foreground outline-none focus:border-primary"
                />
                <span className="text-[10.5px] text-muted-foreground">%</span>
              </div>

              <input
                type="range"
                min={5}
                max={400}
                step={1}
                value={Math.min(Math.max(Math.round(zoom), 5), 400)}
                onChange={(e) => onZoomTo(Number(e.target.value))}
                aria-label="Curseur de zoom"
                className="mt-2.5 w-full"
              />
              <div className="flex justify-between text-[9px] text-muted-foreground">
                <span>5 %</span>
                <span>400 %</span>
              </div>

              <div className="mt-2 space-y-0.5 border-t border-border pt-1.5">
                {[
                  [Scan, "100 %", () => onZoomTo(100), false],
                  [Maximize2, "Ajuster à l'écran", onFit, false],
                  [Crosshair, "Recentrer le support", onRecenter, false],
                  [ZoomIn, "Zoomer sur la sélection", onZoomToSelection, !hasSelection],
                ].map(([Icon, label, action, disabled]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={run(action)}
                    disabled={disabled}
                    className="flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left text-[11px] font-medium text-foreground/85 transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                  >
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" /> {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : null}
      </div>

      <Btn icon={ZoomIn} label="Zoomer" onClick={onZoomIn} />
      <Btn icon={Maximize2} label="Ajuster à l'écran" onClick={onFit} />
    </div>
  );
}