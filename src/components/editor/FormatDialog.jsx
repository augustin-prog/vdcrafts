import { useMemo, useState } from "react";
import { ArrowLeftRight, X } from "lucide-react";
import PageSvg from "./PageSvg";
import { PAGE_PRESETS, presetForSize } from "@/lib/editor/constants";
import { FORMAT_MODES, clampSide, computeFormatChange } from "@/lib/editor/formatChange";

/**
 * Changement de format d'un support existant.
 * Aperçu réel avant validation, aucun objet supprimé, action annulable (Ctrl+Z).
 */
export default function FormatDialog({ doc, pageIndex = 0, onApply, onClose }) {
  const current = presetForSize(doc.settings.width, doc.settings.height);
  const [preset, setPreset] = useState(current?.id || "custom");
  const [width, setWidth] = useState(String(doc.settings.width));
  const [height, setHeight] = useState(String(doc.settings.height));
  const [mode, setMode] = useState("keep");
  const [cropConfirmed, setCropConfirmed] = useState(false);

  const w = clampSide(width, doc.settings.width);
  const h = clampSide(height, doc.settings.height);
  const changed = w !== doc.settings.width || h !== doc.settings.height;

  const result = useMemo(() => computeFormatChange(doc, { width: w, height: h, mode }), [doc, w, h, mode]);
  const previewPage = result.doc.pages[pageIndex] || result.doc.pages[0];
  const blocked = mode === "crop" && changed && !cropConfirmed;

  const pickPreset = (id) => {
    setPreset(id);
    const found = PAGE_PRESETS.find((item) => item.id === id);
    if (found) {
      setWidth(String(found.width));
      setHeight(String(found.height));
    }
  };

  const swap = () => {
    setPreset("custom");
    setWidth(String(h));
    setHeight(String(w));
  };

  return (
    <div
      className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-ui-pop max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-5 shadow-float"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-bold tracking-tight text-foreground">Format du support</h2>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              Aucun objet n'est supprimé. L'action est annulable avec Ctrl+Z.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-md p-1 text-muted-foreground hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Format
            <select
              value={preset}
              onChange={(event) => pickPreset(event.target.value)}
              className="mt-1 h-8 w-full rounded-md border border-border bg-background px-2 text-[11.5px] font-medium normal-case tracking-normal text-foreground"
            >
              {PAGE_PRESETS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} — {item.width} × {item.height}
                </option>
              ))}
              <option value="custom">Dimensions personnalisées</option>
            </select>
          </label>
          <button
            type="button"
            onClick={swap}
            title="Inverser portrait et paysage"
            className="flex h-8 items-center gap-1.5 rounded-md border border-border px-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Portrait / Paysage
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Largeur
            <input
              type="number"
              min="200"
              max="5000"
              value={width}
              onChange={(event) => {
                setPreset("custom");
                setWidth(event.target.value);
              }}
              className="mt-1 h-8 w-full rounded-md border border-border bg-background px-2 text-[11.5px] normal-case tracking-normal text-foreground"
            />
          </label>
          <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Hauteur
            <input
              type="number"
              min="200"
              max="5000"
              value={height}
              onChange={(event) => {
                setPreset("custom");
                setHeight(event.target.value);
              }}
              className="mt-1 h-8 w-full rounded-md border border-border bg-background px-2 text-[11.5px] normal-case tracking-normal text-foreground"
            />
          </label>
        </div>

        <p className="mt-2 text-[11px] text-muted-foreground">
          Nouveau cadre : <span className="font-semibold text-foreground">{w} × {h} px</span> ·{" "}
          {w >= h ? "paysage" : "portrait"}
        </p>

        <div className="mt-3 space-y-1.5">
          {FORMAT_MODES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setMode(item.value)}
              className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                mode === item.value ? "border-primary bg-accent" : "border-border hover:bg-muted/60"
              }`}
            >
              <span className="block text-[12px] font-semibold text-foreground">{item.label}</span>
              <span className="block text-[10.5px] leading-relaxed text-muted-foreground">{item.hint}</span>
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-lg border border-border bg-workspace p-2">
          <div className="flex h-[210px] items-center justify-center overflow-hidden">
            <PageSvg
              doc={result.doc}
              page={previewPage}
              className="h-auto w-auto max-h-[210px] max-w-full rounded shadow-card"
            />
          </div>
          <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
            Aperçu de la page {pageIndex + 1} · cadre {w} × {h}
          </p>
        </div>

        {mode === "crop" && changed ? (
          <label className="mt-3 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-[11px] text-foreground">
            <input
              type="checkbox"
              checked={cropConfirmed}
              onChange={(event) => setCropConfirmed(event.target.checked)}
              className="mt-0.5 accent-[hsl(var(--primary))]"
            />
            Je comprends que les objets hors cadre seront coupés à l'export et en présentation, tout en restant
            conservés dans le projet.
          </label>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={!changed || blocked}
            onClick={() => onApply(result.doc, mode)}
            className="rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground disabled:opacity-45"
          >
            {mode === "crop" ? "Confirmer le recadrage" : "Appliquer ce format"}
          </button>
        </div>
      </div>
    </div>
  );
}