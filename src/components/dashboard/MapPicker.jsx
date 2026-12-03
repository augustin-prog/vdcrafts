import { useMemo, useRef, useState } from "react";
import { Check, History, Search, Upload } from "lucide-react";
import { MAPS } from "@/lib/editor/constants";
import { HISTORICAL_SOURCE } from "@/lib/editor/historicalMaps";
import MapPreview from "./MapPreview";

const MISSING = "non renseignée dans l'application";

/**
 * Choix du fond de carte d'une carte à animer.
 * Aucun fond n'est présélectionné : la recherche et l'aperçu portent sur la
 * bibliothèque existante (fonds vectoriels, bibliothèque historique, import).
 */
export default function MapPicker({ value, onChange, onHistorical, onImportFile }) {
  const [query, setQuery] = useState("");
  const fileRef = useRef(null);

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return MAPS;
    return MAPS.filter((map) => `${map.label} ${map.detail} ${map.id}`.toLowerCase().includes(needle));
  }, [query]);

  const selected = MAPS.find((map) => map.id === value) || null;

  return (
    <div className="rounded-lg border border-border bg-muted/25 p-2">
      <div className="flex items-center gap-1.5 rounded-md border border-border bg-background px-2">
        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un fond : pays, région, continent…"
          className="h-8 min-w-0 flex-1 bg-transparent text-[11.5px] text-foreground outline-none"
          aria-label="Rechercher un fond de carte"
        />
      </div>

      <div className="thin-scrollbar mt-2 max-h-36 space-y-1 overflow-y-auto">
        {list.map((map) => {
          const active = map.id === value;
          return (
            <button
              key={map.id}
              type="button"
              onClick={() => onChange(map.id)}
              aria-pressed={active}
              className={`flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors ${
                active
                  ? "border-primary bg-accent"
                  : "border-border bg-card hover:border-primary/30 hover:bg-muted/60"
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-semibold text-foreground">{map.label}</span>
                <span className="block truncate text-[10px] text-muted-foreground">{map.detail}</span>
              </span>
              {active ? <Check className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} /> : null}
            </button>
          );
        })}
        {!list.length ? (
          <p className="px-1 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
            Aucun fond de la bibliothèque ne correspond à cette recherche. Importez votre propre carte ci-dessous.
          </p>
        ) : null}
      </div>

      <div className="mt-2 rounded-md border border-border bg-card p-2">
        {selected ? (
          <>
            <div className="h-24 overflow-hidden rounded border border-border bg-workspace">
              <MapPreview mapId={selected.id} />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-foreground">{selected.label}</p>
            <p className="text-[10px] text-muted-foreground">{selected.detail}</p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-muted-foreground">
              Source : {selected.origin || MISSING} · Licence : {selected.license || MISSING}
            </p>
          </>
        ) : (
          <p className="text-[10.5px] leading-relaxed text-muted-foreground">
            Choisissez un fond : aucune carte n'est insérée tant que vous n'avez pas fait de choix.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onHistorical}
        className="mt-2 flex w-full items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1.5 text-left text-[10.5px] font-semibold text-foreground transition-colors hover:border-primary/35 hover:bg-accent"
      >
        <History className="h-3.5 w-3.5 shrink-0 text-brand-violet-ink" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          Carte historique (bibliothèque documentée)
          <span className="block text-[9.5px] font-normal text-muted-foreground">
            {HISTORICAL_SOURCE.name} · {HISTORICAL_SOURCE.license}
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-1.5 text-[10.5px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-foreground"
      >
        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
        Importer ma propre carte (GeoJSON)
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".geojson,.json,application/geo+json,application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onImportFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}