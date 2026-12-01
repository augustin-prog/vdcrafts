import { scienceSymbol } from "@/lib/editor/scienceSymbols";

/**
 * Rend un symbole de la bibliothèque scientifique dans la boîte de l'élément.
 * Le dessin est vectoriel et suit les couleurs choisies par l'utilisateur.
 */
export default function ScienceFigure({ symbol, w, h, style = {} }) {
  const def = scienceSymbol(symbol);
  const size = Math.min(w, h);
  const scale = size / 100;
  const tx = (w - size) / 2;
  const ty = (h - size) / 2;

  const stroke = style.stroke && style.stroke !== "transparent" ? style.stroke : "#17243C";
  const accent = style.accent || "#12CBE8";
  const fillColor = style.fill && style.fill !== "transparent" ? style.fill : "#12CBE8";
  const weight = Math.min(2.4, Math.max(0.85, size / 110));

  const colorOf = (role) => (role === "accent" ? accent : stroke);

  return (
    <g transform={`translate(${tx} ${ty}) scale(${scale})`}>
      {def.shapes.map((shape, i) => {
        const width = ((shape.width || 2) * weight) / scale;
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