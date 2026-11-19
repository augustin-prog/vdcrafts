function Swatch({ shape, color, size }) {
  const s = size;
  switch (shape) {
    case "circle":
      return <circle cx={s / 2} cy={s / 2} r={s * 0.38} fill={color} />;
    case "ring":
      return <circle cx={s / 2} cy={s / 2} r={s * 0.34} fill="none" stroke={color} strokeWidth={s * 0.14} />;
    case "triangle":
      return <polygon points={`${s / 2},${s * 0.12} ${s * 0.9},${s * 0.86} ${s * 0.1},${s * 0.86}`} fill={color} />;
    case "line":
      return <line x1={0} y1={s / 2} x2={s} y2={s / 2} stroke={color} strokeWidth={Math.max(2, s * 0.16)} />;
    case "dash":
      return <line x1={0} y1={s / 2} x2={s} y2={s / 2} stroke={color} strokeWidth={Math.max(2, s * 0.14)} strokeDasharray="5 4" />;
    case "arrow":
      return (
        <g>
          <line x1={0} y1={s / 2} x2={s * 0.8} y2={s / 2} stroke={color} strokeWidth={Math.max(2, s * 0.14)} />
          <polygon points={`${s},${s / 2} ${s * 0.7},${s * 0.2} ${s * 0.7},${s * 0.8}`} fill={color} />
        </g>
      );
    case "hatch":
      return (
        <g>
          <rect width={s} height={s} fill={color} fillOpacity="0.2" />
          <line x1={0} y1={s} x2={s} y2={0} stroke={color} strokeWidth="2" />
          <line x1={0} y1={s * 0.5} x2={s * 0.5} y2={0} stroke={color} strokeWidth="2" />
        </g>
      );
    default:
      return <rect width={s} height={s} fill={color} />;
  }
}

export default function LegendFigure({ legend, w, h, style }) {
  const items = legend.items || [];
  const ink = style.textColor || "#0b1b33";
  const fontSize = Math.max(10, Math.min(17, w / 18));
  const rowH = fontSize * 2.05;
  const startY = (legend.title ? fontSize * 2.4 : fontSize * 1.2) + 8;
  const swatch = fontSize * 1.05;

  return (
    <g>
      {legend.title ? (
        <text x={16} y={fontSize * 1.5} fontSize={fontSize * 1.15} fontWeight="800" fill={ink} fontFamily="Manrope, sans-serif">
          {legend.title}
        </text>
      ) : null}
      {items.map((item, i) => {
        const y = startY + i * rowH;
        return (
          <g key={item.id || i}>
            <g transform={`translate(16 ${y})`}>
              <Swatch shape={item.shape} color={item.color} size={swatch} />
            </g>
            <text
              x={16 + swatch + 10}
              y={y + swatch * 0.8}
              fontSize={fontSize}
              fill={ink}
              fontFamily="Manrope, sans-serif"
              fontWeight="500"
            >
              {item.label}
            </text>
          </g>
        );
      })}
      {!items.length ? (
        <text x={16} y={startY} fontSize={fontSize * 0.9} fill={ink} fillOpacity="0.5" fontFamily="Manrope, sans-serif">
          Ajoutez des éléments de légende
        </text>
      ) : null}
    </g>
  );
}