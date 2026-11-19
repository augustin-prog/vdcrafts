export default function ChartFigure({ chart, w, h, style }) {
  const data = chart.data || [];
  const pad = { top: 46, right: 24, bottom: 46, left: 56 };
  const plotW = Math.max(10, w - pad.left - pad.right);
  const plotH = Math.max(10, h - pad.top - pad.bottom);
  const max = Math.max(...data.map((d) => Math.abs(d.value)), 1);
  const axis = style.stroke || "#8a97a8";
  const ink = style.textColor || "#0b1b33";
  const fontSize = Math.max(9, Math.min(15, w / 46));
  const color = chart.color || style.fill || "#1d4ed8";

  const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => (
    <g key={t}>
      <line
        x1={pad.left}
        x2={pad.left + plotW}
        y1={pad.top + plotH * t}
        y2={pad.top + plotH * t}
        stroke={axis}
        strokeOpacity="0.18"
        strokeWidth="1"
      />
      <text
        x={pad.left - 8}
        y={pad.top + plotH * t + fontSize * 0.35}
        textAnchor="end"
        fontSize={fontSize * 0.8}
        fill={ink}
        fillOpacity="0.6"
        fontFamily="Manrope, sans-serif"
      >
        {Math.round(max * (1 - t))}
      </text>
    </g>
  ));

  let body = null;

  if (chart.kind === "pie") {
    const total = data.reduce((s, d) => s + Math.abs(d.value), 0) || 1;
    const cx = w / 2;
    const cy = h / 2 + 8;
    const r = Math.min(w, h) * 0.3;
    let start = -Math.PI / 2;
    const palette = ["#1d4ed8", "#0e9f8a", "#e8863c", "#6b4fa0", "#c8433f", "#f2c14e", "#2f8f4e", "#5b8def"];
    body = (
      <g>
        {data.map((d, i) => {
          const angle = (Math.abs(d.value) / total) * Math.PI * 2;
          const end = start + angle;
          const x1 = cx + Math.cos(start) * r;
          const y1 = cy + Math.sin(start) * r;
          const x2 = cx + Math.cos(end) * r;
          const y2 = cy + Math.sin(end) * r;
          const large = angle > Math.PI ? 1 : 0;
          const slice = `M${cx} ${cy}L${x1} ${y1}A${r} ${r} 0 ${large} 1 ${x2} ${y2}Z`;
          start = end;
          return <path key={d.label + i} d={slice} fill={palette[i % palette.length]} stroke="#ffffff" strokeWidth="2" />;
        })}
        {data.map((d, i) => {
          const ly = pad.top + i * (fontSize * 1.6);
          return (
            <g key={`legend-${d.label}-${i}`}>
              <rect x={w - 130} y={ly - fontSize * 0.7} width={fontSize * 0.8} height={fontSize * 0.8} fill={palette[i % palette.length]} />
              <text x={w - 120} y={ly} fontSize={fontSize * 0.8} fill={ink} fontFamily="Manrope, sans-serif">
                {d.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  } else if (chart.kind === "line" || chart.kind === "scatter") {
    const stepX = data.length > 1 ? plotW / (data.length - 1) : plotW;
    const points = data.map((d, i) => ({
      x: pad.left + i * stepX,
      y: pad.top + plotH - (Math.abs(d.value) / max) * plotH,
      label: d.label,
    }));
    body = (
      <g>
        {grid}
        {chart.kind === "line" && (
          <polyline
            points={points.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={color}
            strokeWidth={Math.max(2, w / 240)}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {points.map((p, i) => (
          <g key={p.label + i}>
            <circle cx={p.x} cy={p.y} r={chart.kind === "scatter" ? Math.max(3, w / 90) : Math.max(2.5, w / 140)} fill={chart.kind === "scatter" ? color : "#ffffff"} stroke={color} strokeWidth="2" />
            <text x={p.x} y={pad.top + plotH + fontSize * 1.6} textAnchor="middle" fontSize={fontSize * 0.8} fill={ink} fillOpacity="0.75" fontFamily="Manrope, sans-serif">
              {p.label}
            </text>
          </g>
        ))}
      </g>
    );
  } else {
    const barGap = plotW / Math.max(data.length, 1);
    const barW = Math.min(barGap * 0.62, 90);
    body = (
      <g>
        {grid}
        {data.map((d, i) => {
          const barH = (Math.abs(d.value) / max) * plotH;
          const x = pad.left + i * barGap + (barGap - barW) / 2;
          const y = pad.top + plotH - barH;
          return (
            <g key={d.label + i}>
              <rect x={x} y={y} width={barW} height={Math.max(barH, 1)} fill={color} rx={2} />
              <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize={fontSize * 0.78} fill={ink} fillOpacity="0.75" fontFamily="Manrope, sans-serif">
                {d.value}
              </text>
              <text x={x + barW / 2} y={pad.top + plotH + fontSize * 1.6} textAnchor="middle" fontSize={fontSize * 0.8} fill={ink} fillOpacity="0.75" fontFamily="Manrope, sans-serif">
                {d.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  }

  return (
    <g>
      {chart.title ? (
        <text x={w / 2} y={fontSize * 1.7} textAnchor="middle" fontSize={fontSize * 1.15} fontWeight="700" fill={ink} fontFamily="Manrope, sans-serif">
          {chart.title}
        </text>
      ) : null}
      {chart.kind !== "pie" && (
        <g stroke={axis} strokeWidth="1.4">
          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + plotH} />
          <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} />
        </g>
      )}
      {body}
      {chart.xLabel ? (
        <text x={pad.left + plotW / 2} y={h - 10} textAnchor="middle" fontSize={fontSize * 0.82} fill={ink} fillOpacity="0.65" fontFamily="Manrope, sans-serif">
          {chart.xLabel}
        </text>
      ) : null}
      {chart.yLabel ? (
        <text
          x={-pad.top - plotH / 2}
          y={14}
          transform="rotate(-90)"
          textAnchor="middle"
          fontSize={fontSize * 0.82}
          fill={ink}
          fillOpacity="0.65"
          fontFamily="Manrope, sans-serif"
        >
          {chart.yLabel}
        </text>
      ) : null}
    </g>
  );
}