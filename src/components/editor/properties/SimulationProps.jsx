import { useLang } from "@/lib/i18n/LanguageContext";
import { SPECTRUM } from "@/lib/editor/scienceModels";
import { SIM_BY_KIND, SIM_KINDS, computeSimulation } from "@/lib/editor/simulations";
import {
  addConfigFrom,
  configsOfKind,
  patchActiveFrom,
  removeConfigFrom,
  renameConfigFrom,
  resetConfigFrom,
  switchConfigFrom,
  switchKindFrom,
} from "@/lib/editor/simConfigs";
import { NumberField, PanelSection, Segmented, SelectField, SliderField, SmallButton, TextField, ToggleRow } from "../controls";

const fmt = (value, unit = "") =>
  value === null || value === undefined ? "—" : `${String(value).replace(".", ",")}${unit ? ` ${unit}` : ""}`;

/** Propriétés d'une simulation scientifique (calcul déterministe, sans IA). */
export default function SimulationProps({ el, onChange }) {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);

  const sim = el.sim || { kind: "lens" };
  const meta = SIM_BY_KIND[sim.kind] || SIM_BY_KIND.lens;
  const result = computeSimulation(sim);

  // Chaque modèle garde ses propres configurations : changer de modèle ne
  // supprime plus les réglages du précédent, et chaque configuration retrouve
  // exactement son état (valeurs, rayons, dimensions, couleurs).
  const configs = configsOfKind(el, sim.kind);
  const activeId = configs.some((config) => config.id === el.activeConfigId)
    ? el.activeConfigId
    : configs[0]?.id;
  const active = configs.find((config) => config.id === activeId) || configs[0];
  // Mise à jour fonctionnelle : l'état courant de l'élément est relu à chaque
  // réglage, donc aucun paramètre n'est écrasé par une valeur périmée.
  const patch = (values) => onChange((current) => patchActiveFrom(current, values));

  return (
    <>
      <PanelSection title={L("Simulation", "Simulation")}>
        <SelectField
          label={L("Modèle", "Model")}
          value={sim.kind}
          options={SIM_KINDS.map((kind) => ({ value: kind.value, label: L(kind.label, kind.labelEn || kind.label) }))}
          onChange={(value) => onChange((current) => switchKindFrom(current, value))}
        />

        <div className="rounded-md border border-border bg-muted/40 p-2">
          <SelectField
            label={L("Configuration affichée", "Displayed configuration")}
            value={activeId}
            options={configs.map((config, index) => ({
              value: config.id,
              label: config.name || `${L("Configuration", "Configuration")} ${index + 1}`,
            }))}
            onChange={(value) => onChange((current) => switchConfigFrom(current, value))}
            hint={L(
              "Une seule configuration est affichée à la fois ; chacune garde ses réglages et son modèle.",
              "Only one configuration is shown at a time; each keeps its own settings and model.",
            )}
          />
          <TextField
            label={L("Nom de la configuration", "Configuration name")}
            value={active?.name || ""}
            onChange={(value) => onChange((current) => ({ simConfigs: renameConfigFrom(current, null, value) }))}
          />
          <div className="mt-2 grid grid-cols-2 gap-1">
            <SmallButton variant="outline" onClick={() => onChange((current) => addConfigFrom(current, false))}>
              {L("Nouvelle", "New")}
            </SmallButton>
            <SmallButton variant="outline" onClick={() => onChange((current) => addConfigFrom(current, true))}>
              {L("Dupliquer", "Duplicate")}
            </SmallButton>
            <SmallButton
              variant="outline"
              className="col-span-2"
              disabled={configs.length <= 1}
              onClick={() => onChange((current) => removeConfigFrom(current, null))}
            >
              {L("Supprimer cette configuration", "Delete this configuration")}
            </SmallButton>
          </div>
        </div>

        {sim.kind === "dispersion" && <>
          <SliderField label={L("Incidence","Incidence")} value={sim.incidence??45} min={0} max={80} step={1} suffix="°" onChange={v=>patch({incidence:v})}/>
          <SliderField label={L("Angle du prisme","Prism angle")} value={sim.apex??45} min={20} max={65} step={1} suffix="°" onChange={v=>patch({apex:v})}/>
          <label className="block text-xs">{L("Dispersion B (µm²)","Dispersion B (µm²)")} : {Number(sim.dispersion??0.004).toFixed(3)}<input type="range" min={0} max={.012} step={.001} value={sim.dispersion??.004} onChange={e=>patch({dispersion:Number(e.target.value)})} className="w-full"/></label>
          <SelectField label={L("Source lumineuse","Light source")} value={String(sim.wavelength||0)} options={[{value:"0",label:L("Blanche (7 échantillons)","White (7 samples)")},...SPECTRUM.map(([nm])=>({value:String(nm),label:nm+" nm"}))]} onChange={v=>patch({wavelength:Number(v)})}/>
          <ToggleRow label={L("Afficher les normales","Show normals")} checked={sim.showNormals!==false} onChange={v=>patch({showNormals:v})}/>
        </>}
        {sim.kind === "fall" && <>
          <SliderField label={L("Masse","Mass")} value={sim.mass??1} min={0.1} max={10} step={0.1} suffix="kg" onChange={v=>patch({mass:v})}/>
          <SliderField label={L("Résistance c","Drag c")} value={sim.drag??0.1} min={0} max={2} step={0.05} suffix="kg/m" onChange={v=>patch({drag:v})}/>
          <SliderField label={L("Hauteur","Height")} value={sim.height??50} min={10} max={200} step={5} suffix="m" onChange={v=>patch({height:v})}/>
          <SliderField label={L("Temps","Time")} value={sim.t??2} min={0} max={Math.max(20,Math.ceil(result.airImpact),sim.t||0)} step={0.1} suffix="s" onChange={v=>patch({t:v})}/>
        </>}
        {sim.kind === "lens" ? (
          <>
            <SliderField
              label={L("Distance focale f", "Focal length f")}
              suffix="cm"
              value={sim.focal}
              min={-30}
              max={30}
              step={1}
              onChange={(v) => patch({ focal: v })}
            />
            <SliderField
              label={L("Distance objet d", "Object distance d")}
              suffix="cm"
              value={sim.distance}
              min={1}
              max={100}
              step={1}
              onChange={(v) => patch({ distance: v })}
            />
            <NumberField
              label={L("Hauteur de l'objet", "Object height")}
              value={sim.height}
              min={0.5}
              step={0.5}
              suffix="cm"
              onChange={(v) => patch({ height: v })}
            />
          </>
        ) : null}

        {sim.kind === "motion" ? (
          <>
            <SliderField label={L("Position initiale x₀", "Initial position x₀")} suffix="m" value={sim.x0} min={-50} max={50} step={1} onChange={(v) => patch({ x0: v })} />
            <SliderField label={L("Vitesse initiale v₀", "Initial velocity v₀")} suffix="m/s" value={sim.v0} min={-20} max={20} step={0.5} onChange={(v) => patch({ v0: v })} />
            <SliderField label={L("Accélération a", "Acceleration a")} suffix="m/s²" value={sim.a} min={-10} max={10} step={0.5} onChange={(v) => patch({ a: v })} />
            <NumberField label={L("Durée", "Duration")} value={sim.duration} min={0.5} step={0.5} suffix="s" onChange={(v) => patch({ duration: v })} />
            <SliderField
              label={L("Instant t", "Time t")}
              suffix="s"
              value={Math.min(sim.t ?? 0, sim.duration ?? 5)}
              min={0}
              max={sim.duration ?? 5}
              step={0.1}
              onChange={(v) => patch({ t: v })}
            />
            <ToggleRow label={L("Afficher la trajectoire", "Show the path")} checked={sim.showTrail !== false} onChange={(v) => patch({ showTrail: v })} />
            <ToggleRow label={L("Afficher les vecteurs", "Show vectors")} checked={sim.showVectors !== false} onChange={(v) => patch({ showVectors: v })} />
          </>
        ) : null}

        {sim.kind === "circuit" ? (
          <>
            <SliderField label={L("Force électromotrice E", "Electromotive force E")} suffix="V" value={sim.emf} min={0} max={24} step={0.5} onChange={(v) => patch({ emf: v })} />
            <NumberField label={L("Résistance interne r", "Internal resistance r")} value={sim.internal} min={0} step={0.1} suffix="Ω" onChange={(v) => patch({ internal: v })} />
            <NumberField label={L("Résistance R₁", "Resistance R₁")} value={sim.r1} min={0} step={1} suffix="Ω" onChange={(v) => patch({ r1: v })} />
            <NumberField label={L("Résistance R₂", "Resistance R₂")} value={sim.r2} min={0} step={1} suffix="Ω" onChange={(v) => patch({ r2: v })} />
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{L("Montage", "Circuit")}</p>
              <Segmented
                value={sim.mode || "series"}
                onChange={(v) => patch({ mode: v })}
                options={[
                  { value: "series", label: L("Série", "Series") },
                  { value: "parallel", label: L("Parallèle", "Parallel") },
                ]}
              />
            </div>
            <ToggleRow label={L("Interrupteur fermé", "Switch closed")} checked={sim.closed !== false} onChange={(v) => patch({ closed: v })} />
          </>
        ) : null}

        <ToggleRow label={L("Afficher mesures et formules", "Show measurements and formulas")} checked={sim.showInfo !== false} onChange={(v) => patch({ showInfo: v })} />
        <SmallButton variant="outline" className="w-full" onClick={() => onChange((current) => resetConfigFrom(current))}>
          {L("Réinitialiser cette configuration", "Reset this configuration")}
        </SmallButton>
      </PanelSection>

      {sim.kind === "lens" ? (
        <>
          <PanelSection title={L("Rayons principaux", "Principal rays")}>
            <ToggleRow
              label={L("Tracer les rayons", "Draw rays")}
              checked={sim.showRays !== false}
              onChange={(v) => patch({ showRays: v })}
            />
            <ToggleRow
              label={L("Rayon 1 — parallèle à l'axe", "Ray 1 — parallel to the axis")}
              description={L("Émergent par le foyer image F′.", "Emerges through the image focus F′.")}
              checked={sim.showRay1 !== false}
              onChange={(v) => patch({ showRay1: v })}
            />
            <ToggleRow
              label={L("Rayon 2 — par le centre optique", "Ray 2 — through the optical centre")}
              description={L("Traverse la lentille sans être dévié.", "Passes through the lens undeviated.")}
              checked={sim.showRay2 !== false}
              onChange={(v) => patch({ showRay2: v })}
            />
            <ToggleRow
              label={L("Rayon 3 — par le foyer objet F", "Ray 3 — through the object focus F")}
              description={L("Émergent parallèle à l'axe optique.", "Emerges parallel to the optical axis.")}
              checked={sim.showRay3 !== false}
              onChange={(v) => patch({ showRay3: v })}
            />
          </PanelSection>

          <PanelSection title={L("Dimensions de la figure", "Figure dimensions")}>
            <SliderField
              label={L("Longueur de l'axe optique", "Optical axis length")}
              value={sim.axisLength ?? 1}
              min={0.4}
              max={1.6}
              step={0.05}
              suffix="×"
              onChange={(v) => patch({ axisLength: v })}
            />
            <SliderField
              label={L("Hauteur des traits de la lentille", "Lens stroke height")}
              value={sim.aperture ?? 1}
              min={0.4}
              max={2}
              step={0.05}
              suffix="×"
              onChange={(v) => patch({ aperture: v })}
            />
            <NumberField
              label={L("Épaisseur des rayons", "Ray thickness")}
              value={sim.rayThickness ?? 1.4}
              min={0.5}
              max={6}
              step={0.1}
              onChange={(v) => patch({ rayThickness: v })}
            />
            <NumberField
              label={L("Hauteur des repères focaux", "Focal marker height")}
              value={sim.focalTick ?? 14}
              min={0}
              max={60}
              step={1}
              suffix="px"
              onChange={(v) => patch({ focalTick: v })}
            />
            <p className="text-[9.5px] leading-snug text-muted-foreground">
              {L(
                "Ces réglages modifient l'axe et les traits sans agrandir la figure entière.",
                "These settings change the axis and strokes without scaling the whole figure.",
              )}
            </p>
          </PanelSection>
        </>
      ) : null}

      <PanelSection title={L("Résultats", "Results")}>
        {sim.kind==="fall" && <div className="text-xs"> {L("Impact dans le vide","Vacuum impact")}: {fmt(result.vacuumImpact.toFixed(2),"s")} · {L("Avec air","With air")}: {fmt(result.airImpact.toFixed(2),"s")} </div>}
        {sim.kind==="dispersion" && <div className="text-xs">{result.rays.map(r=><p key={r.nm}>{r.nm} nm : {r.deviation===null?L("Trajet non résolu","Unresolved trace"):r.deviation.toFixed(2)+"°"+(r.reflections?" · "+r.reflections+" "+L("réflexion(s) interne(s)","internal reflection(s)"):"")}</p>)}</div>}
        {sim.kind === "lens" ? (
          <ul className="space-y-0.5 text-[11px] tabular-nums text-foreground">
            <li>{L("Image", "Image")} : {result.ok ? `${fmt(result.v, "cm")} ${L("du centre optique", "from the optical centre")}` : L("à l'infini", "at infinity")}</li>
            <li>{L("Grandissement", "Magnification")} : {fmt(result.magnification)}</li>
            <li>{L("Hauteur de l'image", "Image height")} : {fmt(result.imageHeight, "cm")}</li>
            <li>
              {L("Nature", "Nature")} : {result.ok ? `${result.real ? L("réelle", "real") : L("virtuelle", "virtual")}, ${result.inverted ? L("renversée", "inverted") : L("droite", "upright")}` : "—"}
            </li>
          </ul>
        ) : null}
        {sim.kind === "motion" ? (
          <ul className="space-y-0.5 text-[11px] tabular-nums text-foreground">
            <li>{L("Position", "Position")} : {fmt(result.x, "m")}</li>
            <li>{L("Vitesse", "Velocity")} : {fmt(result.v, "m/s")}</li>
            <li>{L("Accélération", "Acceleration")} : {fmt(result.a, "m/s²")}</li>
            <li>{L("Instant", "Time")} : {fmt(result.t, "s")}</li>
          </ul>
        ) : null}
        {sim.kind === "circuit" ? (
          <ul className="space-y-0.5 text-[11px] tabular-nums text-foreground">
            <li>{L("Courant I", "Current I")} : {fmt(result.current, "A")}</li>
            <li>{L("Tension U₁", "Voltage U₁")} : {fmt(result.u1, "V")} · U₂ : {fmt(result.u2, "V")}</li>
            <li>{L("Résistance équivalente", "Equivalent resistance")} : {fmt(result.equivalent, "Ω")}</li>
            <li>{L("Puissance", "Power")} : {fmt(result.power, "W")}</li>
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

      <PanelSection title={L("Hypothèses et formules", "Assumptions and formulas")} defaultOpen={false}>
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
          {L(
            "Calcul local déterministe : aucune IA, aucune animation préenregistrée.",
            "Deterministic local computation: no AI, no pre-recorded animation.",
          )}
        </p>
      </PanelSection>
    </>
  );
}