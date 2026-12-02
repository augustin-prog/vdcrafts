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
  Diamond,
  X,
  Anchor,
  Plane,
  CircleDashed,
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
  Zap,
  Sparkles,
  Layers,
  ChevronRight,
  ChevronLeft,
  Search,
  Network,
  Brain,
  ListChecks,
  FlaskConical,
  Atom,
  Ruler,
  Sigma,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { MAPS, POINT_FIGURES, LINE_FIGURES, SURFACE_FIGURES, ICON_SHAPES, SHAPE_TOOLS } from "@/lib/editor/constants";
import { createElement } from "@/lib/editor/model";
import { chartFromMatrix, parseMatrix } from "@/lib/editor/dataModel";
import { SCIENCE_CATEGORIES, searchScienceSymbols } from "@/lib/editor/scienceSymbols";
import { readFileAsDataUrl, readFileAsText } from "@/lib/editor/exporters";
import { cn } from "@/lib/utils";

const TOOLS = [
  { tool: "select", label: "Sélection", icon: MousePointer2, hint: "Sélectionner et déplacer (V)", group: "selection" },
  { tool: "pan", label: "Vue", icon: Hand, hint: "Déplacer la vue (barre espace)", group: "selection" },
  { tool: "pencil", label: "Crayon", icon: Pencil, hint: "Dessin libre", group: "draw", toolValue: "draw" },
  { tool: "highlight", label: "Surligneur", icon: Highlighter, hint: "Surligner", group: "draw" },
  { tool: "eraser", label: "Gomme", icon: Eraser, hint: "Cliquer pour supprimer un élément", group: "draw" },
  { tool: "line", label: "Ligne", icon: Minus, hint: "Tracer une ligne", group: "draw" },
  { tool: "arrow", label: "Flèche", icon: ArrowRight, hint: "Tracer une flèche", group: "draw" },
  { tool: "curve", label: "Flèche courbe", icon: Spline, hint: "Tracer une flèche courbe", group: "draw", advanced: true },
  { tool: "polygon", label: "Zone libre", icon: Hexagon, hint: "Cliquer plusieurs points, Entrée pour terminer", group: "draw", advanced: true },
  { tool: "text", label: "Texte", icon: Type, hint: "Ajouter une zone de texte (T)", group: "text" },
  ...SHAPE_TOOLS.map((s) => ({
    tool: s.tool,
    label: s.label,
    icon: s.tool === "rect" ? Square : s.tool === "ellipse" ? Circle : s.tool === "star" ? Star : Triangle,
    hint: `Tracer un ${s.label.toLowerCase()}`,
    group: "shapes",
  })),
];

const TOOL_GROUPS = [
  { id: "selection", label: "Sélection et vue" },
  { id: "draw", label: "Dessin" },
  { id: "shapes", label: "Formes" },
  { id: "text", label: "Texte" },
];

const RAIL = [
  { id: "tools", label: "Outils", icon: MousePointer2 },
  { id: "library", label: "Éléments", icon: Shapes },
  { id: "maps", label: "Cartes", icon: MapIcon },
  { id: "science", label: "Sciences", icon: FlaskConical },
];

const GLYPHS = {
  circle: Circle,
  point: Circle,
  city: Circle,
  ring: CircleDashed,
  square: Square,
  rect: Square,
  triangle: Triangle,
  diamond: Diamond,
  star: Star,
  military: Star,
  cross: X,
  hexagon: Hexagon,
  ellipse: Circle,
  parallelogram: Square,
  port: Anchor,
  airport: Plane,
};

function RailButton({ active, icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "group relative flex h-9 w-9 items-center justify-center rounded-md transition-colors",
        active ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
      )}
    >
      {active ? <span className="absolute -left-2 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-r bg-brand-cyan" /> : null}
      <Icon className="h-4 w-4" strokeWidth={1.9} />
      <span className="pointer-events-none absolute left-full z-40 ml-2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[10.5px] font-semibold text-background opacity-0 shadow-pop transition-opacity duration-150 group-hover:opacity-100">
        {label}
      </span>
    </button>
  );
}

function SectionTitle({ children }) {
  return (
    <p className="px-1 pb-1.5 pt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground first:pt-0">
      {children}
    </p>
  );
}

export default function LeftPanel({ editor, onImportProject, onOpenRightTab, onClose, level = "avance" }) {
  const [tab, setTab] = useState("tools");
  const { page, doc, tool, setTool, addElement } = editor;
  const fileRef = useRef(null);
  const [importKind, setImportKind] = useState("image");
  const [query, setQuery] = useState("");
  const [scienceQuery, setScienceQuery] = useState("");
  const [scienceCat, setScienceCat] = useState("all");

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
        style: { fill: "#ffffff", stroke: "#2475ED", strokeWidth: 1.5 },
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
    const size =
      type === "quiz"
        ? { w: 560, h: 380 }
        : type === "legend"
        ? { w: 280, h: 230 }
        : type === "timeline"
          ? { w: 720, h: 260 }
          : type === "graph"
            ? { w: 760, h: 460 }
            : type === "table"
              ? { w: 480, h: 280 }
              : { w: 460, h: 320 };
    const pos = center(size.w, size.h);
    addElement(createElement(type, { layerId, x: pos.x, y: pos.y, w: size.w, h: size.h, ...props }));
  };

  const addScience = (symbol) => {
    const size = 140;
    const pos = center(size, size);
    addElement(
      createElement("science", {
        layerId,
        symbol: symbol.id,
        name: symbol.label,
        x: pos.x,
        y: pos.y,
        w: size,
        h: size,
      }),
    );
  };

  const addSimulation = (kind) => {
    const size = { w: 760, h: 480 };
    const pos = center(size.w, size.h);
    addElement(createElement("sim", { layerId, sim: { kind }, x: pos.x, y: pos.y, w: size.w, h: size.h }));
  };

  const addGeometry = () => {
    const size = { w: 640, h: 440 };
    const pos = center(size.w, size.h);
    addElement(createElement("geometry", { layerId, x: pos.x, y: pos.y, w: size.w, h: size.h }));
  };

  const addFormula = () => {
    const size = { w: 340, h: 96 };
    const pos = center(size.w, size.h);
    addElement(createElement("formula", { layerId, x: pos.x, y: pos.y, w: size.w, h: size.h }));
  };

  const scienceResults = searchScienceSymbols(scienceQuery, scienceCat);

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
        const data = chartFromMatrix(parseMatrix(text));
        if (!data) throw new Error("Aucune donnée détectée");
        const size = { w: 520, h: 360 };
        const pos = center(size.w, size.h);
        const el = createElement("chart", { layerId, x: pos.x, y: pos.y, w: size.w, h: size.h });
        el.chart = {
          ...el.chart,
          categories: data.categories,
          series: data.series,
          title: file.name.replace(/\.csv/i, ""),
        };
        addElement(el);
        toast.success(`${data.categories.length} colonnes importées`);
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

  const searchable = level === "debutant" ? TOOLS.filter((t) => !t.advanced) : TOOLS;
  const needle = query.trim().toLowerCase();
  const visibleTools = needle
    ? searchable.filter((t) => `${t.label} ${t.hint || ""}`.toLowerCase().includes(needle))
    : searchable;

  const renderTool = (t) => {
    const value = t.toolValue || t.tool;
    const active = tool === value;
    return (
      <button
        key={t.tool}
        type="button"
        onClick={() => setTool(value)}
        title={t.hint}
        aria-pressed={active}
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-[11.5px] transition-colors",
          active
            ? "bg-brand-cyan/12 font-semibold text-brand-cyan-ink ring-1 ring-inset ring-brand-cyan/30"
            : "font-medium text-foreground/75 hover:bg-muted hover:text-foreground",
        )}
      >
        <t.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
        <span className="truncate">{t.label}</span>
      </button>
    );
  };

  return (
    <div className="flex h-full min-h-0">
      {/* rail de catégories */}
      <div className="flex w-11 shrink-0 flex-col items-center gap-0.5 border-r border-border bg-muted/50 py-2">
        {RAIL.map((item) => (
          <RailButton key={item.id} active={tab === item.id} icon={item.icon} label={item.label} onClick={() => setTab(item.id)} />
        ))}
        <span className="my-1 h-px w-5 bg-border" />
        <RailButton icon={Zap} label="Interactions" onClick={() => onOpenRightTab?.("inter")} />
        <RailButton icon={Sparkles} label="Animations" onClick={() => onOpenRightTab?.("anim")} />
        <RailButton icon={Layers} label="Calques" onClick={() => onOpenRightTab?.("layers")} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-9 shrink-0 items-center gap-1 border-b border-border px-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-foreground">
            {tab === "tools" ? "Outils" : tab === "library" ? "Éléments" : tab === "science" ? "Sciences" : "Cartes"}
          </span>
          <button
            type="button"
            onClick={onClose}
            title="Réduire le panneau"
            aria-label="Réduire le panneau des outils"
            className="ml-auto flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {tab === "tools" ? (
            <div>
              <div className="sticky top-0 z-10 -mx-1 bg-card/95 px-1 pb-1 pt-2 backdrop-blur">
                <div className="flex items-center gap-1.5 rounded-md border border-border px-2">
                  <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Rechercher un outil"
                    aria-label="Rechercher un outil"
                    className="h-7 min-w-0 flex-1 bg-transparent text-[11.5px] outline-none"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Effacer la recherche"
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
                {level === "debutant" ? (
                  <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
                    Mode débutant : outils essentiels. Passez en mode avancé pour tout afficher.
                  </p>
                ) : null}
              </div>

              {needle ? (
                <div className="mt-1 space-y-0.5">
                  {visibleTools.length ? (
                    visibleTools.map(renderTool)
                  ) : (
                    <p className="px-1.5 py-2 text-[11px] text-muted-foreground">Aucun outil ne correspond.</p>
                  )}
                </div>
              ) : (
                TOOL_GROUPS.map((group) => {
                  const items = visibleTools.filter((t) => t.group === group.id);
                  if (!items.length) return null;
                  return (
                    <div key={group.id}>
                      <SectionTitle>{group.label}</SectionTitle>
                      <div className="space-y-0.5">{items.map(renderTool)}</div>
                    </div>
                  );
                })
              )}

              <SectionTitle>Raccourcis</SectionTitle>
              <div className="rounded-md border border-border bg-muted/40 p-2">
                <ul className="space-y-0.5 text-[10px] leading-relaxed text-muted-foreground">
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
            <div>
              <SectionTitle>Figurés ponctuels</SectionTitle>
              <div className="grid grid-cols-3 gap-1">
                {POINT_FIGURES.map((f) => {
                  const Glyph = GLYPHS[f.kind] || Shapes;
                  return (
                    <button
                      key={f.kind}
                      type="button"
                      onClick={() => addPoint(f)}
                      title={f.label}
                      className="flex flex-col items-center gap-1 rounded-md border border-border bg-card px-1 py-1.5 text-[9px] font-medium text-muted-foreground transition-colors hover:border-primary/35 hover:bg-accent hover:text-foreground"
                    >
                      <Glyph className="h-3.5 w-3.5 text-primary" strokeWidth={1.9} />
                      <span className="text-center leading-tight">{f.label}</span>
                    </button>
                  );
                })}
              </div>

              <SectionTitle>Figurés linéaires</SectionTitle>
              <div className="space-y-0.5">
                {LINE_FIGURES.map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => addLine(f)}
                    className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[10.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <span
                      className="w-7 shrink-0 border-t-2 border-primary"
                      style={{ borderStyle: f.props.dash === "dot" ? "dotted" : f.props.dash ? "dashed" : "solid" }}
                    />
                    {f.label}
                  </button>
                ))}
              </div>

              <SectionTitle>Figurés de surface</SectionTitle>
              <div className="grid grid-cols-2 gap-1">
                {SURFACE_FIGURES.map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => addSurface(f)}
                    className="rounded-md border border-border bg-card px-1.5 py-1 text-left text-[9.5px] font-medium leading-tight text-muted-foreground transition-colors hover:border-primary/35 hover:bg-accent hover:text-foreground"
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <SectionTitle>Schémas et blocs</SectionTitle>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { icon: Type, label: "Zone de texte", onClick: () => addBlock("text", { text: "Titre" }) },
                  { icon: MousePointerClick, label: "Bouton", onClick: () => addBlock("button") },
                  { icon: ListOrdered, label: "Légende", onClick: () => addBlock("legend") },
                  { icon: ChartColumn, label: "Graphique", onClick: () => addBlock("chart") },
                  { icon: ChartPie, label: "Secteurs", onClick: () => addBlock("chart", { chart: { ...createElement("chart").chart, kind: "pie" } }) },
                  { icon: Table, label: "Tableau", onClick: () => addBlock("table") },
                  { icon: Timer, label: "Frise", onClick: () => addBlock("timeline") },
                  { icon: Network, label: "Organigramme", onClick: () => addBlock("graph", { kind: "org" }) },
                  { icon: Brain, label: "Carte mentale", onClick: () => addBlock("graph", { kind: "mind" }) },
                  { icon: ListChecks, label: "QCM", onClick: () => addBlock("quiz") },
                  { icon: Shapes, label: "Forme", onClick: () => addPoint({ kind: "rect", label: "Rectangle" }) },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={b.onClick}
                    className="flex items-center gap-1.5 rounded-md border border-border bg-card px-1.5 py-1.5 text-[10px] font-medium text-foreground/80 transition-colors hover:border-primary/35 hover:bg-accent"
                  >
                    <b.icon className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.9} />
                    <span className="truncate">{b.label}</span>
                  </button>
                ))}
              </div>

              <SectionTitle>Icônes</SectionTitle>
              <div className="grid grid-cols-4 gap-1">
                {ICON_SHAPES.map((icon) => (
                  <button
                    key={icon.value}
                    type="button"
                    onClick={() => {
                      const pos = center(88, 88);
                      addElement(createElement("icon", { layerId, icon: icon.value, x: pos.x, y: pos.y, w: 88, h: 88 }));
                    }}
                    className="rounded-md border border-border bg-card py-1.5 text-[9px] font-medium text-muted-foreground transition-colors hover:border-primary/35 hover:bg-accent hover:text-foreground"
                  >
                    {icon.label}
                  </button>
                ))}
              </div>

              <SectionTitle>Importer</SectionTitle>
              <select
                value={importKind}
                onChange={(e) => setImportKind(e.target.value)}
                className="mb-1 h-7 w-full rounded-md border border-border bg-background px-1.5 text-[10.5px] text-foreground outline-none focus:border-primary"
              >
                <option value="image">Image PNG / JPEG</option>
                <option value="svg">Fichier SVG</option>
                <option value="geojson">Fond de carte GeoJSON</option>
                <option value="csv">Données CSV (graphique)</option>
                <option value="project">Projet VDCrafts (.json)</option>
              </select>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-2 text-[10.5px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-foreground"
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
            </div>
          ) : null}

          {tab === "maps" ? (
            <div>
              <SectionTitle>Fonds de cartes vectoriels</SectionTitle>
              <div className="space-y-1">
                {MAPS.map((map) => (
                  <button
                    key={map.id}
                    type="button"
                    onClick={() => addMap(map)}
                    className="group flex w-full items-center gap-2 rounded-md border border-border bg-card p-1.5 text-left transition-colors hover:border-primary/35 hover:bg-accent"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-muted text-primary">
                      <MapIcon className="h-3.5 w-3.5" strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-semibold text-foreground">{map.label}</span>
                      <span className="block truncate text-[9.5px] text-muted-foreground">{map.detail}</span>
                    </span>
                    <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    addMap({ id: "world", label: "Monde vierge" }, { showBorders: false, showNames: false, baseColor: "#f4f7fb" })
                  }
                  className="flex w-full items-center gap-2 rounded-md border border-dashed border-border p-1.5 text-left transition-colors hover:bg-muted"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
                    <FileJson className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    <span className="block text-[11px] font-semibold text-foreground">Fond vierge</span>
                    <span className="block text-[9.5px] text-muted-foreground">Sans frontières ni noms</span>
                  </span>
                </button>
              </div>

              <div className="mt-3 rounded-md border border-border bg-muted/40 p-2">
                <p className="text-[10px] font-semibold text-foreground">Données ouvertes</p>
                <p className="mt-1 text-[9.5px] leading-relaxed text-muted-foreground">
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
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-1.5 text-[10.5px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <FileText className="h-3.5 w-3.5" />
                Importer un GeoJSON
              </button>
            </div>
          ) : null}

          {tab === "science" ? (
            <div>
              <div className="sticky top-0 z-10 -mx-1 bg-card/95 px-1 pb-1 pt-2 backdrop-blur">
                <div className="flex items-center gap-1.5 rounded-md border border-border px-2">
                  <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <input
                    value={scienceQuery}
                    onChange={(e) => setScienceQuery(e.target.value)}
                    placeholder="Rechercher un symbole"
                    aria-label="Rechercher un symbole scientifique"
                    className="h-7 min-w-0 flex-1 bg-transparent text-[11.5px] outline-none"
                  />
                  {scienceQuery ? (
                    <button
                      type="button"
                      onClick={() => setScienceQuery("")}
                      aria-label="Effacer la recherche"
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[{ id: "all", label: "Tout" }, ...SCIENCE_CATEGORIES].map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setScienceCat(category.id)}
                      aria-pressed={scienceCat === category.id}
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[9.5px] font-semibold transition-colors",
                        scienceCat === category.id
                          ? "border-brand-cyan/40 bg-brand-cyan/12 text-brand-cyan-ink"
                          : "border-border text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {category.label}
                    </button>
                  ))}
                </div>
              </div>

              <SectionTitle>Symboles</SectionTitle>
              <div className="grid grid-cols-2 gap-1">
                {scienceResults.map((symbol) => (
                  <button
                    key={symbol.id}
                    type="button"
                    onClick={() => addScience(symbol)}
                    title={symbol.label}
                    className="rounded-md border border-border bg-card px-1.5 py-1.5 text-left text-[10px] font-medium leading-tight text-foreground/80 transition-colors hover:border-primary/35 hover:bg-accent"
                  >
                    {symbol.label}
                  </button>
                ))}
              </div>
              {!scienceResults.length ? (
                <p className="px-1 py-2 text-[11px] text-muted-foreground">Aucun symbole ne correspond.</p>
              ) : null}

              <SectionTitle>Simulations</SectionTitle>
              <div className="space-y-0.5">
                {[
                  { kind: "lens", label: "Lentille mince", icon: Atom },
                  { kind: "motion", label: "Mouvement rectiligne", icon: ArrowRight },
                  { kind: "circuit", label: "Circuit électrique", icon: Zap },
                ].map((sim) => (
                  <button
                    key={sim.kind}
                    type="button"
                    onClick={() => addSimulation(sim.kind)}
                    className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-[11px] font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <sim.icon className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.9} />
                    {sim.label}
                  </button>
                ))}
              </div>

              <SectionTitle>Géométrie et maths</SectionTitle>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={addGeometry}
                  className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-[11px] font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Ruler className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.9} />
                  Construction géométrique
                </button>
                <button
                  type="button"
                  onClick={addFormula}
                  className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-[11px] font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Sigma className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.9} />
                  Formule mathématique
                </button>
              </div>

              <p className="mt-2 px-1 text-[9.5px] leading-relaxed text-muted-foreground">
                Symboles vectoriels originaux, calculs déterministes sans IA. Tout reste modifiable et exportable.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex h-7 shrink-0 items-center gap-1.5 border-t border-border px-3 text-[9.5px] text-muted-foreground">
          <ImageIcon className="h-2.5 w-2.5" /> {page.elements.length} éléments · {page.layers.length} calques
        </div>
      </div>
    </div>
  );
}