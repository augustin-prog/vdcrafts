import { formatNumber, parseNumber } from "@/lib/editor/dataModel";
import { cellFontSize, cellKey, ensureTable, footerRows, mergeMap, tableCols } from "@/lib/editor/tableModel";

function displayValue(value, format, decimals) {
  if (format === "text") return String(value ?? "");
  const numeric = parseNumber(value).value;
  if (numeric === null) return String(value ?? "");
  const text = formatNumber(numeric, { decimals, trim: true });
  return format === "percent" ? `${text} %` : text;
}

export default function TableFigure({ table: raw, w, h, style = {} }) {
  const table = ensureTable(raw);
  const cols = tableCols(table);
  const footer = footerRows(table);
  const rowCount = table.rows.length + footer.length;
  const rowH = h / Math.max(rowCount, 1);

  const weights = Array.from({ length: cols }, (_, i) => Math.max(0.25, Number(table.widths[i]) || 1));
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const colW = weights.map((weight) => (weight / totalWeight) * w);
  const colX = [];
  let cursor = 0;
  colW.forEach((width) => {
    colX.push(cursor);
    cursor += width;
  });

  const { origin, covered } = mergeMap(table);
  const border = table.borderColor || style.stroke || "#dbe3ee";
  const ink = style.textColor || "#0b1b33";
  const fontSize = table.fontSize || Math.max(8, Math.min(16, rowH * 0.4));
  const padding = Math.max(4, Math.min(12, colW[0] * 0.08 || 8));
  const decimals = table.decimals ?? 1;

  const cellText = (row, col) => displayValue(row[col], table.formats[col] || "text", decimals);
  const alignment = (col, isHeader) => {
    if (table.aligns[col]) return table.aligns[col];
    if (isHeader) return "left";
    const format = table.formats[col] || "text";
    return format === "text" ? "left" : "right";
  };
  const anchor = (align) => (align === "center" ? "middle" : align === "right" ? "end" : "start");
  const textX = (x, width, align) => (align === "center" ? x + width / 2 : align === "right" ? x + width - padding : x + padding);

  const spanWidth = (col, span) => colW.slice(col, col + span).reduce((a, b) => a + b, 0);

  return (
    <g>
      <rect width={w} height={h} fill={style.fill || "#ffffff"} />
      {table.rows.map((row, ri) => {
        const isHeader = table.header && ri === 0;
        return (
          <g key={`r${ri}`}>
            {Array.from({ length: cols }).map((_, ci) => {
              const key = cellKey(ri, ci);
              if (covered.has(key)) return null;
              const merge = origin.get(key);
              const cs = merge?.cs || 1;
              const rs = merge?.rs || 1;
              const x = colX[ci];
              const width = spanWidth(ci, cs);
              const height = rowH * rs;
              const align = alignment(ci, isHeader);
              const size = cellFontSize(table,ri,ci,fontSize);
              const fill = table.cellFills[key] || (isHeader ? table.headerFill : (table.stripe && ri % 2 === 1 ? "rgba(15,23,42,0.035)" : "transparent"));
              return (
                <g key={key}>
                  <rect x={x} y={ri * rowH} width={width} height={height} fill={fill} />
                  {table.borders !== false ? (
                    <rect
                      x={x}
                      y={ri * rowH}
                      width={width}
                      height={height}
                      fill="none"
                      stroke={border}
                      strokeWidth="1"
                    />
                  ) : null}
                  <text
                    x={textX(x, width, align)}
                    y={ri * rowH + height / 2 + size * 0.34}
                    textAnchor={anchor(align)}
                    fontSize={size}
                    fontWeight={isHeader ? "700" : "500"}
                    fill={isHeader && table.headerTextColor ? table.headerTextColor : ink}
                    fontFamily={table.fontFamily || style.fontFamily || "Manrope, sans-serif"}
                  >
                    {cellText(row, ci)}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {footer.map((line, fi) => {
        const ri = table.rows.length + fi;
        return (
          <g key={`f${line.op}`}>
            {Array.from({ length: cols }).map((_, ci) => {
              const x = colX[ci];
              const value = ci === 0 ? line.label : line.values[ci];
              const align = ci === 0 ? "left" : "right";
              return (
                <g key={`fc${ci}`}>
                  <rect x={x} y={ri * rowH} width={colW[ci]} height={rowH} fill="rgba(36,117,237,0.06)" />
                  {table.borders !== false ? (
                    <rect x={x} y={ri * rowH} width={colW[ci]} height={rowH} fill="none" stroke={border} strokeWidth="1" />
                  ) : null}
                  <text
                    x={textX(x, colW[ci], align)}
                    y={ri * rowH + rowH / 2 + fontSize * 0.34}
                    textAnchor={anchor(align)}
                    fontSize={fontSize}
                    fontWeight="700"
                    fill={ink}
                    fontFamily={table.fontFamily || style.fontFamily || "Manrope, sans-serif"}
                  >
                    {typeof value === "number" ? formatNumber(value, { decimals, trim: true }) : value}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}