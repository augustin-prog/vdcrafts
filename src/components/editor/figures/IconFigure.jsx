export default function IconFigure({ icon, w, h, style }) {
  const fill = style.fill === "transparent" ? "none" : style.fill;
  const stroke = style.stroke === "transparent" ? "none" : style.stroke;
  const sw = style.strokeWidth ?? 1.2;
  const common = { fill, stroke, strokeWidth: sw, strokeLinejoin: "round" };

  switch (icon) {
    case "tree":
      return (
        <g>
          <rect x={w * 0.44} y={h * 0.6} width={w * 0.12} height={h * 0.36} fill={style.stroke} stroke="none" />
          <polygon points={`${w * 0.5},${h * 0.04} ${w * 0.82},${h * 0.44} ${w * 0.18},${h * 0.44}`} {...common} />
          <polygon points={`${w * 0.5},${h * 0.24} ${w * 0.9},${h * 0.66} ${w * 0.1},${h * 0.66}`} {...common} />
        </g>
      );
    case "factory":
      return (
        <g {...common}>
          <rect x={w * 0.06} y={h * 0.46} width={w * 0.88} height={h * 0.48} />
          <rect x={w * 0.14} y={h * 0.2} width={w * 0.14} height={h * 0.28} />
          <rect x={w * 0.4} y={h * 0.08} width={w * 0.14} height={h * 0.4} />
          <rect x={w * 0.68} y={h * 0.3} width={w * 0.14} height={h * 0.18} />
        </g>
      );
    case "building":
      return (
        <g {...common}>
          <rect x={w * 0.14} y={h * 0.1} width={w * 0.72} height={h * 0.84} />
          <g fill={style.stroke} stroke="none">
            {[0.24, 0.44, 0.64].map((y) =>
              [0.24, 0.44, 0.64].map((x) => (
                <rect key={`${x}-${y}`} x={w * x} y={h * y} width={w * 0.12} height={h * 0.1} />
              )),
            )}
          </g>
        </g>
      );
    case "cloud":
      return (
        <g {...common}>
          <circle cx={w * 0.34} cy={h * 0.58} r={h * 0.2} />
          <circle cx={w * 0.54} cy={h * 0.46} r={h * 0.24} />
          <circle cx={w * 0.72} cy={h * 0.6} r={h * 0.18} />
          <rect x={w * 0.2} y={h * 0.56} width={w * 0.62} height={h * 0.22} />
        </g>
      );
    case "sun":
      return (
        <g>
          <circle cx={w / 2} cy={h / 2} r={w * 0.26} {...common} />
          <g stroke={style.stroke} strokeWidth={sw * 2} strokeLinecap="round">
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (Math.PI / 4) * i;
              return (
                <line
                  key={i}
                  x1={w / 2 + Math.cos(a) * w * 0.34}
                  y1={h / 2 + Math.sin(a) * h * 0.34}
                  x2={w / 2 + Math.cos(a) * w * 0.46}
                  y2={h / 2 + Math.sin(a) * h * 0.46}
                />
              );
            })}
          </g>
        </g>
      );
    case "mountain":
      return (
        <g>
          <polygon points={`${w * 0.06},${h * 0.9} ${w * 0.42},${h * 0.16} ${w * 0.78},${h * 0.9}`} {...common} />
          <polygon points={`${w * 0.42},${h * 0.16} ${w * 0.52},${h * 0.36} ${w * 0.32},${h * 0.36}`} fill="#ffffff" stroke="none" opacity="0.75" />
          <polygon points={`${w * 0.6},${h * 0.9} ${w * 0.82},${h * 0.42} ${w * 0.98},${h * 0.9}`} {...common} />
        </g>
      );
    case "flag":
      return (
        <g>
          <line x1={w * 0.2} y1={h * 0.06} x2={w * 0.2} y2={h * 0.94} stroke={style.stroke} strokeWidth={sw * 2.4} />
          <path d={`M${w * 0.22} ${h * 0.1} L${w * 0.86} ${h * 0.24} L${w * 0.22} ${h * 0.44} Z`} {...common} />
        </g>
      );
    case "boat":
      return (
        <g {...common}>
          <path d={`M${w * 0.1} ${h * 0.62} L${w * 0.9} ${h * 0.62} L${w * 0.72} ${h * 0.84} L${w * 0.28} ${h * 0.84} Z`} />
          <line x1={w * 0.5} y1={h * 0.14} x2={w * 0.5} y2={h * 0.6} stroke={style.stroke} strokeWidth={sw * 1.6} />
          <polygon points={`${w * 0.5},${h * 0.16} ${w * 0.5},${h * 0.56} ${w * 0.18},${h * 0.56}`} />
        </g>
      );
    case "plane":
      return (
        <path
          d={`M${w * 0.5} ${h * 0.04} L${w * 0.62} ${h * 0.46} L${w * 0.96} ${h * 0.6} L${w * 0.96} ${h * 0.7} L${w * 0.6} ${h * 0.62} L${w * 0.56} ${h * 0.86} L${w * 0.72} ${h * 0.92} L${w * 0.72} ${h * 0.96} L${w * 0.5} ${h * 0.9} L${w * 0.28} ${h * 0.96} L${w * 0.28} ${h * 0.92} L${w * 0.44} ${h * 0.86} L${w * 0.4} ${h * 0.62} L${w * 0.04} ${h * 0.7} L${w * 0.04} ${h * 0.6} L${w * 0.38} ${h * 0.46} Z`}
          {...common}
        />
      );
    case "anchor":
      return (
        <g fill="none" stroke={style.stroke} strokeWidth={sw * 2} strokeLinecap="round">
          <circle cx={w / 2} cy={h * 0.22} r={w * 0.1} />
          <line x1={w / 2} y1={h * 0.32} x2={w / 2} y2={h * 0.86} />
          <line x1={w * 0.24} y1={h * 0.44} x2={w * 0.76} y2={h * 0.44} />
          <path d={`M${w * 0.14} ${h * 0.62} Q${w / 2} ${h * 0.98} ${w * 0.86} ${h * 0.62}`} />
        </g>
      );
    case "drop":
      // Goutte : pointe en haut, partie basse parfaitement arrondie.
      return (
        <path
          d={`M${w * 0.5} ${h * 0.05} C ${w * 0.64} ${h * 0.26}, ${w * 0.8} ${h * 0.42}, ${w * 0.8} ${h * 0.62} A ${w * 0.3} ${h * 0.3} 0 1 1 ${w * 0.2} ${h * 0.62} C ${w * 0.2} ${h * 0.42}, ${w * 0.36} ${h * 0.26}, ${w * 0.5} ${h * 0.05} Z`}
          {...common}
        />
      );
    case "leaf":
      return (
        <g>
          <path d={`M${w * 0.12} ${h * 0.88} Q${w * 0.12} ${h * 0.12} ${w * 0.9} ${h * 0.12} Q${w * 0.9} ${h * 0.88} ${w * 0.12} ${h * 0.88} Z`} {...common} />
          <line x1={w * 0.18} y1={h * 0.82} x2={w * 0.78} y2={h * 0.22} stroke={style.stroke} strokeWidth={sw} />
        </g>
      );
    default:
      return <rect width={w} height={h} rx={4} {...common} />;
  }
}