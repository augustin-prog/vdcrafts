import { useRef, useState } from "react";
import {
  MousePointer2,
  Hand,
  Type,
  Pencil,
  Highlighter,
  Eraser,
  Minus,
  ArrowRight,
  Spline,
  Hexagon,
  Square,
  Circle,
  Triangle,
  Star,
  Map as MapIcon,
  Image as ImageIcon,
  Upload,
  ChartColumn,
  ChartPie,
  Table,
  Timer,
  ListOrdered,
  MousePointerClick,
  Shapes,
  FileJson,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { MAPS, POINT_FIGURES, LINE_FIGURES, SURFACE_FIGURES, ICON_SHAPES, SHAPE_TOOLS } from "@/lib/editor/constants";
import { createElement } from "@/lib/editor/model";
import { parseCSV, readFileAsDataUrl, readFileAsText } from "@/lib/editor/exporters";
import { Segmented } from "./controls";
import { cn } from "@/lib/utils";

const TOOLS = [
  { tool: "select", label: "Sélection", icon: MousePointer2, hint: "Sélectionner et déplacer (V)" },
  { tool: "pan", label: "Vue", icon: Hand, hint: "Déplacer la vue (barre espace)" },
  { tool: "text", label: "Texte", icon: Type, hint: "Ajouter une zone de texte (T)" },
  { tool: "draw", label: "Crayon", icon: Pencil, hint: "Dessin libre" },
  { tool: "highlight", label: "Surligneur", icon: Highlighter, hint: "Surligner" },
  { tool: "eraser", label: "Gomme", icon: Eraser, hint: "Cliquer pour supprimer un élément" },
  { tool: "line", label: "Ligne", icon: Minus, hint: "Tracer une ligne" },
  { tool: "arrow", label: "Flèche", icon: ArrowRight, hint: "Tracer une flèche" },
  { tool: "curve", label: "Flèche courbe", icon: Spline, hint: "Tracer une flèche courbe" },
  { tool: "polygon", label: "Zone libre", icon: Hexagon, hint: "Cliquer plusieurs points, Entrée pour terminer" },
  ...SHAPE_TOOLS.map((s) => ({
    tool: s.tool,
    label: s.label,
    icon: s.tool === "rect" ? Square : s.tool === "ellipse" ? Circle : s.tool === "star" ? Star : Triangle,
    hint: `Tracer un ${s.label.toLowerCase()}`,
  })),
];

export default function LeftPanel({ editor, onImportProject }) {
  const [tab, setTab] = useState("tools");
  const { page, doc, tool, setTool, addElement } = editor;
  const fileRef = useRef(null);
  const [importKind, setImportKind] = useState("image");

  const layerId = page.layers[page.layers.length - 1]?.id;
  const center = (w, h) => ({
    x: Math.round(doc.settings.width / 2 - w / 2),
    y: Math.round(doc.settings.height / 2 - h / 2),
  });

  const addPoint = (figure) => {
    const size = 64;
    const pos = center(size, size);
    addElement(
      createElement("shape", {
        layerId,
        shape: figure.kind,
        name: figure.label,
        x: pos.x,
        y: pos.y,
        w: size,
        h: size,
        style: { fill: "#1d4ed8", stroke: "#0b1b33", strokeWidth: 1.5 },
      }),
    );
  };

  const addLine = (figure) => {
    const pos = center(260, 10);
    addElement(
      createElement("line", {
        layerId,
        name: figure.label,
        x: pos.x,
        y: pos.y,
        w: 260,
        h: 1,
        points: [
          { x: 0, y: 0 },
          { x: 260, y: 0 },
        ],
        arrowStart: figure.props.arrowStart,
        arrowEnd: figure.props.arrowEnd,
        dash: figure.props.dash,
        curve: figure.props.curve,
        zigzag: figure.props.zigzag,
        style: {
          stroke: "#1d4ed8",
          strokeWidth: figure.props.strokeWidth || 2.5,
          fill: "none",
        },
      }),
    );
  };

  const addSurface = (figure) => {
    const pos = center(300, 180);
    addElement(
      createElement("shape", {
        layerId,
        name: figure.label,
        shape: "rect",
        x: pos.x,
        y: pos.y,
        w: 300,
        h: 180,
        style: {
          fill: "#1d4ed8",
          fillOpacity: figure.fillOpacity ?? 0.5,
          stroke: "#1d4ed8",
          strokeWidth: 1.5,
          pattern: figure.pattern,
        },
      }),
    );
  };

  const addMap = (map, overrides) => {
    const w = 640;
    const h = 400;
    const pos = center(w, h);
    addElement(
      createElement("map", {
        layerId,
        name: `Carte — ${map.label}`,
        mapId: map.id,
        x: pos.x,
        y: pos.y,
        w,
        h,
        map: overrides,
      }),
    );
  };

  const addBlock = (type, props = {}) => {
    const size = type === "legend" ? { w: 280, h: 230 } : type === "timeline" ? { w: 700, h: 220 } : { w: 460, h: 320 };
    const pos = center(size.w, size.h);
    addElement(createElement(type, { layerId, x: pos.x, y: pos.y, w: size.w, h: size.h, ...props }));
  };

  const handleFile = async (file) => {
    if (!file) return;
    try {
      if (importKind === "image") {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        const size = { w: 360, h: 260 };
        const pos = center(size.w, size.h);
        addElement(createElement("image", { layerId, fileUri: file_uri, x: pos.x, y: pos.y, w: size.w, h: size.h }));
        toast.success("Image importée (stockée privément)");
      } else if (importKind === "svg") {
        const text = await readFileAsText(file);
        const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
        const size = { w: 400, h: 400 };
        const pos = center(size.w, size.h);
        addElement(createElement("image", { layerId, src: dataUrl, x: pos.x, y: pos.y, w: size.w, h: size.h, fit: "contain" }));
        toast.success("SVG importé");
      } else if (importKind === "geojson") {
        const text = await readFileAsText(file);
        const geojson = JSON.parse(text);
        if (!geojson.features) throw new Error("GeoJSON invalide");
        const size = { w: 640, h: 400 };
        const pos = center(size.w, size.h);
        const el = createElement("map", { layerId, mapId: "custom", x: pos.x, y: pos.y, w: size.w, h: size.h });
        el.customGeo = geojson;
        el.name = `Carte — ${file.name.replace(/\.geojson|\.json/i, "")}`;
        addElement(el);
        toast.success("Fond de carte GeoJSON importé");
      } else if (importKind === "csv") {
        const text = await readFileAsText(file);
        const data = parseCSV(text);
        if (!data.length) throw new Error("Aucune donnée détectée");
        const size = { w: 520, h: 360 };
        const pos = center(size.w, size.h);
        const el = createElement("chart", { layerId, x: pos.x, y: pos.y, w: size.w, h: size.h });
        el.chart = { ...el.chart, data, title: file.name.replace(/\.csv/i, "") };
        addElement(el);
        toast.success(`${data.length} valeurs importées`);
      } else if (importKind === "project") {
        const text = await readFileAsText(file);
        const parsed = JSON.parse(text);
        const content = parsed.content || parsed;
        if (!content.pages) throw new Error("Fichier projet invalide");
        onImportProject(content, parsed.title);
        toast.success("Projet importé");
      }
    } catch (error) {
      toast.error(error.message || "Import impossible");
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-border p-2">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "tools", label: "Outils" },
            { value: "library", label: "Éléments" },
            { value: "maps", label: "Cartes" },
          ]}
        />
      </div>

      <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
        {tab === "tools" ? (
          <div className="p-2">
            <p className="px-1 pb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Outils de création
            </p>
            <div className="grid grid-cols-3 gap-1">
              {TOOLS.map((t) => (
                <button
                  key={t.tool}
                  type="button"
                  onClick={() => setTool(t.tool)}
                  title={t.hint}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[9px] font-semibold transition-colors",
                    tool === t.tool
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground",
                  )}
                >
                  <t.icon className="h-4 w-4" />
                  <span className="text-center leading-tight">{t.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-border bg-muted/40 p-2.5">
              <p className="text-[10px] font-semibold text-foreground">Raccourcis</p>
              <ul className="mt-1 space-y-0.5 text-[10px] text-muted-foreground">
                <li>V — sélection · T — texte</li>
                <li>Ctrl+Z / Ctrl+Y — annuler / rétablir</li>
                <li>Ctrl+C / Ctrl+V — copier / coller</li>
                <li>Suppr — supprimer · Ctrl+D — dupliquer</li>
                <li>Ctrl+molette — zoom · Espace — déplacer</li>
              </ul>
            </div>
          </div>
        ) : null}

        {tab === "library" ? (
          <div className="space-y-3 p-2">
            <section>
              <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Figurés ponctuels
              </p>
              <div className="grid grid-cols-3 gap-1">
                {POINT_FIGURES.map((f) => (
                  <button
                    key={f.kind}
                    type="button"
                    onClick={() => addPoint(f)}
                    className="flex flex-col items-center gap-1 rounded-md border border-border px-1 py-1.5 text-[9px] text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
                  >
                    <span className="text-base leading-none text-primary">
                      {f.kind === "circle" || f.kind === "point" || f.kind === "city" ? "●" : f.kind === "ring" ? "○" : f.kind === "square" || f.kind === "rect" ? "■" : f.kind === "triangle" ? "▲" : f.kind === "diamond" ? "◆" : f.kind === "star" || f.kind === "military" ? "★" : f.kind === "cross" ? "✕" : f.kind === "hexagon" ? "⬢" : f.kind === "ellipse" ? "⬭" : f.kind === "parallelogram" ? "▰" : f.kind === "port" ? "⚓" : f.kind === "airport" ? "✈" : "▣"}
                    </span>
                    <span className="text-center leading-tight">{f.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Figurés linéaires
              </p>
              <div className="space-y-0.5">
                {LINE_FIGURES.map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => addLine(f)}
                    className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[10px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <span className="w-8 shrink-0 border-t-2 border-primary" style={{ borderStyle: f.props.dash === "dot" ? "dotted" : f.props.dash ? "dashed" : "solid" }} />
                    {f.label}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Figurés de surface
              </p>
              <div className="grid grid-cols-2 gap-1">
                {SURFACE_FIGURES.map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => addSurface(f)}
                    className="rounded-md border border-border px-1.5 py-1 text-left text-[9px] leading-tight text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Schémas et blocs
              </p>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { icon: Type, label: "Zone de texte", onClick: () => addBlock("text", { text: "Titre" }) },
                  { icon: MousePointerClick, label: "Bouton", onClick: () => addBlock("button") },
                  { icon: ListOrdered, label: "Légende", onClick: () => addBlock("legend") },
                  { icon: ChartColumn, label: "Graphique", onClick: () => addBlock("chart") },
                  { icon: ChartPie, label: "Secteurs", onClick: () => addBlock("chart", { chart: { ...createElement("chart").chart, kind: "pie" } }) },
                  { icon: Table, label: "Tableau", onClick: () => addBlock("table") },
                  { icon: Timer, label: "Frise", onClick: () => addBlock("timeline") },
                  { icon: Shapes, label: "Forme", onClick: () => addPoint({ kind: "rect", label: "Rectangle" }) },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={b.onClick}
                    className="flex items-center gap-1.5 rounded-md border border-border px-1.5 py-1.5 text-[10px] font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <b.icon className="h-3.5 w-3.5 text-primary" />
                    {b.label}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Icônes
              </p>
              <div className="grid grid-cols-4 gap-1">
                {ICON_SHAPES.map((icon) => (
                  <button
                    key={icon.value}
                    type="button"
                    onClick={() => {
                      const pos = center(88, 88);
                      addElement(createElement("icon", { layerId, icon: icon.value, x: pos.x, y: pos.y, w: 88, h: 88 }));
                    }}
                    className="rounded-md border border-border py-1.5 text-[9px] text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
                  >
                    {icon.label}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Importer
              </p>
              <select
                value={importKind}
                onChange={(e) => setImportKind(e.target.value)}
                className="mb-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-[11px]"
              >
                <option value="image">Image PNG / JPEG</option>
                <option value="svg">Fichier SVG</option>
                <option value="geojson">Fond de carte GeoJSON</option>
                <option value="csv">Données CSV (graphique)</option>
                <option value="project">Projet EduCroquis (.json)</option>
              </select>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border py-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
              >
                <Upload className="h-3.5 w-3.5" />
                Choisir un fichier
              </button>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept={
                  importKind === "image"
                    ? "image/png,image/jpeg,image/webp"
                    : importKind === "svg"
                      ? "image/svg+xml"
                      : importKind === "geojson"
                        ? ".geojson,.json,application/json"
                        : importKind === "csv"
                          ? ".csv,text/csv"
                          : ".json,application/json"
                }
                onChange={(e) => {
                  handleFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </section>
          </div>
        ) : null}

        {tab === "maps" ? (
          <div className="p-2">
            <p className="px-1 pb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Fonds de cartes vectoriels
            </p>
            <div className="space-y-1.5">
              {MAPS.map((map) => (
                <button
                  key={map.id}
                  type="button"
                  onClick={() => addMap(map)}
                  className="flex w-full items-center gap-2.5 rounded-lg border border-border p-2 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <MapIcon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold text-foreground">{map.label}</span>
                    <span className="block text-[10px] text-muted-foreground">{map.detail}</span>
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  addMap(
                    { id: "world", label: "Monde vierge" },
                    { showBorders: false, showNames: false, baseColor: "#f4f7fb" },
                  )
                }
                className="flex w-full items-center gap-2.5 rounded-lg border border-dashed border-border p-2 text-left hover:bg-muted"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <FileJson className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-[11px] font-bold text-foreground">Fond vierge</span>
                  <span className="block text-[10px] text-muted-foreground">Sans frontières ni noms</span>
                </span>
              </button>
            </div>
            <div className="mt-3 rounded-lg border border-border bg-muted/40 p-2.5">
              <p className="text-[10px] font-semibold text-foreground">Données ouvertes</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                Monde : Natural Earth (domaine public). France : fonds régionaux et départementaux IGN
                (licence ouverte). Vous pouvez importer vos propres fichiers GeoJSON.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setImportKind("geojson");
                setTab("library");
              }}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-border py-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
            >
              <FileText className="h-3.5 w-3.5" />
              Importer un GeoJSON
            </button>
          </div>
        ) : null}
      </div>

      <div className="border-t border-border px-2 py-1.5 text-[9px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <ImageIcon className="h-2.5 w-2.5" /> {page.elements.length} éléments · {page.layers.length} calques
        </span>
      </div>
    </div>
  );
}