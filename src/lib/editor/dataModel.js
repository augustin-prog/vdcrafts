/**
 * Modèles de données partagés par les graphiques, les tableaux et les frises.
 * Aucun calcul ne passe par l'IA : tout est local et déterministe.
 */

export const SERIES_COLORS = [
  "#2475ED",
  "#12CBE8",
  "#28C98B",
  "#FACC35",
  "#8B5CF6",
  "#FB923C",
  "#EC65B4",
  "#1F3A63",
];

export const CHART_KINDS = [
  { value: "bar", fr: "Barres verticales", en: "Vertical bars" },
  { value: "bar-h", fr: "Barres horizontales", en: "Horizontal bars" },
  { value: "bar-grouped", fr: "Barres groupées", en: "Grouped bars" },
  { value: "bar-stacked", fr: "Barres empilées", en: "Stacked bars" },
  { value: "line", fr: "Courbes", en: "Lines" },
  { value: "area", fr: "Aires", en: "Areas" },
  { value: "pie", fr: "Secteurs", en: "Pie" },
  { value: "donut", fr: "Anneaux", en: "Donut" },
  { value: "histogram", fr: "Histogramme", en: "Histogram" },
  { value: "radar", fr: "Radar", en: "Radar" },
  { value: "scatter", fr: "Nuage de points", en: "Scatter" },
];

export const TIMELINE_UNITS = [
  { value: "auto", fr: "Automatique", en: "Automatic" },
  { value: "day", fr: "Jours", en: "Days" },
  { value: "year", fr: "Années", en: "Years" },
  { value: "century", fr: "Siècles", en: "Centuries" },
];

const EMPTY = { value: null, error: false };

/**
 * Lit un nombre saisi à la main : virgule ou point décimal, espaces et apostrophes
 * comme séparateurs de milliers, parenthèses négatives, signe pourcent toléré.
 * Renvoie { value, error } : value vaut null pour une cellule vide.
 */
export function parseNumber(raw) {
  if (raw === null || raw === undefined) return EMPTY;
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? { value: raw, error: false } : { value: null, error: true };
  }
  const text = String(raw).trim();
  if (!text) return EMPTY;
  if (/^[-–—/]+$/.test(text)) return EMPTY;
  const negative = /^\(.*\)$/.test(text);
  let clean = text
    .replace(/^\((.*)\)$/, "$1")
    .replace(/[\s\u00A0\u202F']/g, "")
    .replace(/%$/, "")
    .replace(/€$/, "");
  const lastComma = clean.lastIndexOf(",");
  const lastDot = clean.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) clean = clean.replace(/\./g, "").replace(",", ".");
    else clean = clean.replace(/,/g, "");
  } else if (lastComma > -1) {
    const parts = clean.split(",");
    const decimals = clean.length - lastComma - 1;
    const thousands = parts.length > 2 || (parts.length === 2 && decimals === 3 && clean.length > 5);
    clean = thousands ? clean.replace(/,/g, "") : clean.replace(",", ".");
  } else if (lastDot > -1) {
    const parts = clean.split(".");
    if (parts.length > 2) clean = clean.replace(/\./g, "");
  }
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(clean)) return { value: null, error: true };
  const value = Number(clean);
  if (!Number.isFinite(value)) return { value: null, error: true };
  return { value: negative ? -value : value, error: false };
}

export function formatNumber(value, options = {}) {
  const { decimals = 0, decimalSep = ",", thousandsSep = " ", unit = "", trim = true } = options;
  const numeric = typeof value === "number" ? value : parseNumber(value).value;
  if (numeric === null || numeric === undefined || !Number.isFinite(numeric)) return "—";
  const fixed = numeric.toFixed(Math.max(0, Math.min(6, Number(decimals) || 0)));
  let [int, dec] = fixed.split(".");
  const sign = int.startsWith("-") ? "-" : "";
  int = int.replace("-", "").replace(/\B(?=(\d{3})+(?!\d))/g, thousandsSep);
  let body = dec ? `${sign}${int}${decimalSep}${dec}` : `${sign}${int}`;
  if (trim && dec) {
    body = body.replace(new RegExp(`0+$`), "");
    if (body.endsWith(decimalSep)) body = body.slice(0, -decimalSep.length);
  }
  return unit ? `${body} ${unit}` : body;
}

function splitDelimitedLine(line, delimiter) {
  const cells = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

/** Découpe un texte collé depuis un tableur ou un fichier CSV en matrice. */
export function parseMatrix(text) {
  const source = String(text ?? "").replace(/\r\n?/g, "\n").trim();
  if (!source) return [];
  const lines = source.split("\n").filter((line) => line.trim() !== "");
  const probe = lines[0] || "";
  const delimiter = probe.includes("\t")
    ? "\t"
    : probe.split(";").length >= probe.split(",").length
      ? ";"
      : ",";
  return lines.map((line) => splitDelimitedLine(line, delimiter));
}

export function normalizeChart(chart = {}) {
  const rawSeries = Array.isArray(chart.series) ? chart.series : [];
  if (rawSeries.length) {
    const series = rawSeries.map((s, i) => ({
      id: s.id || `s${i}`,
      name: s.name || "",
      color: s.color || SERIES_COLORS[i % SERIES_COLORS.length],
      values: Array.isArray(s.values) ? s.values : [],
    }));
    const length = Math.max(0, ...series.map((s) => s.values.length));
    const categories =
      Array.isArray(chart.categories) && chart.categories.length
        ? chart.categories.map((c) => String(c ?? ""))
        : Array.from({ length }, (_, i) => String(i + 1));
    return { categories, series };
  }
  const data = Array.isArray(chart.data) ? chart.data : [];
  return {
    categories: data.map((d) => String(d?.label ?? "")),
    series: [
      {
        id: "s0",
        name: chart.seriesName || "",
        color: chart.color || SERIES_COLORS[0],
        values: data.map((d) => d?.value ?? null),
      },
    ],
  };
}

export function chartFromPairs(pairs = []) {
  return {
    categories: pairs.map((p) => String(p.label ?? "")),
    series: [
      {
        id: "s0",
        name: "",
        color: SERIES_COLORS[0],
        values: pairs.map((p) => p.value ?? null),
      },
    ],
  };
}

/** Construit catégories et séries à partir d'une matrice (CSV, copier-coller). */
export function chartFromMatrix(matrix = []) {
  const rows = matrix.filter((row) => row.some((cell) => String(cell ?? "").trim() !== ""));
  if (!rows.length) return null;
  const width = Math.max(...rows.map((r) => r.length));
  const header = rows[0];
  const numericHeader = header.slice(1).some((cell) => parseNumber(cell).value === null && String(cell).trim() !== "");
  const hasHeader = rows.length > 1 && numericHeader;
  const categories = hasHeader ? header.slice(1).map(String) : rows.map((r) => String(r[0] ?? ""));
  const body = hasHeader ? rows.slice(1) : rows;
  const series = hasHeader
    ? body.map((row, i) => ({
        id: `s${i}`,
        name: String(row[0] ?? `Série ${i + 1}`),
        color: SERIES_COLORS[i % SERIES_COLORS.length],
        values: categories.map((_, ci) => row[ci + 1] ?? ""),
      }))
    : [
        {
          id: "s0",
          name: "",
          color: SERIES_COLORS[0],
          values: body.map((row) => row[1] ?? ""),
        },
      ];
  return {
    categories: categories.length ? categories : Array.from({ length: width - 1 }, (_, i) => String(i + 1)),
    series,
  };
}

/** Données d'un tableau : première colonne = catégories, colonnes suivantes = séries. */
export function chartDataFromTable(table = {}) {
  const rows = Array.isArray(table.rows) ? table.rows : [];
  if (!rows.length) return { categories: [], series: [] };
  const header = table.header !== false;
  const names = header ? rows[0].slice(1).map((c) => String(c ?? "")) : [];
  const body = header ? rows.slice(1) : rows;
  if (!body.length) return { categories: [], series: [] };
  const categories = body.map((row) => String(row[0] ?? ""));
  const series = names.length
    ? names.map((name, i) => ({
        id: `s${i}`,
        name: name || `Série ${i + 1}`,
        color: SERIES_COLORS[i % SERIES_COLORS.length],
        values: body.map((row) => row[i + 1] ?? ""),
      }))
    : [
        {
          id: "s0",
          name: "",
          color: SERIES_COLORS[0],
          values: body.map((row) => row[1] ?? ""),
        },
      ];
  return { categories, series };
}

/**
 * Un graphique lié à un tableau relit ses données à chaque rendu :
 * toute modification du tableau se répercute immédiatement.
 */
export function resolveChartElement(el, elements = []) {
  if (!el || el.type !== "chart" || !el.chart?.sourceTableId) return el;
  const source = elements.find((item) => item.id === el.chart.sourceTableId);
  if (!source || source.type !== "table") return el;
  const data = chartDataFromTable(source.table);
  if (!data.categories.length) return el;
  return { ...el, chart: { ...el.chart, ...data } };
}

const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

/**
 * Lit une date ou une année, y compris avant notre ère.
 * Renvoie { value, error } avec une valeur décimale (année + fraction d'année).
 */
export function parseTimelineDate(raw) {
  if (raw === null || raw === undefined) return EMPTY;
  if (typeof raw === "number") return Number.isFinite(raw) ? { value: raw, error: false } : EMPTY;
  let text = String(raw).trim();
  if (!text) return EMPTY;
  const bce = /(av\.?\s*j\.?-?\s*c|avjc|bc|bce|avant\s+notre\s+ère)/i.test(text);
  text = text.replace(/(av\.?\s*j\.?-?\s*c\.?|avjc|bc|bce|avant\s+notre\s+ère)/gi, "").trim();
  text = text.replace(/\b(ap\.?\s*j\.?-?\s*c\.?|ad|ce)\b/gi, "").trim();
  let value = null;
  const iso = text.match(/^(\d{1,4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/);
  if (iso) {
    const year = Number(iso[1]);
    const month = iso[2] ? Number(iso[2]) : null;
    const day = iso[3] ? Number(iso[3]) : null;
    value = year;
    if (month >= 1 && month <= 12) value += (month - 1) / 12;
    if (day && month >= 1 && month <= 12) value += (day - 1) / 365;
    if (bce) value = -Math.abs(value);
  } else if (/^[+-]?\d+(?:[.,]\d+)?$/.test(text)) {
    const parsed = parseNumber(text);
    if (parsed.value !== null) value = bce ? -Math.abs(parsed.value) : parsed.value;
  } else {
    const roman = text.match(/^([ivxlcdm]+)e?\s*s/i);
    if (roman) {
      const map = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
      let total = 0;
      const upper = roman[1].toUpperCase();
      for (let i = 0; i < upper.length; i += 1) {
        const current = map[upper[i].toLowerCase()] || 0;
        const next = map[upper[i + 1]?.toLowerCase()] || 0;
        total += current < next ? -current : current;
      }
      if (total) value = (total - 1) * 100 + 50;
    }
  }
  if (value === null) return { value: null, error: true };
  return { value, error: false };
}

export function formatTimelineDate(value, unit = "auto") {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const year = value < 0 ? Math.ceil(value) : Math.floor(value);
  const label = `${Math.abs(year)}`;
  const suffix = year < 0 ? " av. J.-C." : "";
  if (unit === "century") {
    const century = Math.floor(Math.abs(year) / 100) + 1;
    return `${century}${century === 1 ? "er" : "e"} s.${suffix}`;
  }
  return `${label}${suffix}`;
}

export function numericValues(values = []) {
  return values.map((v) => parseNumber(v).value).filter((v) => v !== null && Number.isFinite(v));
}

export function columnStats(values = []) {
  const nums = numericValues(values);
  if (!nums.length) return { count: 0, sum: null, avg: null, min: null, max: null };
  const sum = nums.reduce((a, b) => a + b, 0);
  return { count: nums.length, sum, avg: sum / nums.length, min: Math.min(...nums), max: Math.max(...nums) };
}

/** Répartit un total selon des poids, arrondi au plus fort reste (somme exacte). */
function distributeTotal(total, weights, decimals = 1) {
  const factor = 10 ** decimals;
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return weights.map(() => 0);
  const exact = weights.map((w) => (w / sum) * total * factor);
  const parts = exact.map((v) => Math.floor(v));
  let left = Math.round(total * factor) - parts.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => ({ i, frac: v - parts[i] })).sort((a, b) => b.frac - a.frac);
  let k = 0;
  while (left > 0 && order.length) {
    parts[order[k % order.length].i] += 1;
    left -= 1;
    k += 1;
  }
  return parts.map((v) => v / factor);
}

/**
 * Pourcentages d'un jeu de valeurs : toujours positifs et dont la somme vaut
 * exactement 100 (le reste d'arrondi va aux plus grandes parts).
 */
export function percentShares(values = [], decimals = 1) {
  const nums = (Array.isArray(values) ? values : []).map((raw) => {
    const n = parseNumber(raw).value;
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  return distributeTotal(100, nums, decimals);
}

/**
 * Saisie directe d'un pourcentage : la part éditée est conservée, les autres
 * sont réparties proportionnellement pour que le total reste à 100 %.
 */
export function redistributePercent(values = [], index, raw) {
  const list = Array.isArray(values) ? [...values] : [];
  const parsed = parseNumber(raw).value;
  const target = Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : 0;
  // Une seule part : elle occupe forcément tout le cercle.
  if (list.length <= 1) return list.map(() => (target > 0 ? 100 : 0));
  const others = list.map((value, i) => {
    if (i === index) return 0;
    const n = parseNumber(value).value;
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  // Valeurs nulles : le reste est réparti à parts égales entre les autres parts.
  const weights = others.some((n) => n > 0) ? others : others.map((_, i) => (i === index ? 0 : 1));
  const shares = distributeTotal(Math.max(0, 100 - target), weights, 1);
  return list.map((_, i) => (i === index ? Math.round(target * 10) / 10 : shares[i]));
}

export const MONTH_LABELS = MONTHS;