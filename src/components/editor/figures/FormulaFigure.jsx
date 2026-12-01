import { useMemo } from "react";
import { layoutFormula } from "@/lib/editor/formula";

/**
 * Rend une formule mathématique (fractions, puissances, racines, symboles)
 * en SVG pur : aucune balise étrangère, donc l'export image et PDF reste fidèle.
 */
export default function FormulaFigure({ formula = {}, w, h, style = {} }) {
  const size = Math.max(8, Number(style.fontSize) || 26);
  const color = style.textColor || "#17243C";

  const layout = useMemo(
    () => layoutFormula(formula.expr || "", size, color),
    [formula.expr, size, color],
  );

  if (!layout.ok) {
    return (
      <text
        x={w / 2}
        y={h / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={Math.max(10, size * 0.55)}
        fill={color}
        fillOpacity="0.6"
        fontFamily={style.fontFamily || "Inter, sans-serif"}
      >
        {layout.error || "Formule vide"}
      </text>
    );
  }

  const align = formula.align || "center";
  const dx = align === "left" ? 0 : align === "right" ? w - layout.width : (w - layout.width) / 2;
  const dy = (h - layout.height) / 2;

  return (
    <g transform={`translate(${Math.max(0, dx)} ${Math.max(0, dy)})`}>
      {layout.elements.map((item, i) => {
        if (item.k === "line") {
          return (
            <line
              key={i}
              x1={item.x1}
              y1={item.y1}
              x2={item.x2}
              y2={item.y2}
              stroke={item.color}
              strokeWidth={item.width}
              strokeLinecap="round"
            />
          );
        }
        if (item.k === "path") {
          return (
            <path
              key={i}
              d={item.d}
              fill="none"
              stroke={item.color}
              strokeWidth={item.width}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        }
        return (
          <text
            key={i}
            x={item.x}
            y={item.y}
            fontSize={item.size}
            fill={item.color}
            fontStyle={item.italic ? "italic" : "normal"}
            fontFamily="Georgia, 'Times New Roman', serif"
          >
            {item.text}
          </text>
        );
      })}
    </g>
  );
}