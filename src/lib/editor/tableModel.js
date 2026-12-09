import { columnStats, parseNumber } from "./dataModel";

export const FOOTER_OPS = [
  { value: "sum", fr: "Somme", en: "Sum" },
  { value: "avg", fr: "Moyenne", en: "Average" },
  { value: "min", fr: "Minimum", en: "Minimum" },
  { value: "max", fr: "Maximum", en: "Maximum" },
  { value: "pct", fr: "Part du total (%)", en: "Share of total (%)" },
];

export const CELL_FORMATS = [
  { value: "text", fr: "Texte", en: "Text" },
  { value: "number", fr: "Nombre", en: "Number" },
  { value: "percent", fr: "Pourcentage", en: "Percentage" },
];

const DEFAULT_ROWS = [
  ["Colonne A", "Colonne B"],
  ["", ""],
];

/** Complète un tableau ancien ou partiel sans perdre ses données. */
export function ensureTable(table = {}) {
  const rows =
    Array.isArray(table.rows) && table.rows.length
      ? table.rows.map((row) => (Array.isArray(row) ? [...row] : [String(row ?? "")]))
      : DEFAULT_ROWS.map((row) => [...row]);
  return {
    header: table.header !== false,
    borders: table.borders !== false,
    stripe: table.stripe !== false,
    headerFill: table.headerFill || "rgba(36,117,237,0.10)",
    headerTextColor: table.headerTextColor || "",
    borderColor: table.borderColor || "",
    fontSize: table.fontSize || 0,
    fontFamily: table.fontFamily || "",
    decimals: table.decimals ?? 1,
    aligns: Array.isArray(table.aligns) ? table.aligns : [],
    widths: Array.isArray(table.widths) ? table.widths : [],
    formats: Array.isArray(table.formats) ? table.formats : [],
    cellFills: table.cellFills && typeof table.cellFills === "object" ? table.cellFills : {},
    cellFontSizes: table.cellFontSizes && typeof table.cellFontSizes === "object" && !Array.isArray(table.cellFontSizes) ? table.cellFontSizes : {},
    merges: Array.isArray(table.merges) ? table.merges : [],
    footer: Array.isArray(table.footer) ? table.footer : [],
    rows,
  };
}

export function tableCols(table) {
  const rows = table.rows || [];
  const merged = (table.merges || []).reduce((max, m) => Math.max(max, (m.c || 0) + (m.cs || 1)), 0);
  return Math.max(1, merged, ...rows.map((row) => row.length));
}

export function cellKey(row, col) {
  return `${row},${col}`;
}

/** Positions couvertes par une fusion, origine comprise. */
export function mergeMap(table) {
  const origin = new Map();
  const covered = new Map();
  (table.merges || []).forEach((m) => {
    const rs = Math.max(1, m.rs || 1);
    const cs = Math.max(1, m.cs || 1);
    origin.set(cellKey(m.r, m.c), { ...m, rs, cs });
    for (let r = m.r; r < m.r + rs; r += 1) {
      for (let c = m.c; c < m.c + cs; c += 1) {
        if (r === m.r && c === m.c) continue;
        covered.set(cellKey(r, c), { ...m, rs, cs });
      }
    }
  });
  return { origin, covered };
}

export function setCell(table, row, col, value) {
  const rows = table.rows.map((r) => [...r]);
  while (rows.length <= row) rows.push([]);
  while (rows[row].length <= col) rows[row].push("");
  rows[row][col] = value;
  return { ...table, rows };
}

export function cellFontSize(table, row, col, fallback) {
  const size = Number(table.cellFontSizes?.[cellKey(row,col)]);
  return Number.isFinite(size) && size >= 6 ? Math.min(72,size) : fallback;
}

export function setCellFontSize(table,row,col,value) {
  const sizes = {...table.cellFontSizes};
  const key = cellKey(row,col);
  if(value === null) delete sizes[key];
  else if(Number.isFinite(value)) sizes[key] = Math.max(6,Math.min(72,value));
  return {...table,cellFontSizes:sizes};
}

// Les personnalisations suivent les cellules lorsqu'une ligne ou colonne change de place.
function remapCellStyles(table, map) {
  const result = {};
  for(const field of ["cellFills","cellFontSizes"]) {
    const next = {};
    for(const [key,value] of Object.entries(table[field] || {})) {
      const match = /^(\d+),(\d+)$/.exec(key);
      if(!match) continue;
      const coords = map(Number(match[1]),Number(match[2]));
      if(coords) next[cellKey(...coords)] = value;
    }
    result[field] = next;
  }
  return result;
}

export function addRow(table) {
  const cols = tableCols(table);
  return { ...table, rows: [...table.rows, Array.from({ length: cols }, () => "")] };
}

export function addColumn(table) {
  return { ...table, rows: table.rows.map((row) => [...row, ""]) };
}

export function removeRow(table, index) {
  if (table.rows.length <= 1) return table;
  return {
    ...table,
    rows: table.rows.filter((_, i) => i !== index),
    ...remapCellStyles(table,(r,c)=>r===index?null:[r>index?r-1:r,c]),
    merges: table.merges.filter((m) => m.r !== index).map((m) => (m.r > index ? { ...m, r: m.r - 1 } : m)),
  };
}

export function removeColumn(table, index) {
  const cols = tableCols(table);
  if (cols <= 1) return table;
  return {
    ...table,
    rows: table.rows.map((row) => row.filter((_, i) => i !== index)),
    ...remapCellStyles(table,(r,c)=>c===index?null:[r,c>index?c-1:c]),
    merges: table.merges.filter((m) => m.c !== index).map((m) => (m.c > index ? { ...m, c: m.c - 1 } : m)),
  };
}

export function mergeRight(table, row, col) {
  const cols = tableCols(table);
  if (col >= cols - 1) return table;
  const existing = table.merges.find((m) => m.r === row && m.c === col);
  if (existing) {
    return { ...table, merges: table.merges.map((m) => (m === existing ? { ...m, cs: (m.cs || 1) + 1 } : m)) };
  }
  return { ...table, merges: [...table.merges, { r: row, c: col, rs: 1, cs: 2 }] };
}

export function mergeDown(table, row, col) {
  if (row >= table.rows.length - 1) return table;
  const existing = table.merges.find((m) => m.r === row && m.c === col);
  if (existing) {
    return { ...table, merges: table.merges.map((m) => (m === existing ? { ...m, rs: (m.rs || 1) + 1 } : m)) };
  }
  return { ...table, merges: [...table.merges, { r: row, c: col, rs: 2, cs: 1 }] };
}

export function unmerge(table, row, col) {
  return {
    ...table,
    merges: table.merges.filter(
      (m) => !(row >= m.r && row < m.r + (m.rs || 1) && col >= m.c && col < m.c + (m.cs || 1)),
    ),
  };
}

export function sortRows(table, col, direction = "asc") {
  const body = table.rows.map((row, index) => ({ row, index }));
  const header = table.header !== false ? body.slice(0, 1) : [];
  const rest = table.header !== false ? body.slice(1) : body;
  const factor = direction === "desc" ? -1 : 1;
  rest.sort((a, b) => {
    const va = parseNumber(a.row[col]).value;
    const vb = parseNumber(b.row[col]).value;
    if (va !== null && vb !== null) return (va - vb) * factor;
    if (va !== null) return -1;
    if (vb !== null) return 1;
    return String(a.row[col] ?? "").localeCompare(String(b.row[col] ?? ""), "fr") * factor;
  });
  const sorted = [...header,...rest];
  const positions = new Map(sorted.map((item,index)=>[item.index,index]));
  return {...table,rows:sorted.map(item=>item.row),...remapCellStyles(table,(r,c)=>positions.has(r)?[positions.get(r),c]:null)};
}

/** Lignes de calcul affichées sous le tableau. */
export function footerRows(table) {
  const ops = table.footer || [];
  if (!ops.length) return [];
  const cols = tableCols(table);
  const body = table.header !== false ? table.rows.slice(1) : table.rows;
  const perColumn = Array.from({ length: cols }, (_, c) => columnStats(body.map((row) => row[c])));
  const grandTotal = perColumn.reduce((sum, stats) => sum + (stats.sum || 0), 0);
  return ops.map((op) => {
    const meta = FOOTER_OPS.find((o) => o.value === op);
    const values = perColumn.map((stats, c) => {
      if (c === 0) return "";
      if (op === "pct") {
        if (!stats.sum || !grandTotal) return "";
        return `${Math.round((stats.sum / grandTotal) * 1000) / 10} %`;
      }
      const raw = stats[op];
      return raw === null || raw === undefined ? "" : raw;
    });
    return { op, label: meta?.fr || op, values };
  });
}

export function tableFromMatrix(matrix = []) {
  const rows = matrix.filter((row) => row.some((cell) => String(cell ?? "").trim() !== ""));
  if (!rows.length) return null;
  return { header: true, rows };
}