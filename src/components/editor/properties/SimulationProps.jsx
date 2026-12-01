import { SIM_BY_KIND, SIM_DEFAULTS, SIM_KINDS, computeSimulation } from "@/lib/editor/simulations";
import { NumberField, PanelSection, Segmented, SelectField, SliderField, SmallButton, ToggleRow } from "../controls";

const fmt = (value, unit = "") =>
  value === null || value === undefined ? "—" : `${String(value).replace(".", ",")}${unit ? ` ${unit}` : ""}`;

/** Propriétés d'une simulation scientifique (calcul déterministe, sans IA). */
export default function SimulationProps({ el, onChange }) {
  const sim = el.sim || { kind: "lens" };
  const meta = SIM_BY_KIND[sim.kind] || SIM_BY_KIND.lens;
  const result = computeSimulation(sim);
  const patch = (values) => onChange({ sim: { ...sim, ...values } });

  return (
    <>
      <PanelSection title="Simulation">
        <SelectField
          label="Modèle"
          value={sim.kind}
          options={SIM_KINDS.map((kind) => ({ value: kind.value, label: kind.label }))}
          onChange={(value) => onChange({ sim: { ...SIM_DEFAULTS[value] } })}
        />

        {sim.kind === "lens" ? (
          <>
            <SliderField label="Distance focale f" suffix="cm" value={sim.focal} min={-30} max={30} step={1} onChange={(v) => patch({ focal: v })} />
            <SliderField label="Distance objet d" suffix="cm" value={sim.distance} min={1} max={100} step={1} onChange={(v) => patch({ distance: v })} />
            <NumberField label="Hauteur de l'objet" value={sim.height} min={0.5} step={0.5} suffix="cm" onChange={(v) => patch({ height: v })} />
            <ToggleRow label="Tracer les rayons" checked={sim.showRays !== false} onChange={(v) => patch({ showRays: v })} />
          </>
        ) : null}

        {sim.kind === "motion" ? (
          <>
            <SliderField label="Position initiale x₀" suffix="m" value={sim.x0} min={-50} max={50} step={1} onChange={(v) => patch({ x0: v })} />
            <SliderField label="Vitesse initiale v₀" suffix="m/s" value={sim.v0} min={-20} max={20} step={0.5} onChange={(v) => patch({ v0: v })} />
            <SliderField label="Accélération a" suffix="m/s²" value={sim.a} min={-10} max={10} step={0.5} onChange={(v) => patch({ a: v })} />
            <NumberField label="Durée" value={sim.duration} min={0.5} step={0.5} suffix="s" onChange={(v) => patch({ duration: v })} />
            <SliderField
              label="Instant t"
              suffix="s"
              value={Math.min(sim.t ?? 0, sim.duration ?? 5)}
              min={0}
              max={sim.duration ?? 5}
              step={0.1}
              onChange={(v) => patch({ t: v })}
            />
            <ToggleRow label="Afficher la trajectoire" checked={sim.showTrail !== false} onChange={(v) => patch({ showTrail: v })} />
            <ToggleRow label="Afficher les vecteurs" checked={sim.showVectors !== false} onChange={(v) => patch({ showVectors: v })} />
          </>
        ) : null}

        {sim.kind === "circuit" ? (
          <>
            <SliderField label="Force électromotrice E" suffix="V" value={sim.emf} min={0} max={24} step={0.5} onChange={(v) => patch({ emf: v })} />
            <NumberField label="Résistance interne r" value={sim.internal} min={0} step={0.1} suffix="Ω" onChange={(v) => patch({ internal: v })} />
            <NumberField label="Résistance R₁" value={sim.r1} min={0} step={1} suffix="Ω" onChange={(v) => patch({ r1: v })} />
            <NumberField label="Résistance R₂" value={sim.r2} min={0} step={1} suffix="Ω" onChange={(v) => patch({ r2: v })} />
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Montage</p>
              <Segmented
                value={sim.mode || "series"}
                onChange={(v) => patch({ mode: v })}
                options={[
                  { value: "series", label: "Série" },
                  { value: "parallel", label: "Parallèle" },
                ]}
              />
            </div>
            <ToggleRow label="Interrupteur fermé" checked={sim.closed !== false} onChange={(v) => patch({ closed: v })} />
          </>
        ) : null}

        <ToggleRow label="Afficher mesures et formules" checked={sim.showInfo !== false} onChange={(v) => patch({ showInfo: v })} />
        <SmallButton variant="outline" className="w-full" onClick={() => onChange({ sim: { ...SIM_DEFAULTS[sim.kind] } })}>
          Réinitialiser les paramètres
        </SmallButton>
      </PanelSection>

      <PanelSection title="Résultats">
        {sim.kind === "lens" ? (
          <ul className="space-y-0.5 text-[11px] tabular-nums text-foreground">
            <li>Image : {result.ok ? `${fmt(result.v, "cm")} du centre optique` : "à l'infini"}</li>
            <li>Grandissement : {fmt(result.magnification)}</li>
            <li>Hauteur de l'image : {fmt(result.imageHeight, "cm")}</li>
            <li>Nature : {result.ok ? `${result.real ? "réelle" : "virtuelle"}, ${result.inverted ? "renversée" : "droite"}` : "—"}</li>
          </ul>
        ) : null}
        {sim.kind === "motion" ? (
          <ul className="space-y-0.5 text-[11px] tabular-nums text-foreground">
            <li>Position : {fmt(result.x, "m")}</li>
            <li>Vitesse : {fmt(result.v, "m/s")}</li>
            <li>Accélération : {fmt(result.a, "m/s²")}</li>
            <li>Instant : {fmt(result.t, "s")}</li>
          </ul>
        ) : null}
        {sim.kind === "circuit" ? (
          <ul className="space-y-0.5 text-[11px] tabular-nums text-foreground">
            <li>Courant I : {fmt(result.current, "A")}</li>
            <li>Tension U₁ : {fmt(result.u1, "V")} · U₂ : {fmt(result.u2, "V")}</li>
            <li>Résistance équivalente : {fmt(result.equivalent, "Ω")}</li>
            <li>Puissance : {fmt(result.power, "W")}</li>
          </ul>
        ) : null}
        {result.warnings?.length ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-2 text-[10px] leading-relaxed text-destructive">
            {result.warnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        ) : null}
      </PanelSection>

      <PanelSection title="Hypothèses et formules" defaultOpen={false}>
        <ul className="space-y-0.5 text-[10.5px] leading-relaxed text-muted-foreground">
          {meta.formulas.map((formula) => (
            <li key={formula} className="font-mono text-[10px] text-foreground/80">
              {formula}
            </li>
          ))}
        </ul>
        <ul className="mt-1 space-y-0.5 text-[10px] leading-relaxed text-muted-foreground">
          {meta.assumptions.map((assumption) => (
            <li key={assumption}>· {assumption}</li>
          ))}
        </ul>
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Calcul local déterministe : aucune IA, aucune animation préenregistrée.
        </p>
      </PanelSection>
    </>
  );
}