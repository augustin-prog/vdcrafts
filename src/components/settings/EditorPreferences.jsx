import { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_EDITOR_PREFS,
  readEditorPrefs,
  resetEditorPrefs,
  writeEditorPrefs,
} from "@/lib/editor/preferences";

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-foreground">{label}</p>
        {hint ? <p className="text-[10.5px] leading-relaxed text-muted-foreground">{hint}</p> : null}
      </div>
      <Switch checked={Boolean(checked)} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function RangeRow({ label, value, min, max, unit, onChange }) {
  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] font-semibold text-foreground">{label}</p>
        <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={2}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        className="mt-1.5 w-full"
      />
    </div>
  );
}

/** Paramètres → Éditeur : panneaux, dimensions, zoom et disposition au démarrage. */
export default function EditorPreferences() {
  const [prefs, setPrefs] = useState(DEFAULT_EDITOR_PREFS);

  useEffect(() => setPrefs(readEditorPrefs()), []);

  const patch = (next) => setPrefs((current) => ({ ...current, ...next }));

  const save = () => {
    const next = writeEditorPrefs(prefs);
    setPrefs(next);
    toast.success("Préférences de l'éditeur enregistrées");
  };

  const reset = () => {
    setPrefs(resetEditorPrefs());
    toast.success("Réglages de l'éditeur rétablis");
  };

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 shadow-card">
        <h2 className="text-[13px] font-bold text-foreground">Panneaux ouverts par défaut</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Appliqué à l'ouverture d'un projet. Seul le panneau des outils est ouvert par défaut.
        </p>
        <div className="mt-2 divide-y divide-border">
          <ToggleRow
            label="Outils et figurés (gauche)"
            checked={prefs.leftOpen}
            onChange={(v) => patch({ leftOpen: v })}
          />
          <ToggleRow
            label="Propriétés (droite)"
            checked={prefs.rightOpen}
            onChange={(v) => patch({ rightOpen: v })}
          />
          <ToggleRow
            label="Pages et animations (bas)"
            checked={prefs.bottomOpen}
            onChange={(v) => patch({ bottomOpen: v })}
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 shadow-card">
        <h2 className="text-[13px] font-bold text-foreground">Dimensions des panneaux</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          L'éditeur réduit automatiquement ces largeurs quand plusieurs panneaux sont ouverts, pour
          laisser un espace de travail utilisable. Le support, lui, n'est jamais modifié.
        </p>
        <div className="mt-1 divide-y divide-border">
          <RangeRow
            label="Largeur du panneau des outils"
            value={prefs.leftWidth}
            min={200}
            max={520}
            unit="px"
            onChange={(v) => patch({ leftWidth: v })}
          />
          <RangeRow
            label="Largeur du panneau des propriétés"
            value={prefs.rightWidth}
            min={220}
            max={520}
            unit="px"
            onChange={(v) => patch({ rightWidth: v })}
          />
          <RangeRow
            label="Hauteur du panneau inférieur"
            value={prefs.bottomHeight}
            min={120}
            max={360}
            unit="px"
            onChange={(v) => patch({ bottomHeight: v })}
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 shadow-card">
        <h2 className="text-[13px] font-bold text-foreground">Zoom et disposition</h2>
        <div className="mt-2">
          <p className="text-[12px] font-semibold text-foreground">Zoom à l'ouverture</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => patch({ initialZoom: "fit" })}
              aria-pressed={prefs.initialZoom === "fit"}
              className={`h-8 rounded-md px-3 text-[11.5px] font-semibold transition-colors ${
                prefs.initialZoom === "fit"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              Ajuster à l'écran
            </button>
            <button
              type="button"
              onClick={() => patch({ initialZoom: 100 })}
              aria-pressed={prefs.initialZoom !== "fit"}
              className={`h-8 rounded-md px-3 text-[11.5px] font-semibold transition-colors ${
                prefs.initialZoom !== "fit"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              Pourcentage fixe
            </button>
            <label className="flex items-center gap-1.5">
              <input
                type="number"
                min="5"
                max="400"
                value={prefs.initialZoom === "fit" ? 100 : prefs.initialZoom}
                onChange={(event) => patch({ initialZoom: Number(event.target.value) })}
                className="h-8 w-20 rounded-md border border-border bg-background px-2 text-[12px] tabular-nums"
                aria-label="Pourcentage de zoom initial"
              />
              <span className="text-[11px] text-muted-foreground">%</span>
            </label>
          </div>
        </div>
        <div className="mt-2 divide-y divide-border">
          <ToggleRow
            label="Ajustement automatique"
            hint="Réafficher le support en entier quand la disposition change (panneaux, orientation). Vous restez libre de zoomer ensuite."
            checked={prefs.autoFit}
            onChange={(v) => patch({ autoFit: v })}
          />
          <ToggleRow
            label="Ouvrir en plein écran"
            hint="Les panneaux restent fermés au démarrage ; la barre de zoom reste accessible."
            checked={prefs.startFullscreen}
            onChange={(v) => patch({ startFullscreen: v })}
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[11.5px] font-semibold text-primary-foreground"
        >
          <Save className="h-3.5 w-3.5" /> Enregistrer les préférences
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3.5 text-[11.5px] font-semibold text-foreground hover:bg-muted"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser
        </button>
      </div>
      <p className="text-[10.5px] leading-relaxed text-muted-foreground">
        Ces réglages ne concernent que l'affichage : ils ne modifient jamais les dimensions réelles
        d'un support ni la position de ses objets.
      </p>
    </div>
  );
}