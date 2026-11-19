export default function TimelineFigure({ timeline, w, h, style }) {
  const events = timeline.events || [];
  const ink = style.textColor || "#0b1b33";
  const line = style.stroke || "#1d4ed8";
  const fontSize = Math.max(9, Math.min(16, w / 52));
  const y = h * 0.48;
  const pad = 40;
  const usable = Math.max(10, w - pad * 2);
  const step = events.length > 1 ? usable / (events.length - 1) : 0;

  return (
    <g>
      {timeline.title ? (
        <text x={pad} y={fontSize * 1.4} fontSize={fontSize * 1.1} fontWeight="800" fill={ink} fontFamily="Manrope, sans-serif">
          {timeline.title}
        </text>
      ) : null}
      <line x1={pad} y1={y} x2={w - pad} y2={y} stroke={line} strokeWidth={Math.max(1.5, w / 500)} />
      <polygon points={`${w - pad + 10},${y} ${w - pad},${y - 6} ${w - pad},${y + 6}`} fill={line} />
      {events.map((ev, i) => {
        const x = pad + i * step;
        const above = i % 2 === 0;
        return (
          <g key={ev.id || i}>
            <circle cx={x} cy={y} r={Math.max(4, w / 160)} fill="#ffffff" stroke={line} strokeWidth={Math.max(2, w / 400)} />
            <line x1={x} y1={y} x2={x} y2={above ? y - h * 0.18 : y + h * 0.18} stroke={line} strokeOpacity="0.35" strokeWidth="1.2" />
            <text
              x={x}
              y={above ? y - h * 0.24 : y + h * 0.26}
              textAnchor="middle"
              fontSize={fontSize * 1.05}
              fontWeight="800"
              fill={ink}
              fontFamily="Manrope, sans-serif"
            >
              {ev.year}
            </text>
            <text
              x={x}
              y={above ? y - h * 0.1 : y + h * 0.4}
              textAnchor="middle"
              fontSize={fontSize * 0.85}
              fill={ink}
              fillOpacity="0.7"
              fontFamily="Manrope, sans-serif"
            >
              {ev.label}
            </text>
          </g>
        );
      })}
    </g>
  );
}