export function linePath(points, curve = 0, zigzag = false) {
  if (!points || points.length < 2) return "";
  if (zigzag && points.length === 2) {
    const [a, b] = points;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const segs = 7;
    let d = `M${a.x} ${a.y}`;
    for (let i = 1; i <= segs; i += 1) {
      const t = i / segs;
      const amp = i % 2 === 0 ? 0 : 1;
      const px = a.x + dx * t + nx * amp * 12;
      const py = a.y + dy * t + ny * amp * 12;
      d += ` L${px} ${py}`;
    }
    return d;
  }
  if (curve > 0 && points.length === 2) {
    const [a, b] = points;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const cx = (a.x + b.x) / 2 + nx * len * curve * 0.6;
    const cy = (a.y + b.y) / 2 + ny * len * curve * 0.6;
    return `M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`;
  }
  if (points.length === 2) return `M${points[0].x} ${points[0].y}L${points[1].x} ${points[1].y}`;
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q${points[i].x} ${points[i].y} ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  d += ` L${last.x} ${last.y}`;
  return d;
}

export default function LineFigure({ el, markerStart, markerEnd, strokeColor, strokeWidth, dash }) {
  const d = linePath(el.points || [], el.curve || 0, el.zigzag);
  const isClosed = el.type === "draw" && el.closed;
  return (
    <path
      d={d}
      fill={isClosed ? el.style.fill : "none"}
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      strokeDasharray={dash || undefined}
      strokeLinecap="round"
      strokeLinejoin="round"
      markerStart={markerStart}
      markerEnd={markerEnd}
    />
  );
}