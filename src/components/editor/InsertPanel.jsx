import { useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { ICON_SHAPES, POINT_FIGURES } from "@/lib/editor/constants";
import { INSERT_CATEGORIES, INSERT_ITEMS } from "@/lib/editor/insertCatalog";
import { createElement } from "@/lib/editor/model";
import { cn } from "@/lib/utils";
import InsertConfigDialog from "./InsertConfigDialog";
import InsertHistoricalSection from "./InsertHistoricalSection";
import InsertImportSection from "./InsertImportSection";
import InsertSymbolsSection from "./InsertSymbolsSection";

/** Onglet « Insérer » : un seul endroit pour tous les éléments insérables. */
export default function InsertPanel({ editor, onImportProject, initialCategory = "all" }) {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(initialCategory || "all");
  const [configItem, setConfigItem] = useState(null);

  const page = editor.page;
  const layerId = page.layers[page.layers.length - 1]?.id;

  const insertElements = (elements) => {
    const { width, height } = editor.doc.settings;
    // Léger décalage en cascade : plusieurs insertions ne se superposent pas.
    const offset = (page.elements.length % 6) * 16;
    editor.addElements(
      elements.map((element) => ({
        ...element,
        layerId: element.layerId || layerId,
        x: Math.max(8, Math.round(width / 2 - element.w / 2) + offset),
        y: Math.max(8, Math.round(height / 2 - element.h / 2) + offset),
      })),
      page.id,
    );
  };

  const needle = query.trim().toLowerCase();
  const items = useMemo(
    () =>
      INSERT_ITEMS.filter((item) => category === "all" || item.cat === category).filter((item) => {
        if (!needle) return true;
        return `${item.fr} ${item.en} ${item.hintFr || ""} ${item.hintEn || ""} ${item.keywords || ""}`
          .toLowerCase()
          .includes(needle);
      }),
    [category, needle],
  );

  const groups = useMemo(() => {
    const map = new Map();
    items.forEach((item) => {
      const key = `${item.cat}:${item.sub.fr}`;
      if (!map.has(key)) map.set(key, { sub: item.sub, items: [] });
      map.get(key).items.push(item);
    });
    return [...map.values()];
  }, [items]);

  // Pendant une recherche, seuls les résultats du catalogue sont affichés.
  const show = (id) => !needle && (category === "all" || category === id);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-1 bg-card/95 px-1 pb-1 pt-2 backdrop-blur">
        <div className="flex items-center gap-1.5 rounded-md border border-border px-2">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={L("Rechercher un élément", "Search an element")}
            aria-label={L("Rechercher un élément à insérer", "Search an element to insert")}
            className="h-7 min-w-0 flex-1 bg-transparent text-[11.5px] outline-none"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label={L("Effacer", "Clear")} className="text-muted-foreground">
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {[{ id: "all", fr: "Tout", en: "All" }, ...INSERT_CATEGORIES].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              aria-pressed={category === item.id}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[9.5px] font-semibold transition-colors",
                category === item.id
                  ? "border-brand-cyan/40 bg-brand-cyan/12 text-brand-cyan-ink"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              {L(item.fr, item.en)}
            </button>
          ))}
        </div>
      </div>

      {groups.map((group) => (
        <div key={`${group.sub.fr}-${group.items[0]?.id}`}>
          <p className="px-1 pb-1.5 pt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {L(group.sub.fr, group.sub.en)}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => (item.fields?.length ? setConfigItem(item) : insertElements(item.build({})))}
                title={L(item.hintFr, item.hintEn)}
                className="group flex items-start gap-1.5 rounded-md border border-border bg-card px-1.5 py-1.5 text-left transition-colors hover:border-primary/35 hover:bg-accent"
              >
                <item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.9} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[10.5px] font-semibold text-foreground">{L(item.fr, item.en)}</span>
                  <span className="block truncate text-[9px] text-muted-foreground">{L(item.hintFr, item.hintEn)}</span>
                </span>
                <Plus className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>
      ))}

      {!items.length && !["all","science","maps","visuals"].includes(category) ? (
        <p className="px-1 py-2 text-[11px] text-muted-foreground">{L("Aucun élément ne correspond.", "No matching element.")}</p>
      ) : null}

      {show("visuals") ? (
        <section className="mt-3">
          <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {L("Formes", "Shapes")}
          </p>
          <div className="grid grid-cols-4 gap-1">
            {POINT_FIGURES.map((figure) => (
              <button
                key={figure.kind}
                type="button"
                onClick={() =>
                  insertElements([
                    createElement("shape", {
                      shape: figure.kind,
                      name: figure.label,
                      w: 96,
                      h: 96,
                      style: { fill: "#ffffff", stroke: "#2475ED", strokeWidth: 1.5 },
                    }),
                  ])
                }
                title={figure.label}
                className="rounded-md border border-border bg-card px-1 py-1.5 text-[9px] font-medium leading-tight text-muted-foreground transition-colors hover:border-primary/35 hover:bg-accent hover:text-foreground"
              >
                {figure.label}
              </button>
            ))}
          </div>
          <p className="px-1 pb-1.5 pt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {L("Icônes et illustrations", "Icons and illustrations")}
          </p>
          <div className="grid grid-cols-4 gap-1">
            {ICON_SHAPES.map((icon) => (
              <button
                key={icon.value}
                type="button"
                onClick={() => insertElements([createElement("icon", { icon: icon.value, w: 88, h: 88 })])}
                className="rounded-md border border-border bg-card py-1.5 text-[9px] font-medium text-muted-foreground transition-colors hover:border-primary/35 hover:bg-accent hover:text-foreground"
              >
                {icon.label}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {(category==="all"||category==="science")&&<InsertSymbolsSection scope="science" outerQuery={query} onInsert={insertElements}/>}
      {(category==="all"||category==="maps")&&<InsertSymbolsSection scope="maps" outerQuery={query} onInsert={insertElements}/>}
      {(category==="all"||category==="visuals")&&<InsertSymbolsSection scope="visuals" outerQuery={query} onInsert={insertElements}/>}
      {show("maps") ? <InsertHistoricalSection onInsert={insertElements} /> : null}

      <InsertImportSection onInsert={insertElements} onImportProject={onImportProject} localMode={editor.localMode} previewMode={editor.previewMode} />

      <p className="mt-2 px-1 text-[9.5px] leading-relaxed text-muted-foreground">
        {L(
          "Rien n'est ajouté automatiquement : chaque élément est inséré quand vous le demandez, puis se modifie dans le panneau Propriétés.",
          "Nothing is added automatically: each element is inserted when you ask for it, then edited in the Properties panel.",
        )}
      </p>

      {configItem ? (
        <InsertConfigDialog
          key={configItem.id}
          item={configItem}
          onClose={() => setConfigItem(null)}
          onInsert={insertElements}
        />
      ) : null}
    </div>
  );
}