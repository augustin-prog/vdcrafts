import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Download, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import PageSvg from "./PageSvg";
import { downloadBlob, exportSizeCheck, rasterizeSvg, serializeSvg, slugify } from "@/lib/editor/exporters";

const SCALES = [
  { value: "1", label: "Originale", hint: "1x" },
  { value: "2", label: "Haute", hint: "2x" },
  { value: "4", label: "Très haute", hint: "4x" },
  { value: "custom", label: "Personnalisée", hint: "largeur en px" },
];

/**
 * Export image paramétrable : résolution, fond, pages.
 * Chaque page est rendue hors écran par PageSvg, donc sans panneaux, sans
 * sélection et sans guides, puis rasterisée localement (aucun appel réseau).
 */
export default function ExportDialog({ doc, pageIndex = 0, title = "", format = "png", onClose }) {
  const [scaleMode, setScaleMode] = useState("2");
  const [customWidth, setCustomWidth] = useState(String(Math.round((doc.settings.width || 1080) * 2)));
  const [bg, setBg] = useState("project");
  const [scope, setScope] = useState("current");
  const [selected, setSelected] = useState(() => [pageIndex]);
  const [busy, setBusy] = useState(false);
  const [stageIndex, setStageIndex] = useState(null);
  const hiddenRef = useRef(null);
  const stageResolve = useRef(null);

  const pageW = doc.settings.width || 1080;
  const pageH = doc.settings.height || 1080;
  const customScale = (Number(String(customWidth).replace(",", ".")) || 0) / pageW;
  const scale = scaleMode === "custom" ? Math.max(0.1, customScale || 1) : Number(scaleMode);
  const size = exportSizeCheck(pageW, pageH, scale);

  const targets = useMemo(() => {
    if (scope === "all") return doc.pages.map((_, index) => index);
    if (scope === "select") return [...selected].sort((a, b) => a - b);
    return [pageIndex];
  }, [scope, selected, doc.pages, pageIndex]);

  // Rendu hors écran de la page demandée, puis sérialisation à la taille finale.
  useEffect(() => {
    if (stageIndex === null) return undefined;
    let alive = true;
    const finish = async () => {
      try {
        await (document.fonts?.ready || Promise.resolve());
      } catch {
        /* polices indisponibles : le rendu continue */
      }
      // Let the page mount; the serializer waits for image readiness.
      if (!alive) return;
      const node = hiddenRef.current;
      try {
        const string = node
          ? await serializeSvg(node, { viewWidth: pageW, viewHeight: pageH, width: size.width, height: size.height })
          : "";
        if (alive) stageResolve.current?.resolve(string);
      } catch (error) {
        if (alive) stageResolve.current?.reject(error);
      } finally {
        if (alive) {
          stageResolve.current = null;
          setStageIndex(null);
        }
      }
    };
    finish();
    return () => {
      alive = false;
    };
  }, [stageIndex, pageW, pageH, size.width, size.height]);

  const capture = (index) =>
    new Promise((resolve, reject) => {
      stageResolve.current = { resolve, reject };
      setStageIndex(index);
    });

  const togglePage = (index) =>
    setSelected((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]));

  const transparentAllowed = format !== "jpeg";
  const effectiveBg = transparentAllowed ? bg : "project";

  const run = async () => {
    if (!size.ok || !targets.length) return;
    setBusy(true);
    const name = slugify(title);
    const ext = format === "jpeg" ? "jpg" : "png";
    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    try {
      for (let i = 0; i < targets.length; i += 1) {
        const index = targets[i];
        const page = doc.pages[index];
        const svgString = await capture(index);
        if (!svgString) throw new Error("Cette page n'a pas pu être rendue");
        const background =
          effectiveBg === "transparent" ? null : page?.background || doc.settings.background || "#ffffff";
        const canvas = await rasterizeSvg(svgString, size.width, size.height, { background });
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.94));
        if (!blob) throw new Error("Le navigateur n'a pas pu générer l'image");
        downloadBlob(blob, `${name}${doc.pages.length > 1 ? `-${index + 1}` : ""}.${ext}`);
        if (i < targets.length - 1) await new Promise((resolve) => setTimeout(resolve, 350));
      }
      toast.success(targets.length > 1 ? `${targets.length} pages exportées` : "Image exportée");
      onClose();
    } catch (error) {
      toast.error(error?.message || "Export impossible");
    } finally {
      setBusy(false);
      setStageIndex(null);
      stageResolve.current = null;
    }
  };

  return (
    <div
      className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-sm"
      onClick={busy ? undefined : onClose}
    >
      <div
        className="animate-ui-pop max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-5 shadow-float"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-bold tracking-tight text-foreground">
              Exporter en {format === "jpeg" ? "JPEG" : "PNG"}
            </h2>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              Le rendu est local ; les images privées sont récupérées pour être intégrées au fichier.
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Fermer" className="rounded-md p-1 text-muted-foreground hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        <section className="mt-4">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Résolution</p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {SCALES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setScaleMode(item.value)}
                className={`rounded-md border px-2 py-1.5 text-left transition-colors ${
                  scaleMode === item.value ? "border-primary bg-accent" : "border-border hover:bg-muted/60"
                }`}
              >
                <span className="block text-[11.5px] font-semibold text-foreground">{item.label}</span>
                <span className="block text-[10px] text-muted-foreground">{item.hint}</span>
              </button>
            ))}
          </div>
          {scaleMode === "custom" ? (
            <label className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
              Largeur finale
              <input
                type="number"
                min="200"
                value={customWidth}
                onChange={(event) => setCustomWidth(event.target.value)}
                className="h-8 w-24 rounded-md border border-border bg-background px-2 text-[11.5px] text-foreground"
              />
              px
            </label>
          ) : null}
        </section>

        <section className="mt-4">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Fond</p>
          <div className="flex flex-wrap gap-1.5">
            {[
              ["project", "Fond du projet"],
              ["transparent", "Transparent"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                disabled={value === "transparent" && !transparentAllowed}
                onClick={() => setBg(value)}
                className={`rounded-md border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors disabled:opacity-40 ${
                  effectiveBg === value ? "border-primary bg-accent text-foreground" : "border-border text-muted-foreground hover:bg-muted/60"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {!transparentAllowed ? (
            <p className="mt-1 text-[10px] text-muted-foreground">Le JPEG ne gère pas la transparence.</p>
          ) : null}
        </section>

        <section className="mt-4">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Pages</p>
          <div className="flex flex-wrap gap-1.5">
            {[
              ["current", "Page actuelle"],
              ["all", `Toutes (${doc.pages.length})`],
              ["select", "Sélection"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setScope(value)}
                className={`rounded-md border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  scope === value ? "border-primary bg-accent text-foreground" : "border-border text-muted-foreground hover:bg-muted/60"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {scope === "select" ? (
            <div className="mt-2 grid max-h-32 grid-cols-2 gap-1 overflow-y-auto rounded-md border border-border p-2">
              {doc.pages.map((page, index) => (
                <label key={page.id || index} className="flex items-center gap-1.5 text-[11px] text-foreground">
                  <input
                    type="checkbox"
                    checked={selected.includes(index)}
                    onChange={() => togglePage(index)}
                    className="accent-[hsl(var(--primary))]"
                  />
                  {page.name || `Page ${index + 1}`}
                </label>
              ))}
            </div>
          ) : null}
        </section>

        <div className="mt-4 rounded-lg border border-border bg-muted/40 px-3 py-2">
          <p className="text-[11.5px] font-semibold text-foreground">
            {size.width} × {size.height} px
            {size.ok ? ` · ${size.megapixels.toFixed(1)} Mpx` : ""}
          </p>
          <p className="text-[10.5px] text-muted-foreground">
            {targets.length} page{targets.length > 1 ? "s" : ""} · sans panneaux, sélection ni guides
            {targets.length > 1 ? " · le navigateur peut demander l'autorisation de télécharger plusieurs fichiers" : ""}
          </p>
        </div>

        {!size.ok ? (
          <p className="mt-2 flex items-start gap-1.5 rounded-md border border-destructive/35 bg-destructive/10 px-2.5 py-2 text-[11px] text-destructive">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {size.message}
          </p>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={run}
            disabled={busy || !size.ok || !targets.length}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            {busy ? "Export en cours…" : "Exporter"}
          </button>
        </div>
      </div>

      {stageIndex !== null ? (
        <div
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 h-px w-px overflow-hidden opacity-0"
        >
          <PageSvg doc={doc} page={doc.pages[stageIndex]} svgRef={hiddenRef} background={false} />
        </div>
      ) : null}
    </div>
  );
}