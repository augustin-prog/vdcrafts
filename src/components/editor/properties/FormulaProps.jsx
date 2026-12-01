import { FORMULA_SNIPPETS } from "@/lib/editor/formula";
import { ColorField, NumberField, PanelSection, Segmented, SmallButton, TextField } from "../controls";

/** Propriétés d'une formule mathématique. */
export default function FormulaProps({ el, onChange, onStyle }) {
  const formula = el.formula || { expr: "" };

  const insert = (snippet) => onChange({ formula: { ...formula, expr: `${formula.expr || ""}${snippet}` } });

  return (
    <>
      <PanelSection title="Formule">
        <TextField
          label="Expression"
          rows={3}
          value={formula.expr}
          placeholder="\frac{a}{b} + \sqrt{x}"
          hint="\\frac{a}{b}, x^{2}, a_{1}, \\sqrt{x}, \\alpha, \\pi, \\leq…"
          onChange={(value) => onChange({ formula: { ...formula, expr: value } })}
        />
        <div className="grid grid-cols-5 gap-1">
          {FORMULA_SNIPPETS.map((snippet) => (
            <button
              key={snippet.label}
              type="button"
              title={snippet.insert}
              onClick={() => insert(snippet.insert)}
              className="rounded border border-border bg-card px-1 py-1 text-[10px] font-semibold text-foreground/80 transition-colors hover:border-primary/35 hover:bg-accent"
            >
              {snippet.label}
            </button>
          ))}
        </div>
        <SmallButton
          variant="outline"
          className="w-full"
          onClick={() => onChange({ formula: { ...formula, expr: "" } })}
        >
          Effacer
        </SmallButton>
      </PanelSection>
      <PanelSection title="Mise en forme">
        <NumberField
          label="Taille"
          value={el.style.fontSize}
          min={8}
          max={160}
          onChange={(value) => onStyle({ fontSize: value })}
        />
        <ColorField label="Couleur" value={el.style.textColor} onChange={(value) => onStyle({ textColor: value })} />
        <Segmented
          value={formula.align || "center"}
          onChange={(value) => onChange({ formula: { ...formula, align: value } })}
          options={[
            { value: "left", label: "Gauche" },
            { value: "center", label: "Centre" },
            { value: "right", label: "Droite" },
          ]}
        />
      </PanelSection>
    </>
  );
}