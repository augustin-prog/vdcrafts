import { useState } from "react";
import { History, Plus } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n/LanguageContext";
import { createElement } from "@/lib/editor/model";
import { readFileAsText } from "@/lib/editor/exporters";
import { historicalUrls, nameQueries, zoneById } from "@/lib/editor/historicalMaps";
import HistoricalMapPanel from "@/components/dashboard/HistoricalMapPanel";

/** Bibliothèque historique complète, consultable depuis l'éditeur (recherche sans IA). */
export default function InsertHistoricalSection({ onInsert }) {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);
  const [open, setOpen] = useState(false);
  const [criteria, setCriteria] = useState({ year: "", periodId: "", zoneId: "world", name: "" });
  const [selection, setSelection] = useState(null);

  const addHistorical = () => {
    if (!selection) return;
    const zone = zoneById(selection.zoneId) || {};
    const element = createElement("map", {
      mapId: `hist-${selection.year}`,
      w: 640,
      h: 400,
      name: `Fond historique — ${zone.label || ""} ${selection.year}`,
      map: { showBorders: true, showNames: false },
    });
    element.geoSource = {
      urls: historicalUrls(selection.file),
      bbox: zone.bbox || null,
      exclude: zone.exclude || null,
      name: nameQueries(selection.name || "").length ? nameQueries(selection.name) : null,
    };
    onInsert([element]);
  };

  const importOwnMap = async (file) => {
    try {
      const geojson = JSON.parse(await readFileAsText(file));
      if (!Array.isArray(geojson.features) || !geojson.features.length) {
        throw new Error(L("Ce fichier ne contient aucun territoire", "This file contains no territory"));
      }
      const element = createElement("map", {
        mapId: "custom",
        w: 640,
        h: 400,
        name: `Carte — ${file.name.replace(/\.(geojson|json)$/i, "")}`,
        map: { showBorders: true, showNames: false },
      });
      element.customGeo = geojson;
      onInsert([element]);
    } catch (error) {
      toast.error(error?.message || L("Import impossible", "Import failed"));
    }
  };

  return (
    <section className="mt-3">
      <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {L("Cartes historiques", "Historical maps")}
      </p>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-md border border-border bg-card p-1.5 text-left transition-colors hover:border-primary/35 hover:bg-accent"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-muted text-primary">
          <History className="h-3.5 w-3.5" strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold text-foreground">{L("Bibliothèque historique", "Historical library")}</span>
          <span className="block text-[9.5px] text-muted-foreground">
            {L("Pays, région, continent, monde et période", "Country, region, continent, world and period")}
          </span>
        </span>
      </button>

      {open ? (
        <div className="mt-1.5 rounded-md border border-border bg-muted/30 p-2">
          <HistoricalMapPanel
            criteria={criteria}
            onCriteriaChange={(patch) => setCriteria((current) => ({ ...current, ...patch }))}
            selection={selection}
            onSelect={setSelection}
            onImportFile={importOwnMap}
          />
          <button
            type="button"
            onClick={addHistorical}
            disabled={!selection}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md bg-primary py-1.5 text-[10.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {L("Insérer cette carte", "Insert this map")}
          </button>
        </div>
      ) : null}
    </section>
  );
}