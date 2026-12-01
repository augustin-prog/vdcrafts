import { useMemo, useRef, useState } from "react";
import { formatMeasure, niceStep, solveGeometry } from "@/lib/editor/geometry";
import { sampleFunction } from "@/lib/editor/expression";

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function arrowHead(x, y, dx, dy, color, size = 8) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const p1 = { x: x - ux * size + uy * size * 0.45, y: y - uy * size - ux * size * 0.45 };
  const p2 = { x: x - ux * size - uy * size * 0.45, y: y - uy * size + ux * size * 0.45 };
  return <polygon points={`${x},${y} ${p1.x},${p1.y} ${p2.x},${p2.y}`} fill={color} />;
}

/** Coupe une droite (point + direction) aux limites de la fenêtre. */
function clipLine(a, dir, geo) {
  const ts = [];
  if (Math.abs(dir.x) > 1e-9) {
    ts.push((geo.xMin - a.x) / dir.x, (geo.xMax - a.x) / dir.x);
  }
  if (Math.abs(dir.y) > 1e-9) {
    ts.push((geo.yMin - a.y) / dir.y, (geo.yMax - a.y) / dir.y);
  }
  const inside = ts
    .map((t) => ({ t, x: a.x + dir.x * t, y: a.y + dir.y * t }))
    .filter(
      (p) =>
        p.x >= geo.xMin - 1e-6 && p.x <= geo.xMax + 1e-6 && p.y >= geo.yMin - 1e-6 && p.y <= geo.yMax + 1e-6,
    );
  if (inside.length < 2) return null;
  inside.sort((p, q) => p.t - q.t);
  return [inside[0], inside[inside.length - 1]];
}

/**
 * Construction de géométrie dynamique.
 * Les points libres se déplacent au glisser ; tous les objets dépendants
 * (milieux, intersections, symétries, cercles, polygones…) sont recalculés.
 */
export default function GeometryFigure({ el, w, h, style = {}, api }) {
  const geometry = el?.geometry || {};
  const [drag, setDrag] = useState(null);
  const frameRef = useRef(null);

  const draft = useMemo(() => {
    if (!drag) return geometry;
    const source = geometry.points || [];
    return {
      ...geometry,
      points: source.map((p) => (p.id === drag.id ? { ...p, x: drag.x, y: drag.y } : p)),
    };
  }, [geometry, drag]);

  const solved = useMemo(() => solveGeometry(draft), [draft]);
  const geo = solved.geometry;

  const spanX = Math.max(1e-6, geo.xMax - geo.xMin);
  const spanY = Math.max(1e-6, geo.yMax - geo.yMin);
  const scale = Math.max(1e-6, Math.min(w / spanX, h / spanY));
  const offsetX = (w - spanX * scale) / 2;
  const offsetY = (h - spanY * scale) / 2;

  const toX = (x) => offsetX + (x - geo.xMin) * scale;
  const toY = (y) => offsetY + (geo.yMax - y) * scale;
  const fromX = (value) => geo.xMin + (value - offsetX) / scale;
  const fromY = (value) => geo.yMax - (value - offsetY) / scale;

  const ink = style.stroke && style.stroke !== "transparent" ? style.stroke : "#17243C";
  const accent = style.accent || "#2475ED";
  const soft = style.fill && style.fill !== "transparent" ? style.fill : "#2475ED";
  const font = style.fontFamily || "Inter, sans-serif";
  const fs = clamp(Math.min(w, h) / 32, 8.5, 14);

  const gridX = niceStep(spanX, Math.max(4, Math.round(w / 70)));
  const gridY = niceStep(spanY, Math.max(3, Math.round(h / 70)));

  const snapValue = (value) => {
    const step = Number(geo.snap) || 0;
    if (step <= 0) return Math.round(value * 1000) / 1000;
    return Math.round(value / step) * step;
  };

  const pointerToMath = (event) => {
    const node = frameRef.current;
    if (!node || typeof node.getScreenCTM !== "function") return null;
    const matrix = node.getScreenCTM();
    if (!matrix) return null;
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: fromX(local.x), y: fromY(local.y) };
  };

  const startDrag = (event, point) => {
    if (!api?.editable || point.kind !== "free") return;
    event.stopPropagation();
    const start = pointerToMath(event);
    if (!start) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag({
      id: point.id,
      dx: point.x - start.x,
      dy: point.y - start.y,
      x: point.x,
      y: point.y,
      pointerId: event.pointerId,
    });
  };

  const handleMove = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const position = pointerToMath(event);
    if (!position) return;
    setDrag((current) =>
      current ? { ...current, x: snapValue(position.x + current.dx), y: snapValue(position.y + current.dy) } : current,
    );
  };

  const handleUp = () => {
    if (!drag) return;
    const source = geometry.points || geo.points || [];
    api?.onChange?.({
      ...geometry,
      points: source.map((p) => (p.id === drag.id ? { ...p, x: drag.x, y: drag.y } : p)),
    });
    setDrag(null);
  };

  /* --------------------------------- grille -------------------------------- */

  const gridLines = [];
  if (geo.grid) {
    for (let x = Math.ceil(geo.xMin / gridX) * gridX; x <= geo.xMax + 1e-9; x += gridX) {
      gridLines.push(<line key={`gx${x}`} x1={toX(x)} y1={0} x2={toX(x)} y2={h} stroke={ink} strokeOpacity="0.12" />);
    }
    for (let y = Math.ceil(geo.yMin / gridY) * gridY; y <= geo.yMax + 1e-9; y += gridY) {
      gridLines.push(<line key={`gy${y}`} x1={0} y1={toY(y)} x2={w} y2={toY(y)} stroke={ink} strokeOpacity="0.12" />);
    }
  }

  const axisY = toY(0);
  const axisX = toX(0);
  const showAxisX = geo.axes && axisY >= 0 && axisY <= h;
  const showAxisY = geo.axes && axisX >= 0 && axisX <= w;

  const graduations = [];
  if (geo.graduations) {
    for (let x = Math.ceil(geo.xMin / gridX) * gridX; x <= geo.xMax + 1e-9; x += gridX) {
      if (Math.abs(x) < 1e-9) continue;
      const gx = toX(x);
      graduations.push(
        <g key={`tx${x}`}>
          <line
            x1={gx}
            y1={showAxisX ? axisY - 3 : h - 6}
            x2={gx}
            y2={showAxisX ? axisY + 3 : h - 1}
            stroke={ink}
            strokeOpacity="0.55"
          />
          <text
            x={gx}
            y={(showAxisX ? axisY : h - 6) + fs * 1.15}
            textAnchor="middle"
            fontSize={fs * 0.72}
            fill={ink}
            fillOpacity="0.6"
            fontFamily={font}
          >
            {formatMeasure(x, 1)}
          </text>
        </g>,
      );
    }
    for (let y = Math.ceil(geo.yMin / gridY) * gridY; y <= geo.yMax + 1e-9; y += gridY) {
      if (Math.abs(y) < 1e-9) continue;
      const gy = toY(y);
      graduations.push(
        <g key={`ty${y}`}>
          <line
            x1={showAxisY ? axisX - 3 : 6}
            y1={gy}
            x2={showAxisY ? axisX + 3 : 1}
            y2={gy}
            stroke={ink}
            strokeOpacity="0.55"
          />
          <text
            x={(showAxisY ? axisX : 6) - fs * 0.4}
            y={gy + fs * 0.26}
            textAnchor="end"
            fontSize={fs * 0.72}
            fill={ink}
            fillOpacity="0.6"
            fontFamily={font}
          >
            {formatMeasure(y, 1)}
          </text>
        </g>,
      );
    }
  }

  /* --------------------------------- objets -------------------------------- */

  const renderObject = (obj) => {
    const color = obj.color || ink;
    const strokeWidth = 1.9;
    const label = obj.label ? (
      <text fontSize={fs * 0.78} fill={color} fillOpacity="0.85" fontFamily={font}>
        {obj.label}
      </text>
    ) : null;

    if (obj.kind === "segment" || obj.kind === "vector") {
      const x1 = toX(obj.a.x);
      const y1 = toY(obj.a.y);
      const x2 = toX(obj.b.x);
      const y2 = toY(obj.b.y);
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      return (
        <g key={obj.id}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          {obj.kind === "vector" ? arrowHead(x2, y2, x2 - x1, y2 - y1, color, fs * 0.9) : null}
          {geo.measures && obj.measure !== false ? (
            <g transform={`translate(${midX} ${midY})`}>
              <text
                y={-fs * 0.45}
                textAnchor="middle"
                fontSize={fs * 0.74}
                fill={color}
                fontFamily={font}
                stroke="#ffffff"
                strokeWidth={2.4}
                paintOrder="stroke"
              >
                {`${formatMeasure(obj.length)} ${geo.unit}`}
              </text>
            </g>
          ) : null}
          {label ? <g transform={`translate(${midX + 4} ${midY + fs})`}>{label}</g> : null}
        </g>
      );
    }

    if (obj.kind === "line" || obj.kind === "ray" || obj.kind === "parallel" || obj.kind === "perpendicular") {
      const span = clipLine(obj.a, obj.dir, geo);
      if (!span) return null;
      let start = span[0];
      let end = span[1];
      if (obj.kind === "ray") {
        const forward = (p) =>
          (p.x - obj.a.x) * obj.dir.x + (p.y - obj.a.y) * obj.dir.y >= 0;
        if (!forward(end)) return null;
        if (!forward(start)) start = { x: obj.a.x, y: obj.a.y };
      }
      const x1 = toX(start.x);
      const y1 = toY(start.y);
      const x2 = toX(end.x);
      const y2 = toY(end.y);
      return (
        <g key={obj.id}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          {obj.kind === "ray" ? arrowHead(x2, y2, x2 - x1, y2 - y1, color, fs * 0.85) : null}
          {label ? (
            <g transform={`translate(${x2 - fs * 2.2} ${y2 - fs * 0.6})`}>{label}</g>
          ) : null}
        </g>
      );
    }

    if (obj.kind === "circle") {
      return (
        <g key={obj.id}>
          <circle
            cx={toX(obj.center.x)}
            cy={toY(obj.center.y)}
            r={obj.radius * scale}
            fill={soft}
            fillOpacity="0.06"
            stroke={color}
            strokeWidth={strokeWidth}
          />
          {geo.measures ? (
            <text
              x={toX(obj.center.x)}
              y={toY(obj.center.y) - obj.radius * scale - fs * 0.4}
              textAnchor="middle"
              fontSize={fs * 0.74}
              fill={color}
              fontFamily={font}
              stroke="#ffffff"
              strokeWidth={2.2}
              paintOrder="stroke"
            >
              {`r = ${formatMeasure(obj.radius)} ${geo.unit}`}
            </text>
          ) : null}
          {label ? (
            <g transform={`translate(${toX(obj.center.x) + obj.radius * scale + 4} ${toY(obj.center.y)})`}>{label}</g>
          ) : null}
        </g>
      );
    }

    if (obj.kind === "polygon") {
      const points = obj.verts.map((v) => `${toX(v.x)},${toY(v.y)}`).join(" ");
      const centerX = obj.verts.reduce((sum, v) => sum + v.x, 0) / obj.verts.length;
      const centerY = obj.verts.reduce((sum, v) => sum + v.y, 0) / obj.verts.length;
      return (
        <g key={obj.id}>
          <polygon points={points} fill={soft} fillOpacity="0.1" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
          {geo.measures
            ? obj.verts.map((v, index) => {
                const prev = obj.verts[(index - 1 + obj.verts.length) % obj.verts.length];
                const next = obj.verts[(index + 1) % obj.verts.length];
                const v1 = { x: prev.x - v.x, y: prev.y - v.y };
                const v2 = { x: next.x - v.x, y: next.y - v.y };
                const n1 = Math.hypot(v1.x, v1.y) || 1;
                const n2 = Math.hypot(v2.x, v2.y) || 1;
                const cos = clamp((v1.x * v2.x + v1.y * v2.y) / (n1 * n2), -1, 1);
                const deg = (Math.acos(cos) * 180) / Math.PI;
                const toCenter = { x: centerX - v.x, y: centerY - v.y };
                const n = Math.hypot(toCenter.x, toCenter.y) || 1;
                const lx = toX(v.x + (toCenter.x / n) * 0.45);
                const ly = toY(v.y + (toCenter.y / n) * 0.45);
                return (
                  <text
                    key={`ang${index}`}
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    fontSize={fs * 0.68}
                    fill={color}
                    fillOpacity="0.85"
                    fontFamily={font}
                    stroke="#ffffff"
                    strokeWidth={2.2}
                    paintOrder="stroke"
                  >
                    {`${formatMeasure(deg, 1)}°`}
                  </text>
                );
              })
            : null}
        </g>
      );
    }

    if (obj.kind === "arc") {
      const startAngle = Math.atan2(obj.a.y - obj.center.y, obj.a.x - obj.center.x);
      const endAngle = Math.atan2(obj.b.y - obj.center.y, obj.b.x - obj.center.x);
      const steps = 48;
      const points = [];
      for (let i = 0; i <= steps; i += 1) {
        const angle = startAngle + ((endAngle - startAngle) * i) / steps;
        points.push(`${toX(obj.center.x + Math.cos(angle) * obj.radius)},${toY(obj.center.y + Math.sin(angle) * obj.radius)}`);
      }
      return (
        <polyline key={obj.id} points={points.join(" ")} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      );
    }

    if (obj.kind === "angle") {
      const v1 = { x: obj.a.x - obj.vertex.x, y: obj.a.y - obj.vertex.y };
      const v2 = { x: obj.b.x - obj.vertex.x, y: obj.b.y - obj.vertex.y };
      const a1 = Math.atan2(v1.y, v1.x);
      let a2 = Math.atan2(v2.y, v2.x);
      let sweep = a2 - a1;
      while (sweep <= -Math.PI) sweep += Math.PI * 2;
      while (sweep > Math.PI) sweep -= Math.PI * 2;
      const steps = 24;
      const points = [];
      for (let i = 0; i <= steps; i += 1) {
        const angle = a1 + (sweep * i) / steps;
        points.push(
          `${toX(obj.vertex.x + Math.cos(angle) * obj.radius)},${toY(obj.vertex.y + Math.sin(angle) * obj.radius)}`,
        );
      }
      const mid = a1 + sweep / 2;
      return (
        <g key={obj.id}>
          <polyline points={points.join(" ")} fill="none" stroke={accent} strokeWidth={1.6} />
          <text
            x={toX(obj.vertex.x + Math.cos(mid) * (obj.radius + 0.45))}
            y={toY(obj.vertex.y + Math.sin(mid) * (obj.radius + 0.45))}
            textAnchor="middle"
            fontSize={fs * 0.78}
            fill={accent}
            fontFamily={font}
            stroke="#ffffff"
            strokeWidth={2.4}
            paintOrder="stroke"
          >
            {`${formatMeasure(obj.angle, 1)}°`}
          </text>
        </g>
      );
    }

    if (obj.kind === "protractor") {
      const baseAngle = Math.atan2(obj.a.y - obj.center.y, obj.a.x - obj.center.x);
      const radius = obj.radius * scale;
      const cx = toX(obj.center.x);
      const cy = toY(obj.center.y);
      const ticks = [];
      for (let deg = 0; deg <= 180; deg += 5) {
        const angle = baseAngle + (deg * Math.PI) / 180;
        const inner = deg % 30 === 0 ? radius * 0.84 : radius * 0.92;
        ticks.push(
          <line
            key={`t${deg}`}
            x1={cx + Math.cos(angle) * inner}
            y1={cy - Math.sin(angle) * inner}
            x2={cx + Math.cos(angle) * radius}
            y2={cy - Math.sin(angle) * radius}
            stroke={accent}
            strokeOpacity="0.7"
            strokeWidth={1}
          />,
        );
        if (deg % 30 === 0) {
          ticks.push(
            <text
              key={`l${deg}`}
              x={cx + Math.cos(angle) * radius * 0.74}
              y={cy - Math.sin(angle) * radius * 0.74}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={fs * 0.66}
              fill={accent}
              fontFamily={font}
            >
              {deg}
            </text>,
          );
        }
      }
      return (
        <g key={obj.id}>
          <path
            d={`M${cx - radius} ${cy} A${radius} ${radius} 0 0 1 ${cx + radius} ${cy} Z`}
            fill={soft}
            fillOpacity="0.07"
            stroke={accent}
            strokeWidth={1.6}
          />
          {ticks}
        </g>
      );
    }

    return null;
  };

  /* --------------------------------- courbes -------------------------------- */

  const curves = (geo.curves || []).map((curve) => {
    const sampled = sampleFunction(curve.expr, geo.xMin, geo.xMax, 220);
    if (!sampled.ok) return null;
    // On coupe la courbe aux sauts verticaux (asymptotes) pour éviter les traits parasites.
    const segments = [];
    sampled.segments.forEach((segment) => {
      let current = [];
      segment.forEach((point) => {
        const sy = toY(clamp(point.y, geo.yMin - spanY * 4, geo.yMax + spanY * 4));
        if (current.length && Math.abs(sy - current[current.length - 1].y) > h * 1.4) {
          if (current.length > 1) segments.push(current);
          current = [];
        }
        current.push({ x: toX(point.x), y: sy });
      });
      if (current.length > 1) segments.push(current);
    });
    return (
      <g key={curve.id}>
        {segments.map((segment, index) => (
          <polyline
            key={index}
            points={segment.map((point) => `${point.x},${point.y}`).join(" ")}
            fill="none"
            stroke={curve.color || accent}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
      </g>
    );
  });

  /* ---------------------------------- points -------------------------------- */

  const points = solved.points.map((point) => {
    const cx = toX(point.x);
    const cy = toY(point.y);
    const draggable = Boolean(api?.editable) && point.kind === "free";
    const caption = geo.coords
      ? `${point.name} (${formatMeasure(point.x, 1)} ; ${formatMeasure(point.y, 1)})`
      : point.name;
    return (
      <g key={point.id}>
        {draggable ? (
          <circle
            cx={cx}
            cy={cy}
            r={Math.max(10, fs * 1.1)}
            fill="transparent"
            style={{ cursor: "grab" }}
            onPointerDown={(event) => startDrag(event, point)}
          />
        ) : null}
        <circle
          cx={cx}
          cy={cy}
          r={point.missing ? 2.5 : 3.6}
          fill={point.missing ? "#E4572E" : "#ffffff"}
          stroke={point.missing ? "#E4572E" : accent}
          strokeWidth={1.8}
          pointerEvents="none"
        />
        {geo.labels && !point.missing ? (
          <text
            x={cx + fs * 0.55}
            y={cy - fs * 0.55}
            fontSize={fs * 0.82}
            fontWeight="700"
            fill={ink}
            fontFamily={font}
            stroke="#ffffff"
            strokeWidth={2.4}
            paintOrder="stroke"
            pointerEvents="none"
          >
            {caption}
          </text>
        ) : null}
      </g>
    );
  });

  const warnings = solved.errors.slice(0, 2);

  return (
    <g ref={frameRef} onPointerMove={handleMove} onPointerUp={handleUp} onPointerCancel={handleUp}>
      {gridLines}
      {showAxisX ? (
        <g>
          <line x1={0} y1={axisY} x2={w} y2={axisY} stroke={ink} strokeOpacity="0.55" strokeWidth={1.3} />
          {arrowHead(w - 1, axisY, 1, 0, ink, fs * 0.8)}
        </g>
      ) : null}
      {showAxisY ? (
        <g>
          <line x1={axisX} y1={h} x2={axisX} y2={0} stroke={ink} strokeOpacity="0.55" strokeWidth={1.3} />
          {arrowHead(axisX, 1, 0, -1, ink, fs * 0.8)}
        </g>
      ) : null}
      {graduations}
      {curves}
      {solved.objects.map(renderObject)}
      {points}
      {warnings.length ? (
        <g>
          <rect x={4} y={h - fs * 1.6 * warnings.length - 8} width={Math.min(w - 8, 380)} height={fs * 1.6 * warnings.length + 6} rx={4} fill="#E4572E" fillOpacity="0.1" />
          {warnings.map((warning, index) => (
            <text
              key={index}
              x={10}
              y={h - fs * 1.6 * (warnings.length - index) + fs * 0.1}
              fontSize={fs * 0.72}
              fill="#B33A1E"
              fontFamily={font}
            >
              {warning}
            </text>
          ))}
        </g>
      ) : null}
    </g>
  );
}