import { useState } from "react";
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
  X,
  Zap,
  Sparkles,
  Layers,
  ChevronLeft,
  ChevronDown,
  Search,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
} from "lucide-react";
import { SHAPE_TOOLS } from "@/lib/editor/constants";
import { cn } from "@/lib/utils";
import InsertPanel from "./InsertPanel";
import PersonalComponentsPanel from "./PersonalComponentsPanel";

const TOOLS = [
  { tool: "select", label: "Sélection", icon: MousePointer2, hint: "Sélection (V) : glisser sur le vide pour encadrer, Maj pour ajouter", group: "selection" },
  { tool: "pan", label: "Vue", icon: Hand, hint: "Déplacer la vue (barre espace ou bouton central)", group: "selection" },
  { tool: "pencil", label: "Crayon", icon: Pencil, hint: "Dessin libre", group: "draw", toolValue: "draw" },
  { tool: "highlight", label: "Surligneur", icon: Highlighter, hint: "Surligner", group: "draw" },
  { tool: "eraser", label: "Gomme", icon: Eraser, hint: "Cliquer pour supprimer un élément", group: "draw" },
  { tool: "line", label: "Ligne", icon: Minus, hint: "Tracer une ligne", group: "draw" },
  { tool: "arrow", label: "Flèche", icon: ArrowRight, hint: "Tracer une flèche", group: "draw" },
  { tool: "curve", label: "Flèche courbe", icon: Spline, hint: "Tracer une flèche courbe", group: "draw", advanced: true },
  { tool: "polygon", label: "Zone libre", icon: Hexagon, hint: "Cliquer plusieurs points, Entrée pour terminer", group: "draw", advanced: true },
  { tool: "text", label: "Texte", icon: Type, hint: "Ajouter une zone de texte (T)", group: "text" },
  ...SHAPE_TOOLS.map((shape) => ({
    tool: shape.tool,
    label: shape.label,
    icon: shape.tool === "rect" ? Square : shape.tool === "ellipse" ? Circle : shape.tool === "star" ? Star : Triangle,
    hint: `Tracer un ${shape.label.toLowerCase()}`,
    group: "shapes",
  })),
];

const TOOL_GROUPS = [
  { id: "selection", label: "Sélection et navigation" },
  { id: "draw", label: "Dessin et annotations" },
  { id: "shapes", label: "Formes géométriques" },
  { id: "text", label: "Texte" },
];

const RAIL = [
  { id: "tools", label: "Outils", icon: MousePointer2 },
  { id: "insert", label: "Insérer", icon: LayoutGrid },
  { id: "library", label: "Ma bibliothèque", icon: Star },
];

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

export default function LeftPanel({
  editor,
  onImportProject,
  onOpenRightTab,
  onClose,
  level = "avance",
  initialTab = "tools",
  initialCategory = "all",
}) {
  const [tab, setTab] = useState(initialTab);
  const { page, tool, setTool } = editor;
  const [query, setQuery] = useState("");

  const searchable = level === "debutant" ? TOOLS.filter((item) => !item.advanced) : TOOLS;
  const needle = query.trim().toLowerCase();
  const visibleTools = needle
    ? searchable.filter((item) => `${item.label} ${item.hint || ""}`.toLowerCase().includes(needle))
    : searchable;

  const renderTool = (item) => {
    const value = item.toolValue || item.tool;
    const active = tool === value;
    return (
      <button
        key={item.tool}
        type="button"
        onClick={() => setTool(value)}
        title={item.hint}
        aria-pressed={active}
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-[11.5px] transition-colors",
          active
            ? "bg-brand-cyan/12 font-semibold text-brand-cyan-ink ring-1 ring-inset ring-brand-cyan/30"
            : "font-medium text-foreground/75 hover:bg-muted hover:text-foreground",
        )}
      >
        <item.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
        <span className="truncate">{item.label}</span>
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
        <RailButton icon={Link2} label="Connect" onClick={() => onOpenRightTab?.("props")} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-9 shrink-0 items-center gap-1 border-b border-border px-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-foreground">
            {tab === "tools" ? "Outils" : tab==="library"?"Ma bibliothèque":"Insérer"}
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
                    onChange={(event) => setQuery(event.target.value)}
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
                  const items = visibleTools.filter((item) => item.group === group.id);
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
          ) : tab==="library" ? <PersonalComponentsPanel editor={editor}/> : (
            <InsertPanel editor={editor} onImportProject={onImportProject} initialCategory={initialCategory} />
          )}
        </div>

        <div className="flex h-7 shrink-0 items-center gap-1.5 border-t border-border px-3 text-[9.5px] text-muted-foreground">
          <ImageIcon className="h-2.5 w-2.5" /> {page.elements.length} éléments · {page.layers.length} calques
        </div>
      </div>
    </div>
  );
}