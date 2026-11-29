export const uid = () => `e${Math.random().toString(36).slice(2, 10)}`;

export const PAGE_PRESETS = [
  { id: "wide", label: "Écran 16:9", width: 1280, height: 720 },
  { id: "classic", label: "Classique 4:3", width: 1200, height: 900 },
  { id: "a4l", label: "A4 paysage", width: 1123, height: 794 },
  { id: "a4p", label: "A4 portrait", width: 794, height: 1123 },
  { id: "square", label: "Carré", width: 1000, height: 1000 },
];

export function defaultStyle(overrides = {}) {
  return {
    fill: "#1d4ed8",
    fillOpacity: 1,
    stroke: "#0b1b33",
    strokeWidth: 1.5,
    dash: "none",
    pattern: "none",
    textColor: "#0b1b33",
    fontSize: 20,
    fontWeight: "600",
    italic: false,
    align: "left",
    fontFamily: "Manrope, sans-serif",
    radius: 6,
    ...overrides,
  };
}

export function createLayer(name = "Calque 1", extra = {}) {
  return { id: uid(), name, visible: true, locked: false, opacity: 1, ...extra };
}

export function createPage(name = "Page 1", layers) {
  return {
    id: uid(),
    name,
    background: "#ffffff",
    layers: layers || [createLayer("Calque 1")],
    elements: [],
    steps: [],
  };
}

export function createDoc({ width = 1280, height = 720 } = {}) {
  return {
    version: 1,
    settings: {
      width,
      height,
      orientation: width >= height ? "landscape" : "portrait",
      background: "#ffffff",
      grid: false,
      snap: true,
    },
    pages: [createPage("Page 1")],
    styles: [],
  };
}

const TYPE_NAMES = {
  shape: "Forme",
  text: "Texte",
  line: "Ligne",
  draw: "Dessin",
  map: "Fond de carte",
  image: "Image",
  chart: "Graphique",
  legend: "Légende",
  table: "Tableau",
  timeline: "Frise",
  button: "Bouton",
  icon: "Icône",
};

export function createElement(type, props = {}) {
  const rawLayer = props.layerId;
  const layerId = rawLayer && typeof rawLayer === "object" ? rawLayer.id : rawLayer || null;
  const base = {
    id: uid(),
    type,
    name: TYPE_NAMES[type] || "Élément",
    x: 80,
    y: 80,
    w: 160,
    h: 160,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    groupId: null,
    ...props,
    layerId,
    style: props.style ? { ...defaultStyle(), ...props.style } : defaultStyle(),
    interactions: [],
    animations: [],
  };

  switch (type) {
    case "shape":
      return { ...base, shape: props.shape || "circle", w: props.w ?? 120, h: props.h ?? 120 };
    case "text":
      return {
        ...base,
        text: props.text ?? "Double-cliquez pour modifier",
        w: props.w ?? 320,
        h: props.h ?? 56,
        style: {
          ...base.style,
          fontSize: props.style?.fontSize ?? 28,
          fontWeight: props.style?.fontWeight ?? "700",
          align: props.style?.align ?? "left",
        },
      };
    case "line":
      return {
        ...base,
        points: props.points || [
          { x: 0, y: 0 },
          { x: 200, y: 0 },
        ],
        arrowStart: props.arrowStart ?? false,
        arrowEnd: props.arrowEnd ?? true,
        curve: props.curve ?? 0,
        zigzag: props.zigzag ?? false,
        w: props.w ?? 200,
        h: props.h ?? 1,
        style: { ...base.style, fill: "none", strokeWidth: 2.5 },
      };
    case "draw":
      return {
        ...base,
        points: props.points || [],
        closed: props.closed ?? false,
        smooth: props.smooth ?? true,
        style: { ...base.style, fill: "none", strokeWidth: 3 },
      };
    case "map":
      return {
        ...base,
        w: props.w ?? 720,
        h: props.h ?? 420,
        map: {
          id: props.mapId || "world",
          showBorders: true,
          showNames: false,
          baseColor: "#dbe6f2",
          borderColor: "#7f95b3",
          fills: {},
          hidden: [],
          detail: "normal",
          ...(props.map || {}),
        },
        style: { ...base.style, fill: "#1d4ed8", stroke: "#7f95b3", strokeWidth: 0.8 },
      };
    case "image":
      return {
        ...base,
        w: props.w ?? 320,
        h: props.h ?? 220,
        src: props.src || "",
        fileUri: props.fileUri || "",
        fit: props.fit || "cover",
        style: { ...base.style, fill: "none", stroke: "none" },
      };
    case "chart":
      return {
        ...base,
        w: props.w ?? 480,
        h: props.h ?? 320,
        chart: {
          kind: "bar",
          title: "Titre du graphique",
          xLabel: "",
          yLabel: "",
          unit: "",
          data: [
            { label: "A", value: 12 },
            { label: "B", value: 24 },
            { label: "C", value: 18 },
            { label: "D", value: 30 },
          ],
          color: "#1d4ed8",
          ...(props.chart || {}),
        },
        style: { ...base.style, fill: "#ffffff", stroke: "#dbe3ee", strokeWidth: 1 },
      };
    case "legend":
      return {
        ...base,
        w: props.w ?? 280,
        h: props.h ?? 220,
        legend: {
          title: "Légende",
          columns: 1,
          items: [
            { id: uid(), label: "Élément 1", shape: "square", color: "#1d4ed8" },
            { id: uid(), label: "Élément 2", shape: "line", color: "#0e9f8a" },
            { id: uid(), label: "Élément 3", shape: "circle", color: "#e8863c" },
          ],
          ...(props.legend || {}),
        },
        style: { ...base.style, fill: "#ffffff", stroke: "#dbe3ee", strokeWidth: 1 },
      };
    case "table":
      return {
        ...base,
        w: props.w ?? 420,
        h: props.h ?? 200,
        table: {
          header: true,
          rows: [
            ["Colonne A", "Colonne B"],
            ["Valeur 1", "Valeur 2"],
            ["Valeur 3", "Valeur 4"],
          ],
          ...(props.table || {}),
        },
        style: { ...base.style, fill: "#ffffff", stroke: "#dbe3ee", strokeWidth: 1, fontSize: 15 },
      };
    case "timeline":
      return {
        ...base,
        w: props.w ?? 700,
        h: props.h ?? 220,
        timeline: {
          title: "Frise chronologique",
          events: [
            { id: uid(), year: "1789", label: "Révolution française" },
            { id: uid(), year: "1848", label: "Printemps des peuples" },
            { id: uid(), year: "1914", label: "Première Guerre mondiale" },
            { id: uid(), year: "1945", label: "Fin de la Seconde Guerre" },
          ],
          ...(props.timeline || {}),
        },
        style: { ...base.style, fill: "#ffffff", stroke: "#dbe3ee", strokeWidth: 1 },
      };
    case "button":
      return {
        ...base,
        w: props.w ?? 180,
        h: props.h ?? 52,
        text: props.text ?? "Bouton",
        shape: props.shape || "rect",
        style: {
          ...base.style,
          fill: "#1d4ed8",
          stroke: "#1d4ed8",
          textColor: "#ffffff",
          fontSize: 16,
          fontWeight: "700",
          align: "center",
        },
      };
    case "icon":
      return {
        ...base,
        w: props.w ?? 96,
        h: props.h ?? 96,
        icon: props.icon || "tree",
        style: { ...base.style, fill: "#2f8f4e", stroke: "#0b1b33", strokeWidth: 1.2 },
      };
    default:
      return base;
  }
}

export function elementLabel(el) {
  if (el.type === "text") return el.text?.slice(0, 24) || "Texte";
  if (el.type === "map") return `Carte — ${el.map?.id || ""}`;
  if (el.type === "button") return `Bouton — ${el.text || ""}`;
  return el.name || "Élément";
}

export function boundsOf(el) {
  return { x: el.x, y: el.y, w: el.w, h: el.h };
}

export function unionBounds(elements) {
  if (!elements.length) return null;
  const xs = elements.map((e) => e.x);
  const ys = elements.map((e) => e.y);
  const x2 = elements.map((e) => e.x + e.w);
  const y2 = elements.map((e) => e.y + e.h);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...x2) - x, h: Math.max(...y2) - y };
}

export function rotatePoint(px, py, cx, cy, angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  return {
    x: cx + dx * Math.cos(a) - dy * Math.sin(a),
    y: cy + dx * Math.sin(a) + dy * Math.cos(a),
  };
}

export function applyOverride(el, o) {
  if (!o) return el;
  const next = { ...el };
  if (o.visible !== undefined) next.visible = o.visible;
  if (o.x !== undefined) next.x = o.x;
  if (o.y !== undefined) next.y = o.y;
  if (o.w !== undefined) next.w = o.w;
  if (o.h !== undefined) next.h = o.h;
  if (o.rotation !== undefined) next.rotation = o.rotation;
  if (o.opacity !== undefined) next.opacity = o.opacity;
  if (o.text !== undefined) next.text = o.text;
  if (o.fill !== undefined || o.stroke !== undefined || o.strokeWidth !== undefined) {
    next.style = {
      ...el.style,
      ...(o.fill !== undefined ? { fill: o.fill } : {}),
      ...(o.stroke !== undefined ? { stroke: o.stroke } : {}),
      ...(o.strokeWidth !== undefined ? { strokeWidth: o.strokeWidth } : {}),
    };
  }
  return next;
}

export function resolveElements(page, overrides) {
  if (!overrides) return page.elements;
  return page.elements.map((el) => applyOverride(el, overrides[el.id]));
}

export function cloneElement(el, offset = 20) {
  return {
    ...el,
    id: uid(),
    x: el.x + offset,
    y: el.y + offset,
    style: { ...el.style },
    map: el.map ? { ...el.map, fills: { ...el.map.fills }, hidden: [...el.map.hidden] } : undefined,
    chart: el.chart ? { ...el.chart, data: el.chart.data.map((d) => ({ ...d })) } : undefined,
    legend: el.legend
      ? { ...el.legend, items: el.legend.items.map((i) => ({ ...i, id: uid() })) }
      : undefined,
    table: el.table ? { ...el.table, rows: el.table.rows.map((r) => [...r]) } : undefined,
    timeline: el.timeline
      ? { ...el.timeline, events: el.timeline.events.map((e) => ({ ...e, id: uid() })) }
      : undefined,
    points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
    interactions: [],
    animations: el.animations ? el.animations.map((a) => ({ ...a, id: uid() })) : [],
  };
}

export function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function pageOf(doc, index) {
  return doc.pages[Math.min(Math.max(index, 0), doc.pages.length - 1)];
}

export function nextPageName(doc) {
  return `Page ${doc.pages.length + 1}`;
}