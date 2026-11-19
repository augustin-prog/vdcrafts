function starPoints(w, h, points = 5, inner = 0.44) {
  const cx = w / 2;
  const cy = h / 2;
  const rx = w / 2;
  const ry = h / 2;
  const list = [];
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (Math.PI / points) * i - Math.PI / 2;
    const k = i % 2 === 0 ? 1 : inner;
    list.push(`${cx + Math.cos(angle) * rx * k},${cy + Math.sin(angle) * ry * k}`);
  }
  return list.join(" ");
}

export default function ShapeFigure({ kind, w, h, style }) {
  const sw = style.strokeWidth ?? 1.5;
  const fill = style.fill === "transparent" ? "none" : style.fill;
  const stroke = style.stroke === "transparent" ? "none" : style.stroke;
  const common = { fill, stroke, strokeWidth: sw };

  switch (kind) {
    case "circle":
      return <circle cx={w / 2} cy={h / 2} r={Math.max(1, Math.min(w, h) / 2 - sw / 2)} {...common} />;
    case "ring":
      return <circle cx={w / 2} cy={h / 2} r={Math.max(1, Math.min(w, h) / 2 - sw / 2)} {...common} fill="none" />;
    case "square":
      return <rect x={sw / 2} y={sw / 2} width={Math.max(1, w - sw)} height={Math.max(1, h - sw)} {...common} />;
    case "rect":
      return (
        <rect
          x={sw / 2}
          y={sw / 2}
          width={Math.max(1, w - sw)}
          height={Math.max(1, h - sw)}
          rx={style.radius || 0}
          {...common}
        />
      );
    case "ellipse":
      return (
        <ellipse
          cx={w / 2}
          cy={h / 2}
          rx={Math.max(1, w / 2 - sw / 2)}
          ry={Math.max(1, h / 2 - sw / 2)}
          {...common}
        />
      );
    case "triangle":
      return <polygon points={`${w / 2},${sw} ${w - sw},${h - sw} ${sw},${h - sw}`} {...common} />;
    case "diamond":
      return <polygon points={`${w / 2},${sw} ${w - sw},${h / 2} ${w / 2},${h - sw} ${sw},${h / 2}`} {...common} />;
    case "star":
      return <polygon points={starPoints(w, h)} {...common} />;
    case "point":
      return <circle cx={w / 2} cy={h / 2} r={Math.max(2, Math.min(w, h) / 4)} {...common} />;
    case "cross":
      return (
        <g stroke={stroke} strokeWidth={Math.max(sw, 2)} strokeLinecap="round">
          <line x1={w * 0.5} y1={h * 0.12} x2={w * 0.5} y2={h * 0.88} />
          <line x1={w * 0.12} y1={h * 0.5} x2={w * 0.88} y2={h * 0.5} />
        </g>
      );
    case "hexagon":
      return (
        <polygon
          points={`${w * 0.25},${sw} ${w * 0.75},${sw} ${w - sw},${h / 2} ${w * 0.75},${h - sw} ${w * 0.25},${h - sw} ${sw},${h / 2}`}
          {...common}
        />
      );
    case "parallelogram":
      return <polygon points={`${w * 0.22},${sw} ${w - sw},${sw} ${w * 0.78},${h - sw} ${sw},${h - sw}`} {...common} />;
    case "city":
      return (
        <g>
          <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - sw / 2} fill="none" stroke={stroke} strokeWidth={sw} />
          <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.3} fill={fill} stroke="none" />
        </g>
      );
    case "port":
      return (
        <g>
          <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - sw / 2} fill={fill} stroke={stroke} strokeWidth={sw} />
          <g stroke={style.textColor || "#ffffff"} strokeWidth={Math.max(1.2, Math.min(w, h) * 0.07)} strokeLinecap="round">
            <line x1={w / 2} y1={h * 0.28} x2={w / 2} y2={h * 0.72} />
            <line x1={w * 0.32} y1={h * 0.42} x2={w * 0.68} y2={h * 0.42} />
            <path d={`M${w * 0.3} ${h * 0.58} Q ${w / 2} ${h * 0.82} ${w * 0.7} ${h * 0.58}`} fill="none" />
          </g>
        </g>
      );
    case "airport":
      return (
        <g>
          <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - sw / 2} fill={fill} stroke={stroke} strokeWidth={sw} />
          <path
            d={`M${w * 0.5} ${h * 0.22} L${w * 0.58} ${h * 0.52} L${w * 0.78} ${h * 0.6} L${w * 0.78} ${h * 0.66} L${w * 0.56} ${h * 0.62} L${w * 0.54} ${h * 0.76} L${w * 0.62} ${h * 0.8} L${w * 0.62} ${h * 0.84} L${w * 0.5} ${h * 0.8} L${w * 0.38} ${h * 0.84} L${w * 0.38} ${h * 0.8} L${w * 0.46} ${h * 0.76} L${w * 0.44} ${h * 0.62} L${w * 0.22} ${h * 0.66} L${w * 0.22} ${h * 0.6} L${w * 0.42} ${h * 0.52} Z`}
            fill={style.textColor || "#ffffff"}
          />
        </g>
      );
    case "industry":
      return (
        <g>
          <rect x={w * 0.08} y={h * 0.42} width={w * 0.84} height={h * 0.5} fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x={w * 0.2} y={h * 0.18} width={w * 0.12} height={h * 0.26} fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x={w * 0.44} y={h * 0.08} width={w * 0.12} height={h * 0.36} fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x={w * 0.68} y={h * 0.26} width={w * 0.12} height={h * 0.18} fill={fill} stroke={stroke} strokeWidth={sw} />
        </g>
      );
    case "military":
      return (
        <g>
          <polygon points={starPoints(w, h, 5, 0.4)} fill={fill} stroke={stroke} strokeWidth={sw} />
          <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.12} fill={style.textColor || "#ffffff"} />
        </g>
      );
    default:
      return <rect width={w} height={h} rx={style.radius || 0} {...common} />;
  }
}