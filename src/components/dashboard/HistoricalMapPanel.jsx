import { History, Loader2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { countMapFeatures } from "@/lib/editor/maps";
import {
  CLOSE_GAP,
  HISTORICAL_PERIODS,
  HISTORICAL_SOURCE,
  HISTORICAL_ZONES,
  historicalUrls,
  nameQueries,
  searchHistoricalMaps,
  yearLabel,
} from "@/lib/editor/historicalMaps";
import HistoricalResultCard from "./HistoricalResultCard";

const inputClass =
  "h-9 w-full rounded-md border border-border bg-background px-2.5 text-[12px] text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

/**
 * Choix d'une carte historique : année ou période, puis zone géographique.
 * La recherche interroge la bibliothèque locale (fichiers GeoJSON publics) :
 * aucun appel d'IA, aucun crédit d'intégration.
 */
export default function HistoricalMapPanel({ criteria, onCriteriaChange, selection, onSelect, onImportFile }) {
  const [hits, setHits] = useState(null);
  const [checking, setChecking] = useState(false);
  const fileRef = useRef(null);

  const rawYear = criteria.year.trim();
  const parsedYear = rawYear ? Number(rawYear.replace(/\s/g, "").replace(",", ".")) : NaN;
  const invalidYear = Boolean(rawYear) && !Number.isFinite(parsedYear);

  const search = useMemo(
    () =>
      searchHistoricalMaps({
        year: Number.isFinite(parsedYear) ? parsedYear : undefined,
        periodId: criteria.periodId,
        zoneId: criteria.zoneId,
      }),
    [parsedYear, criteria.periodId, criteria.zoneId],
  );

  const proposalsKey = search.proposals.map((p) => p.year).join(",");
  const needle = criteria.name.trim();

  // Vérification du nom (pays, région) dans les années proposées.
  useEffect(() => {
    if (!needle || !proposalsKey) {
      setHits(null);
      setChecking(false);
      return undefined;
    }
    let alive = true;
    setChecking(true);
    Promise.all(
      proposalsKey.split(",").map((year) => {
        const proposal = search.proposals.find((p) => String(p.year) === year);
        return countMapFeatures({
          urls: historicalUrls(proposal.file),
          bbox: search.zone.bbox,
          exclude: search.zone.exclude,
          name: nameQueries(needle),
        })
          .then((count) => [proposal.year, count])
          .catch(() => [proposal.year, -1]);
      }),
    )
      .then((pairs) => {
        if (!alive) return;
        setHits(Object.fromEntries(pairs));
        setChecking(false);
      })
      .catch(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needle, proposalsKey, criteria.zoneId]);

  const visible = search.proposals.filter((p) => !hits || hits[p.year] !== 0);
  const visibleKey = visible.map((p) => p.year).join(",");

  // Sélection automatique de la première proposition retenue.
  useEffect(() => {
    if (!visibleKey) {
      if (selection) onSelect(null);
      return;
    }
    const years = visibleKey.split(",").map(Number);
    if (!selection || !years.includes(selection.year)) {
      onSelect(search.proposals.find((p) => p.year === years[0]) || null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey]);

  const exact = search.status === "exact";
  const none = !invalidYear && search.status !== "incomplete" && !visible.length;

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
        <History className="h-3.5 w-3.5 text-brand-violet-ink" aria-hidden="true" />
        Carte historique
      </p>
      <p className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground">
        Indiquez une année ou une période, puis la zone géographique. La recherche se fait dans la
        bibliothèque de fonds historiques, sans IA et sans consommer de crédits.
      </p>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="hist-year" className="mb-1 block text-[10.5px] font-medium text-muted-foreground">
            Année (négative avant J.-C.)
          </label>
          <input
            id="hist-year"
            value={criteria.year}
            onChange={(e) => onCriteriaChange({ year: e.target.value })}
            placeholder="1812"
            inputMode="numeric"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="hist-period" className="mb-1 block text-[10.5px] font-medium text-muted-foreground">
            ou période
          </label>
          <select
            id="hist-period"
            value={criteria.periodId}
            onChange={(e) => onCriteriaChange({ periodId: e.target.value })}
            className={inputClass}
          >
            {HISTORICAL_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="hist-zone" className="mb-1 block text-[10.5px] font-medium text-muted-foreground">
            Zone géographique
          </label>
          <select
            id="hist-zone"
            value={criteria.zoneId}
            onChange={(e) => onCriteriaChange({ zoneId: e.target.value })}
            className={inputClass}
          >
            {HISTORICAL_ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="hist-name" className="mb-1 block text-[10.5px] font-medium text-muted-foreground">
            Pays ou région (facultatif)
          </label>
          <input
            id="hist-name"
            value={criteria.name}
            onChange={(e) => onCriteriaChange({ name: e.target.value })}
            placeholder="France"
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-2.5">
        {invalidYear ? (
          <p className="rounded-md bg-warning/15 px-2 py-1.5 text-[10.5px] font-medium text-brand-yellow-ink">
            Année non reconnue. Saisissez un nombre, par exemple 1812 ou -52.
          </p>
        ) : search.status === "incomplete" ? (
          <p className="text-[10.5px] text-muted-foreground">Saisissez une année ou choisissez une période.</p>
        ) : checking ? (
          <p className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            Vérification de « {needle} » dans les cartes proposées…
          </p>
        ) : none ? (
          <p className="rounded-md border border-warning/40 bg-warning/10 px-2 py-1.5 text-[10.5px] leading-relaxed text-brand-yellow-ink">
            Aucune carte de la bibliothèque ne correspond à cette demande
            {needle ? ` (« ${needle} » absent des années proposées)` : ""}. Importez votre propre fond
            plutôt que d'utiliser une carte incorrecte.
          </p>
        ) : (
          <>
            <p className="text-[10.5px] leading-relaxed text-muted-foreground">
              {exact
                ? "Cette carte correspond exactement à votre demande."
                : search.status === "several"
                  ? "Plusieurs cartes correspondent : choisissez la vôtre."
                  : `Aucune carte pour cette année : voici les plus proches.`}
            </p>
            {search.status === "near" && search.proposals[0]?.gap > CLOSE_GAP ? (
              <p className="mt-1 rounded-md bg-warning/15 px-2 py-1 text-[10px] font-medium text-brand-yellow-ink">
                Écart important : les frontières de ces années diffèrent nettement de la date demandée.
              </p>
            ) : null}
            <div className="mt-1.5 max-h-44 space-y-1 overflow-y-auto thin-scrollbar">
              {visible.slice(0, 6).map((proposal) => (
                <HistoricalResultCard
                  key={proposal.year}
                  active={selection?.year === proposal.year}
                  onSelect={() => onSelect(proposal)}
                  title={`${search.zone.label} — ${yearLabel(proposal.year)}`}
                  subtitle={
                    proposal.gap === 0
                      ? `Correspondance exacte${hits && hits[proposal.year] > 0 ? ` · ${hits[proposal.year]} entités nommées « ${needle} »` : ""}`
                      : `Écart de ${proposal.gap} ans avec ${yearLabel(Number(rawYear) || 0)}${hits && hits[proposal.year] > 0 ? ` · ${hits[proposal.year]} entités nommées « ${needle} »` : ""}`
                  }
                />
              ))}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-1.5 text-[10.5px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-foreground"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          Importer ma propre carte (GeoJSON)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".geojson,.json,application/geo+json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportFile(file);
            e.target.value = "";
          }}
        />

        <p className="mt-2 text-[9.5px] leading-relaxed text-muted-foreground">
          Source : {HISTORICAL_SOURCE.name} · {HISTORICAL_SOURCE.license}. {HISTORICAL_SOURCE.note}
        </p>
      </div>
    </div>
  );
}