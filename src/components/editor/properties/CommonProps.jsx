import { ColorField, NumberField, SelectField, SliderField, PanelSection, Row, ToggleRow } from "../controls";
import { DASHES, PATTERNS } from "@/lib/editor/constants";
import { hasIndependentDims } from "@/lib/editor/dimensions";
import DimensionsSection from "./DimensionsSection";

export default function CommonProps({ el, onChange, onStyle }) {
  const s = el.style;
  const isLine = el.type === "line" || el.type === "draw";
  return (
    <>
      {hasIndependentDims(el) ? (
        <PanelSection title="Dimensions indépendantes">
          <DimensionsSection el={el} onChange={onChange} />
        </PanelSection>
      ) : null}
      <PanelSection title="Position et taille">
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="Largeur" value={el.w} onChange={(v) => onChange({ w: Math.max(4, v) })} />
          <NumberField label="Hauteur" value={el.h} onChange={(v) => onChange({ h: Math.max(1, v) })} />
          <NumberField label="X" value={el.x} onChange={(v) => onChange({ x: v })} />
          <NumberField label="Y" value={el.y} onChange={(v) => onChange({ y: v })} />
        </div>
        <ToggleRow
          label="Verrouiller les proportions"
          description="La poignée d'angle conserve le rapport largeur / hauteur."
          checked={el.lockRatio === true}
          onChange={(v) => onChange({ lockRatio: v })}
        />
        <NumberField label="Rotation" value={el.rotation || 0} onChange={(v) => onChange({ rotation: v })} suffix="°" />
        <SliderField
          label="Transparence"
          value={el.opacity ?? 1}
          min={0.05}
          max={1}
          step={0.01}
          suffix="%"
          onChange={(v) => onChange({ opacity: v })}
        />
      </PanelSection>

      {!["graph","chart","table"].includes(el.type) && <PanelSection title={isLine ? "Trait" : "Remplissage et contour"}>
        {!isLine ? (
          <ColorField label="Remplissage" value={s.fill} allowNone onChange={(v) => onStyle({ fill: v })} />
        ) : null}
        <ColorField label="Contour" value={s.stroke} allowNone onChange={(v) => onStyle({ stroke: v })} />
        <NumberField
          label="Épaisseur du contour"
          value={s.strokeWidth}
          step={0.5}
          min={0}
          onChange={(v) => onStyle({ strokeWidth: v })}
        />
        <SelectField
          label="Style de trait"
          value={s.dash}
          options={DASHES.map((d) => ({ value: d.value, label: d.label }))}
          onChange={(v) => onStyle({ dash: v })}
        />
        {!isLine ? (
          <>
            <SelectField
              label="Motif de remplissage"
              value={s.pattern}
              options={PATTERNS}
              onChange={(v) => onStyle({ pattern: v })}
            />
            <SliderField
              label="Opacité du remplissage"
              value={s.fillOpacity ?? 1}
              onChange={(v) => onStyle({ fillOpacity: v })}
              suffix="%"
            />
          </>
        ) : null}
        {el.type === "shape" && (el.shape === "rect" || el.shape === "square") ? (
          <NumberField label="Arrondi des angles" value={s.radius || 0} min={0} onChange={(v) => onStyle({ radius: v })} />
        ) : null}
      </PanelSection>}
    </>
  );
}