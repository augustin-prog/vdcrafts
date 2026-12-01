import { SCIENCE_CATEGORIES, SCIENCE_SYMBOLS, scienceSymbol } from "@/lib/editor/scienceSymbols";
import { ColorField, PanelSection, SelectField, SliderField } from "../controls";

/** Propriétés d'un symbole de la bibliothèque scientifique. */
export default function ScienceProps({ el, onChange, onStyle }) {
  const current = scienceSymbol(el.symbol);
  const options = SCIENCE_CATEGORIES.flatMap((category) =>
    SCIENCE_SYMBOLS.filter((symbol) => symbol.cat === category.id).map((symbol) => ({
      value: symbol.id,
      label: `${category.label} — ${symbol.label}`,
    })),
  );

  return (
    <>
      <PanelSection title="Symbole scientifique">
        <SelectField
          label="Bibliothèque"
          value={el.symbol}
          options={options}
          onChange={(value) => {
            const next = scienceSymbol(value);
            onChange({ symbol: value, name: next.label });
          }}
        />
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          {SCIENCE_CATEGORIES.find((category) => category.id === current.cat)?.label} · dessin vectoriel modifiable,
          exportable en SVG, PNG et PDF.
        </p>
      </PanelSection>
      <PanelSection title="Apparence">
        <ColorField label="Trait" value={el.style.stroke} onChange={(value) => onStyle({ stroke: value })} />
        <ColorField label="Remplissage" value={el.style.fill} onChange={(value) => onStyle({ fill: value })} />
        <ColorField
          label="Accents (rayons, axes)"
          value={el.style.accent || "#12CBE8"}
          onChange={(value) => onStyle({ accent: value })}
        />
        <SliderField
          label="Épaisseur"
          value={el.style.strokeWidth ?? 1.5}
          min={0.5}
          max={6}
          step={0.5}
          onChange={(value) => onStyle({ strokeWidth: value })}
        />
      </PanelSection>
    </>
  );
}