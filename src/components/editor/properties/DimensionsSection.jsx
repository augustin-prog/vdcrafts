import { useLang } from "@/lib/i18n/LanguageContext";
import { dimsOf, dimsPatch, lineLength, lineResized } from "@/lib/editor/dimensions";
import { NumberField, SliderField } from "../controls";

/**
 * Dimensions indépendantes : longueur, épaisseur, étirement et pointes.
 * La boîte globale (largeur × hauteur) reste réglable séparément.
 */
export default function DimensionsSection({ el, onChange }) {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);
  const dims = dimsOf(el);
  const s = el.style || {};

  if (el.type === "line" || el.type === "draw") {
    return (
      <>
        <NumberField
          label={L("Longueur du tracé", "Path length")}
          value={lineLength(el)}
          min={4}
          step={5}
          onChange={(v) => onChange(lineResized(el, v))}
        />
        <NumberField
          label={L("Épaisseur du trait", "Line thickness")}
          value={s.strokeWidth ?? 1.5}
          min={0.25}
          step={0.25}
          onChange={(v) => onChange({ style: { ...s, strokeWidth: v } })}
        />
        {el.type === "line" && (el.arrowStart || el.arrowEnd) ? (
          <SliderField
            label={L("Taille de la pointe", "Arrow head size")}
            value={dims.arrowSize}
            min={0.5}
            max={3}
            step={0.1}
            suffix="×"
            onChange={(v) => onChange(dimsPatch(el, { arrowSize: v }))}
          />
        ) : null}
      </>
    );
  }

  if (el.type === "science") {
    return (
      <>
        <SliderField
          label={L("Étirement horizontal", "Horizontal stretch")}
          value={dims.stretchX}
          min={0.4}
          max={2.5}
          step={0.05}
          suffix="×"
          onChange={(v) => onChange(dimsPatch(el, { stretchX: v }))}
        />
        <SliderField
          label={L("Étirement vertical", "Vertical stretch")}
          value={dims.stretchY}
          min={0.4}
          max={2.5}
          step={0.05}
          suffix="×"
          onChange={(v) => onChange(dimsPatch(el, { stretchY: v }))}
        />
        <SliderField
          label={L("Épaisseur relative du trait", "Relative stroke weight")}
          value={dims.strokeScale}
          min={0.4}
          max={3}
          step={0.05}
          suffix="×"
          onChange={(v) => onChange(dimsPatch(el, { strokeScale: v }))}
        />
        <p className="text-[9.5px] leading-snug text-muted-foreground">
          {L(
            "L'étirement déforme le symbole sans changer sa place ni sa rotation.",
            "Stretching reshapes the symbol without moving or rotating it.",
          )}
        </p>
      </>
    );
  }

  return null;
}