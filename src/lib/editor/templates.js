import { READY_TEMPLATES } from "./readyTemplates";
import { createDoc, createElement, createLayer, uid } from "./model";
import { addChild, layoutGraph } from "./graphModel";
import { MAPS } from "./constants";

function buildDoc({ width = 1280, height = 720, layers, elements }) {
  const doc = createDoc({ width, height });
  const page = doc.pages[0];
  page.layers = layers.map((name) => createLayer(name));
  page.elements = elements(page.layers);
  return doc;
}

function arrow(layerId, x1, y1, x2, y2, props = {}) {
  const minX = Math.min(x1, x2);
  const minY = Math.min(y1, y2);
  return createElement("line", {
    layerId,
    name: props.name || "Flèche",
    x: minX,
    y: minY,
    w: Math.abs(x2 - x1) || 1,
    h: Math.abs(y2 - y1) || 1,
    points: [
      { x: x1 - minX, y: y1 - minY },
      { x: x2 - minX, y: y2 - minY },
    ],
    arrowEnd: props.arrowEnd ?? true,
    arrowStart: props.arrowStart ?? false,
    dash: props.dash || "none",
    curve: props.curve || 0,
    style: { stroke: props.stroke || "#1d4ed8", strokeWidth: props.strokeWidth || 3, fill: "none" },
  });
}

const BASE_MAP_LABELS = {
  world: "Monde",
  europe: "Europe",
  "france-reg": "France — régions",
  "france-dept": "France — départements",
};

export const TEMPLATES = [
  {
    id: "blank",
    title: "Page blanche",
    description: "Un espace vide pour tout construire librement.",
    category: "Essentiel",
    subject: "",
    cover: "#5b8def",
    build: () => createDoc({ width: 1280, height: 720 }),
  },
  {
    id: "world",
    title: "Carte du monde",
    description: "Fond mondial vierge : contours seuls, à personnaliser librement.",
    category: "Cartes",
    subject: "Géographie",
    cover: "#1d4ed8",
    build: () =>
      buildDoc({
        layers: ["Fond de carte"],
        elements: ([fond]) => [
          createElement("text", {
            layerId: fond,
            x: 64,
            y: 28,
            w: 900,
            h: 52,
            text: "Carte du monde",
            style: { fontSize: 34, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "Fond de carte — Monde",
            mapId: "world",
            x: 64,
            y: 96,
            w: 1152,
            h: 572,
          }),
        ],
      }),
  },
  {
    id: "france",
    title: "Carte de France",
    description: "Départements vectoriels vierges, sélectionnables un par un.",
    category: "Cartes",
    subject: "Géographie",
    cover: "#0e9f8a",
    build: () =>
      buildDoc({
        layers: ["Fond de carte"],
        elements: ([fond]) => [
          createElement("text", {
            layerId: fond,
            x: 64,
            y: 28,
            w: 900,
            h: 52,
            text: "Carte de France",
            style: { fontSize: 34, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "France — départements",
            mapId: "france-dept",
            x: 64,
            y: 96,
            w: 1152,
            h: 572,
          }),
        ],
      }),
  },
  {
    id: "europe",
    title: "Carte de l'Europe",
    description: "Cadrage européen vierge, pays sélectionnables.",
    category: "Cartes",
    subject: "Géographie",
    cover: "#6b4fa0",
    build: () =>
      buildDoc({
        layers: ["Fond de carte"],
        elements: ([fond]) => [
          createElement("text", {
            layerId: fond,
            x: 64,
            y: 28,
            w: 900,
            h: 52,
            text: "Carte de l'Europe",
            style: { fontSize: 34, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "Europe",
            mapId: "europe",
            x: 64,
            y: 96,
            w: 1152,
            h: 572,
          }),
        ],
      }),
  },
  {
    id: "geo-sketch",
    title: "Croquis de géographie",
    description: "Fond mondial vierge pour construire un croquis, calque par calque.",
    category: "Croquis",
    subject: "Géographie",
    cover: "#0b1b33",
    build: () =>
      buildDoc({
        layers: ["Fond de carte"],
        elements: ([fond]) => [
          createElement("text", {
            layerId: fond,
            x: 56,
            y: 26,
            w: 900,
            h: 52,
            text: "Croquis de géographie",
            style: { fontSize: 34, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "Fond de carte — Monde",
            mapId: "world",
            x: 56,
            y: 92,
            w: 1168,
            h: 576,
          }),
        ],
      }),
  },
  {
    id: "history",
    // La création réelle passe par le choix de l'année et de la zone
    // (voir HistoricalMapPanel) : ce modèle sert de repli vierge.
    title: "Carte historique",
    description: "Choisissez une année et une zone dans la bibliothèque historique.",
    category: "Cartes",
    subject: "Histoire",
    cover: "#8c2f39",
    build: () =>
      buildDoc({
        layers: ["Fond de carte"],
        elements: ([fond]) => [
          createElement("text", {
            layerId: fond,
            x: 64,
            y: 28,
            w: 900,
            h: 52,
            text: "Carte historique",
            style: { fontSize: 34, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "Fond de carte — Monde",
            mapId: "world",
            x: 64,
            y: 96,
            w: 1152,
            h: 572,
          }),
        ],
      }),
  },
  {
    id: "science",
    title: "Schéma scientifique",
    description: "Page vide : symboles, schémas et simulations à insérer librement.",
    category: "Schémas",
    subject: "SVT",
    cover: "#0e9f8a",
    build: () =>
      buildDoc({
        layers: ["Schéma", "Étiquettes"],
        elements: ([schema, labels]) => [
          createElement("text", {
            layerId: schema,
            x: 56,
            y: 28,
            w: 700,
            h: 48,
            text: "Le cycle de l'eau",
            style: { fontSize: 32, fontWeight: "800" },
          }),
          createElement("shape", { layerId: schema, shape: "ellipse", x: 120, y: 480, w: 420, h: 150, style: { fill: "#8fb8e8", stroke: "#1d4ed8", strokeWidth: 2 } }),
          createElement("icon", { layerId: schema, icon: "sun", x: 980, y: 120, w: 110, h: 110, style: { fill: "#f2c14e", stroke: "#e8863c" } }),
          createElement("icon", { layerId: schema, icon: "cloud", x: 620, y: 150, w: 200, h: 120, style: { fill: "#c9d8e9", stroke: "#5b8def" } }),
          createElement("icon", { layerId: schema, icon: "mountain", x: 520, y: 380, w: 220, h: 160, style: { fill: "#8a6a4a", stroke: "#0b1b33" } }),
          arrow(schema, 330, 480, 520, 280, { stroke: "#1d4ed8", strokeWidth: 3, curve: 0.25 }),
          arrow(schema, 720, 270, 620, 380, { stroke: "#1d4ed8", strokeWidth: 3 }),
          arrow(schema, 560, 520, 400, 560, { stroke: "#0e9f8a", strokeWidth: 3, curve: 0.2 }),
          createElement("text", { layerId: labels, x: 150, y: 540, w: 360, h: 40, text: "Mer et océans", style: { fontSize: 20, fontWeight: "700", textColor: "#0b1b33" } }),
          createElement("text", { layerId: labels, x: 840, y: 240, w: 260, h: 60, text: "Évaporation", style: { fontSize: 18, fontWeight: "600" } }),
          createElement("text", { layerId: labels, x: 740, y: 300, w: 300, h: 60, text: "Condensation", style: { fontSize: 18, fontWeight: "600" } }),
          createElement("text", { layerId: labels, x: 300, y: 620, w: 360, h: 60, text: "Ruissellement", style: { fontSize: 18, fontWeight: "600" } }),
        ],
      }),
  },
  {
    id: "mindmap",
    title: "Carte mentale",
    description: "Page vide : ajoutez l'idée centrale et vos branches.",
    category: "Schémas",
    subject: "",
    cover: "#6b4fa0",
    build: () =>
      buildDoc({
        layers: ["Branches", "Étiquettes"],
        elements: ([branches, labels]) => [
          createElement("shape", {
            layerId: branches,
            shape: "ellipse",
            x: 500,
            y: 290,
            w: 280,
            h: 140,
            style: { fill: "#1d4ed8", stroke: "#0b1b33", strokeWidth: 2 },
          }),
          createElement("text", { layerId: labels, x: 500, y: 340, w: 280, h: 50, text: "Thème central", style: { fontSize: 24, fontWeight: "800", align: "center", textColor: "#ffffff" } }),
          ...[
            ["Idée 1", 150, 120],
            ["Idée 2", 900, 120],
            ["Idée 3", 150, 520],
            ["Idée 4", 900, 520],
          ].flatMap(([label, x, y]) => [
            arrow(branches, 640, 360, x + 90, y + 40, { arrowEnd: false, stroke: "#8a97a8", strokeWidth: 2.5, curve: 0.2 }),
            createElement("shape", { layerId: branches, shape: "rect", x, y, w: 180, h: 80, style: { fill: "#eef3fb", stroke: "#1d4ed8", strokeWidth: 1.5, radius: 14 } }),
            createElement("text", { layerId: labels, x: x + 10, y: y + 24, w: 160, h: 40, text: label, style: { fontSize: 18, fontWeight: "700", align: "center" } }),
          ]),
        ],
      }),
  },
  {
    id: "timeline",
    title: "Frise chronologique",
    description: "Frise vide : saisissez vos propres dates et événements.",
    category: "Schémas",
    subject: "Histoire",
    cover: "#e8863c",
    build: () =>
      buildDoc({
        layers: ["Frise"],
        elements: ([frise]) => [
          createElement("text", { layerId: frise, x: 64, y: 60, w: 700, h: 50, text: "Les grandes étapes", style: { fontSize: 32, fontWeight: "800" } }),
          createElement("timeline", {
            layerId: frise,
            x: 64,
            y: 200,
            w: 1150,
            h: 300,
            timeline: {
              title: "",
              events: [
                { id: uid(), year: "1789", label: "Révolution française" },
                { id: uid(), year: "1848", label: "Printemps des peuples" },
                { id: uid(), year: "1914", label: "Première Guerre mondiale" },
                { id: uid(), year: "1945", label: "Fin de la Seconde Guerre" },
                { id: uid(), year: "1989", label: "Chute du mur de Berlin" },
              ],
            },
          }),
        ],
      }),
  },
  {
    id: "chart",
    title: "Graphique",
    description: "Graphique vide : type, catégories et séries au choix.",
    category: "Schémas",
    subject: "",
    cover: "#2f8f4e",
    build: () =>
      buildDoc({
        layers: ["Graphique"],
        elements: ([layer]) => [
          createElement("text", { layerId: layer, x: 64, y: 56, w: 700, h: 50, text: "Évolution des effectifs", style: { fontSize: 30, fontWeight: "800" } }),
          createElement("chart", {
            layerId: layer,
            x: 100,
            y: 140,
            w: 760,
            h: 460,
            chart: {
              kind: "bar",
              title: "",
              yLabel: "Effectifs",
              xLabel: "Années",
              data: [
                { label: "2019", value: 320 },
                { label: "2020", value: 290 },
                { label: "2021", value: 350 },
                { label: "2022", value: 410 },
                { label: "2023", value: 455 },
              ],
            },
          }),
        ],
      }),
  },
  {
    id: "geometry",
    title: "Figure géométrique",
    description: "Construction vide : figures, points et mesures à définir.",
    category: "Schémas",
    subject: "Mathématiques",
    cover: "#5b8def",
    build: () =>
      buildDoc({
        layers: ["Figures", "Annotations"],
        elements: ([fig, anno]) => [
          createElement("text", { layerId: fig, x: 64, y: 40, w: 700, h: 50, text: "Figures et mesures", style: { fontSize: 30, fontWeight: "800" } }),
          createElement("shape", { layerId: fig, shape: "triangle", x: 140, y: 180, w: 320, h: 300, style: { fill: "#dbe6f2", stroke: "#1d4ed8", strokeWidth: 2.5 } }),
          createElement("shape", { layerId: fig, shape: "circle", x: 560, y: 200, w: 260, h: 260, style: { fill: "#e6f6f1", stroke: "#0e9f8a", strokeWidth: 2.5 } }),
          createElement("shape", { layerId: fig, shape: "square", x: 900, y: 200, w: 260, h: 260, style: { fill: "#fdf1e0", stroke: "#e8863c", strokeWidth: 2.5 } }),
          createElement("text", { layerId: anno, x: 140, y: 500, w: 320, h: 40, text: "Triangle", style: { fontSize: 20, fontWeight: "700", align: "center" } }),
          createElement("text", { layerId: anno, x: 560, y: 490, w: 260, h: 40, text: "Cercle", style: { fontSize: 20, fontWeight: "700", align: "center" } }),
          createElement("text", { layerId: anno, x: 900, y: 490, w: 260, h: 40, text: "Carré", style: { fontSize: 20, fontWeight: "700", align: "center" } }),
        ],
      }),
  },
  {
    id: "interactive",
    title: "Carte à animer",
    description: "Fond vierge : ajoutez vous-même figurés, fiches et interactions.",
    category: "Interactif",
    subject: "Géographie",
    cover: "#1d4ed8",
    // Le fond de carte est choisi à la création (Monde, Europe, France…).
    build: (options = {}) => {
      // Aucun fond par défaut : seule une carte explicitement choisie est insérée.
      const mapId = options.mapId || null;
      const mapLabel = BASE_MAP_LABELS[mapId] || "";
      return buildDoc({
        layers: ["Fond de carte"],
        elements: ([fond]) => [
          createElement("text", {
            layerId: fond,
            x: 56,
            y: 26,
            w: 900,
            h: 52,
            text: "Carte à animer",
            style: { fontSize: 34, fontWeight: "800" },
          }),
          ...(mapId
            ? [
                createElement("map", {
                  layerId: fond,
                  name: `Fond de carte — ${mapLabel}`,
                  mapId,
                  x: 56,
                  y: 92,
                  w: 1168,
                  h: 576,
                }),
              ]
            : []),
        ],
      });
    },
  },
  {
    id: "orgchart",
    title: "Organigramme",
    description: "Organigramme vide : ajoutez vos blocs et leurs relations.",
    category: "Schémas",
    subject: "",
    cover: "#12CBE8",
    build: () =>
      buildDoc({
        layers: ["Organigramme"],
        elements: ([layer]) => {
          const graphEl = createElement("graph", { layerId: layer, kind: "org", x: 60, y: 150, w: 760, h: 400 });
          let graph = graphEl.graph;
          const rootId = graph.nodes[0].id;
          ["Pôle 1", "Pôle 2", "Pôle 3"].forEach((label) => {
            graph = addChild(graph, rootId, { text: label });
          });
          graphEl.graph = layoutGraph(graph, { width: 760, height: 400 });
          return [
            createElement("text", {
              layerId: layer,
              x: 60,
              y: 56,
              w: 700,
              h: 50,
              text: "Organigramme",
              style: { fontSize: 30, fontWeight: "800" },
            }),
            graphEl,
          ];
        },
      }),
  },
  {
    id: "data",
    title: "Tableau et graphique",
    description: "Tableau vide : saisissez vos données, le graphique suit.",
    category: "Schémas",
    subject: "",
    cover: "#28C98B",
    build: () =>
      buildDoc({
        layers: ["Données"],
        elements: ([layer]) => {
          const table = createElement("table", {
            layerId: layer,
            x: 56,
            y: 160,
            w: 420,
            h: 240,
            table: {
              header: true,
              rows: [
                ["Mois", "Ventes"],
                ["Janvier", "120"],
                ["Février", "180"],
                ["Mars", "150"],
              ],
            },
          });
          const chart = createElement("chart", {
            layerId: layer,
            x: 512,
            y: 140,
            w: 660,
            h: 430,
            chart: {
              title: "Ventes par mois",
              categories: ["Janvier", "Février", "Mars"],
              series: [{ id: "s0", name: "Ventes", color: "#2475ED", values: [120, 180, 150] }],
              sourceTableId: table.id,
            },
          });
          return [
            createElement("text", {
              layerId: layer,
              x: 56,
              y: 56,
              w: 900,
              h: 50,
              text: "Tableau et graphique",
              style: { fontSize: 30, fontWeight: "800" },
            }),
            table,
            chart,
          ];
        },
      }),
  },
];

export function templateById(id) {
  return [...TEMPLATES,...READY_TEMPLATES].find((t) => t.id === id) || TEMPLATES[0];
}

/** Types dont la création n'ajoute que le fond cartographique explicitement choisi. */
const BASE_MAP_TEMPLATE_IDS = { world: "world", france: "france-dept", europe: "europe" };

/** Modèles qui proposent un exemple prérempli, uniquement sur demande. */
export const EXAMPLE_TEMPLATE_IDS = ["science", "mindmap", "timeline", "chart", "geometry", "orgchart", "data"];

/**
 * Nouveau support réellement vierge : aucun élément préinstallé.
 * Seul un fond cartographique explicitement choisi (type de carte ou carte à
 * animer) ajoute ce fond et son titre modifiable.
 */
export function blankDocFor(templateId, options = {}) {
  const width = options.width || 1280;
  const height = options.height || 720;
  const doc = createDoc({ width, height });
  const mapId = templateId === "interactive" ? options.mapId || null : BASE_MAP_TEMPLATE_IDS[templateId];
  if (!mapId) return doc;

  const label = (MAPS.find((map) => map.id === mapId) || {}).label || "Fond de carte";
  const page = doc.pages[0];
  const layer = page.layers[0];
  page.elements = [
    createElement("text", {
      layerId: layer.id,
      name: "Titre",
      x: 56,
      y: 26,
      w: Math.max(240, width - 112),
      h: 52,
      text: label,
      style: { fontSize: 34, fontWeight: "800" },
    }),
    createElement("map", {
      layerId: layer.id,
      name: `Fond de carte — ${label}`,
      mapId,
      x: 56,
      y: 92,
      w: Math.max(240, width - 112),
      h: Math.max(160, height - 138),
    }),
  ];
  return doc;
}