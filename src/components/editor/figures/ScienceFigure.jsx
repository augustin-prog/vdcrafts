import { scienceSymbol } from "@/lib/editor/scienceSymbols";

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/**
 * Rend un symbole de la bibliothèque scientifique dans la boîte de l'élément.
 * Le dessin est vectoriel et suit les couleurs choisies par l'utilisateur.
 */
export default function ScienceFigure({ symbol, w, h, style = {}, dims }) {
  const def = scienceSymbol(symbol);
  const base = Math.min(w, h);
  // Étirement indépendant : le symbole se déforme sans changer de place.
  const stretchX = clamp(dims?.stretchX ?? 1, 0.3, 3);
  const stretchY = clamp(dims?.stretchY ?? 1, 0.3, 3);
  const drawW = Math.max(8, base * stretchX);
  const drawH = Math.max(8, base * stretchY);
  const scaleX = drawW / 100;
  const scaleY = drawH / 100;
  const tx = (w - drawW) / 2;
  const ty = (h - drawH) / 2;

  const stroke = style.stroke && style.stroke !== "transparent" ? style.stroke : "#17243C";
  const accent = style.accent || "#12CBE8";
  const fillColor = style.fill && style.fill !== "transparent" ? style.fill : "#12CBE8";
  const weight = clamp((base / 110) * (dims?.strokeScale ?? 1), 0.4, 6);

  const colorOf = (role) => (role === "accent" ? accent : stroke);

  return (
    <g transform={`translate(${tx} ${ty}) scale(${scaleX} ${scaleY})`}>
      {def.shapes.map((shape, i) => {
        const width = ((shape.width || 2) * weight) / ((scaleX + scaleY) / 2);
        switch (shape.k) {
          case "line":
            return (
              <line
                key={i}
                x1={shape.x1}
                y1={shape.y1}
                x2={shape.x2}
                y2={shape.y2}
                stroke={colorOf(shape.role)}
                strokeOpacity={shape.role === "muted" ? 0.5 : 1}
                strokeWidth={width}
                strokeLinecap="round"
              />
            );
          case "circle":
            return (
              <circle
                key={i}
                cx={shape.cx}
                cy={shape.cy}
                r={shape.r}
                fill={shape.role === "fill" ? fillColor : "none"}
                fillOpacity={shape.role === "fill" ? 0.18 : 0}
                stroke={colorOf(shape.role)}
                strokeOpacity={shape.role === "muted" ? 0.5 : 1}
                strokeWidth={width}
              />
            );
          case "ellipse":
            return (
              <ellipse
                key={i}
                cx={shape.cx}
                cy={shape.cy}
                rx={shape.rx}
                ry={shape.ry}
                fill={shape.role === "fill" ? fillColor : "none"}
                fillOpacity={shape.role === "fill" ? 0.18 : 0}
                stroke={colorOf(shape.role)}
                strokeOpacity={shape.role === "muted" ? 0.5 : 1}
                strokeWidth={width}
              />
            );
          case "rect":
            return (
              <rect
                key={i}
                x={shape.x}
                y={shape.y}
                width={shape.w}
                height={shape.h}
                rx={shape.rx || 0}
                fill={shape.role === "fill" ? fillColor : "none"}
                fillOpacity={shape.role === "fill" ? 0.18 : 0}
                stroke={colorOf(shape.role)}
                strokeWidth={width}
              />
            );
          case "poly":
            return (
              <polygon
                key={i}
                points={shape.pts.map((p) => p.join(",")).join(" ")}
                fill={shape.close ? colorOf(shape.role) : "none"}
                fillOpacity={shape.close ? 0.9 : 0}
                stroke={colorOf(shape.role)}
                strokeWidth={width}
                strokeLinejoin="round"
              />
            );
          case "path":
            return (
              <path
                key={i}
                d={shape.d}
                fill={shape.fill ? fillColor : "none"}
                fillOpacity={shape.fill ? 0.18 : 0}
                stroke={colorOf(shape.role)}
                strokeWidth={width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          case "text":
            return (
              <text
                key={i}
                x={shape.x}
                y={shape.y}
                fontSize={shape.size}
                fontWeight="700"
                fill={colorOf(shape.role)}
                fontFamily={style.fontFamily || "Inter, sans-serif"}
              >
                {shape.t}
              </text>
            );
          default:
            return null;
        }
      })}
    </g>
  );
}