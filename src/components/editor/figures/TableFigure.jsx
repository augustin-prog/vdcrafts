export default function TableFigure({ table, w, h, style }) {
  const rows = table.rows || [];
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const ink = style.textColor || "#0b1b33";
  const cellW = w / cols;
  const cellH = h / Math.max(rows.length, 1);
  const fontSize = Math.max(9, Math.min(16, cellW / 8));
  const border = style.stroke || "#dbe3ee";

  return (
    <g>
      <rect width={w} height={h} fill={style.fill || "#ffffff"} />
      {rows.map((row, ri) => (
        <g key={ri}>
          {Array.from({ length: cols }).map((_, ci) => (
            <g key={ci}>
              <rect
                x={ci * cellW}
                y={ri * cellH}
                width={cellW}
                height={cellH}
                fill={table.header && ri === 0 ? "rgba(29,78,216,0.08)" : "transparent"}
                stroke={border}
                strokeWidth="1"
              />
              <text
                x={ci * cellW + 10}
                y={ri * cellH + cellH / 2 + fontSize * 0.35}
                fontSize={fontSize}
                fontWeight={table.header && ri === 0 ? "700" : "500"}
                fill={ink}
                fontFamily="Manrope, sans-serif"
              >
                {row[ci] ?? ""}
              </text>
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}