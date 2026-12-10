import { MATH_MODES, mathDefaults } from "./mathModels";
import {
  Brain,
  ChartColumn,
  ListChecks,
  ListOrdered,
  Map as MapIcon,
  MousePointerClick,
  Network,
  Ruler,
  Shapes,
  Sigma,
  Table2,
  Timer,
  Type,
  Atom,
} from "lucide-react";
import { MAPS } from "./constants";
import { CHART_KINDS, SERIES_COLORS } from "./dataModel";
import { addChild, layoutGraph } from "./graphModel";
import { createElement, uid } from "./model";

/**
 * Catalogue unique des éléments insérables (onglet « Insérer »).
 * Chaque entrée décrit sa configuration puis construit un ou plusieurs
 * éléments vierges : rien n'est prérempli avec des données inventées.
 */

const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.round(Number(value) || min)));
const range = (count) => Array.from({ length: count }, (_, index) => index);

export const INSERT_CATEGORIES = [
  { id: "maps", fr: "Cartes", en: "Maps" },
  { id: "data", fr: "Graphiques et tableaux", en: "Charts and tables" },
  { id: "diagrams", fr: "Schémas", en: "Diagrams" },
  { id: "geometry", fr: "Géométrie", en: "Geometry" },
  { id: "math", fr: "Mathématiques", en: "Mathematics" },
  { id: "science", fr: "Sciences", en: "Science" },
  { id: "visuals", fr: "Visuels", en: "Visuals" },
  { id: "interactive", fr: "Interactif", en: "Interactive" },
];

const SUB = {
  baseMaps: { fr: "Fonds vectoriels", en: "Vector base maps" },
  charts: { fr: "Graphiques", en: "Charts" },
  tables: { fr: "Tableaux", en: "Tables" },
  flows: { fr: "Organigrammes et cartes mentales", en: "Flowcharts and mind maps" },
  time: { fr: "Frises chronologiques", en: "Timelines" },
  figures: { fr: "Figures", en: "Figures" },
  simulations: { fr: "Simulations", en: "Simulations" },
  math: { fr: "Formules", en: "Formulas" },
  texts: { fr: "Textes et boutons", en: "Text and buttons" },
  blocks: { fr: "QCM et légendes", en: "Quizzes and legends" },
};

const mapItems = MAPS.map((map) => ({
  id: `map-${map.id}`,
  cat: "maps",
  sub: SUB.baseMaps,
  fr: map.label,
  en: map.label,
  hintFr: map.detail,
  hintEn: map.detail,
  keywords: `carte map ${map.label} ${map.id}`,
  icon: MapIcon,
  build: () => [createElement("map", { mapId: map.id, w: 640, h: 400 })],
}));

const chartFields = [
  {
    key: "kind",
    type: "select",
    fr: "Type de graphique",
    en: "Chart type",
    default: "bar",
    options: CHART_KINDS.map((kind) => ({ value: kind.value, fr: kind.fr, en: kind.en })),
  },
  { key: "categories", type: "number", fr: "Catégories", en: "Categories", min: 1, max: 24, default: 4 },
  { key: "series", type: "number", fr: "Séries", en: "Series", min: 1, max: 6, default: 1 },
  { key: "unit", type: "text", fr: "Unité", en: "Unit", default: "" },
  { key: "title", type: "text", fr: "Titre", en: "Title", default: "" },
];

const buildChart = (values) => {
  const categories = clamp(values.categories, 1, 24);
  const series = clamp(values.series, 1, 6);
  return [
    createElement("chart", {
      w: 620,
      h: 380,
      chart: {
        kind: values.kind || "bar",
        title: values.title || "",
        unit: values.unit || "",
        categories: range(categories).map((index) => `Catégorie ${index + 1}`),
        series: range(series).map((index) => ({
          id: `s${index}`,
          name: `Série ${index + 1}`,
          color: SERIES_COLORS[index % SERIES_COLORS.length],
          values: range(categories).map(() => 0),
        })),
      },
    }),
  ];
};

const buildTable = (values) => {
  const columns = clamp(values.cols, 1, 10);
  const rows = clamp(values.rows, 2, 30);
  const header = values.header !== "no";
  const grid = range(rows).map((row) =>
    range(columns).map((col) => (row === 0 && header ? `Colonne ${col + 1}` : "")),
  );
  return [
    createElement("table", {
      w: 520,
      h: 90 + rows * 34,
      table: { header, rows: grid },
    }),
  ];
};

const buildOrgchart = (values) => {
  const branches = clamp(values.branches, 0, 10);
  const el = createElement("graph", { kind: "org", w: 760, h: 440 });
  let graph = el.graph;
  const rootId = graph.nodes[0].id;
  graph = { ...graph, nodes: graph.nodes.map((node) => (node.id === rootId ? { ...node, text: values.title || "Bloc principal" } : node)) };
  range(branches).forEach((index) => {
    graph = addChild(graph, rootId, { text: `Bloc ${index + 1}` });
  });
  el.graph = layoutGraph(graph, { width: 760, height: 440 });
  return [el];
};

const buildMindmap = (values) => {
  const branches = clamp(values.branches, 0, 10);
  const el = createElement("graph", { kind: "mind", w: 760, h: 460 });
  let graph = el.graph;
  const rootId = graph.nodes[0].id;
  graph = { ...graph, nodes: graph.nodes.map((node) => (node.id === rootId ? { ...node, text: values.central || "Idée centrale" } : node)) };
  range(branches).forEach((index) => {
    graph = addChild(graph, rootId, { text: `Branche ${index + 1}` });
  });
  el.graph = layoutGraph(graph, { width: 760, height: 460 });
  return [el];
};

const buildTimeline = (values) => {
  const count = clamp(values.events, 1, 16);
  const vertical = values.orientation === "vertical";
  return [
    createElement("timeline", {
      w: vertical ? 420 : 760,
      h: vertical ? 480 : 240,
      timeline: {
        orientation: vertical ? "vertical" : "horizontal",
        scale: values.scale || "proportional",
        events: range(count).map((index) => ({
          id: uid(),
          start: "",
          label: `Événement ${index + 1}`,
          description: "",
        })),
      },
    }),
  ];
};

const buildShape = (values) => [
  createElement("shape", {
    shape: values.shape || "rect",
    w: clamp(values.width, 20, 2000),
    h: clamp(values.height, 20, 2000),
    style: { fill: "#ffffff", stroke: "#2475ED", strokeWidth: 2 },
  }),
];

const buildQuiz = (values) => {
  const questions = clamp(values.questions, 1, 20);
  const options = clamp(values.options, 2, 6);
  return [
    createElement("quiz", {
      quiz: {
        questions: range(questions).map((index) => ({
          id: uid(),
          type: "single",
          prompt: `Question ${index + 1}`,
          options: range(options).map((option) => `Réponse ${option + 1}`),
          correct: [0],
          answer: "",
          points: 1,
          explanation: "",
        })),
      },
    }),
  ];
};

const buildLegend = (values) => {
  const count = clamp(values.items, 1, 12);
  return [
    createElement("legend", {
      legend: {
        title: values.title || "Légende",
        items: range(count).map((index) => ({
          id: uid(),
          label: `Élément ${index + 1}`,
          shape: index % 2 ? "line" : "square",
          color: SERIES_COLORS[index % SERIES_COLORS.length],
        })),
      },
    }),
  ];
};

export const INSERT_ITEMS = [
  ...MATH_MODES.map(mode=>({id:"math-"+mode.kind,cat:"math",sub:{fr:"Nombres et calculs",en:"Numbers and arithmetic"},fr:mode.fr,en:mode.en,hintFr:mode.hintFr,hintEn:mode.hintEn,keywords:"mathématiques maths collège",icon:Sigma,build:()=>[createElement("math",{name:mode.fr,math:mathDefaults(mode.kind)})]})),
 {id:"sim-dispersion",cat:"science",sub:SUB.simulations,fr:"Dispersion lumineuse",en:"Light dispersion",hintFr:"Prisme et spectre",hintEn:"Prism and spectrum",keywords:"optique prisme lumière",icon:Atom,build:()=>[createElement("sim",{sim:{kind:"dispersion"},w:760,h:480})]},
 {id:"sim-fall",cat:"science",sub:SUB.simulations,fr:"Chute avec et sans air",en:"Fall with and without air",hintFr:"Comparaison des chutes",hintEn:"Compare falling bodies",keywords:"gravité chute frottements",icon:Atom,build:()=>[createElement("sim",{sim:{kind:"fall"},w:760,h:480})]},
  ...mapItems,
  {
    id: "map-blank",
    cat: "maps",
    sub: SUB.baseMaps,
    fr: "Fond vierge",
    en: "Blank base map",
    hintFr: "Sans frontières ni noms",
    hintEn: "No borders, no names",
    keywords: "fond vierge blank carte map",
    icon: MapIcon,
    build: () => [
      createElement("map", {
        mapId: "world",
        w: 640,
        h: 400,
        name: "Fond vierge",
        map: { showBorders: false, showNames: false, baseColor: "#f4f7fb" },
      }),
    ],
  },
  {
    id: "chart",
    cat: "data",
    sub: SUB.charts,
    fr: "Graphique",
    en: "Chart",
    hintFr: "Type, catégories, séries et unités",
    hintEn: "Type, categories, series and units",
    keywords: "graphique chart barres courbes secteurs camembert radar nuage",
    icon: ChartColumn,
    fields: chartFields,
    build: buildChart,
  },
  {
    id: "table",
    cat: "data",
    sub: SUB.tables,
    fr: "Tableau",
    en: "Table",
    hintFr: "Lignes, colonnes et en-têtes",
    hintEn: "Rows, columns and headers",
    keywords: "tableau table grille données rows colonnes",
    icon: Table2,
    fields: [
      { key: "rows", type: "number", fr: "Lignes", en: "Rows", min: 2, max: 30, default: 5 },
      { key: "cols", type: "number", fr: "Colonnes", en: "Columns", min: 1, max: 10, default: 3 },
      {
        key: "header",
        type: "select",
        fr: "En-tête",
        en: "Header row",
        default: "yes",
        options: [
          { value: "yes", fr: "Oui", en: "Yes" },
          { value: "no", fr: "Non", en: "No" },
        ],
      },
    ],
    build: buildTable,
  },
  {
    id: "orgchart",
    cat: "diagrams",
    sub: SUB.flows,
    fr: "Organigramme",
    en: "Flowchart",
    hintFr: "Blocs et relations hiérarchiques",
    hintEn: "Boxes and hierarchy",
    keywords: "organigramme flowchart blocs niveaux relations",
    icon: Network,
    fields: [
      { key: "title", type: "text", fr: "Bloc principal", en: "Root block", default: "Bloc principal" },
      { key: "branches", type: "number", fr: "Sous-blocs", en: "Child blocks", min: 0, max: 10, default: 3 },
    ],
    build: buildOrgchart,
  },
  {
    id: "mindmap",
    cat: "diagrams",
    sub: SUB.flows,
    fr: "Carte mentale",
    en: "Mind map",
    hintFr: "Idée centrale et branches",
    hintEn: "Central idea and branches",
    keywords: "carte mentale mindmap idée branches",
    icon: Brain,
    fields: [
      { key: "central", type: "text", fr: "Idée centrale", en: "Central idea", default: "Idée centrale" },
      { key: "branches", type: "number", fr: "Branches", en: "Branches", min: 0, max: 10, default: 4 },
    ],
    build: buildMindmap,
  },
  {
    id: "timeline",
    cat: "diagrams",
    sub: SUB.time,
    fr: "Frise chronologique",
    en: "Timeline",
    hintFr: "Dates, échelle et orientation",
    hintEn: "Dates, scale and orientation",
    keywords: "frise chronologie timeline dates périodes",
    icon: Timer,
    fields: [
      {
        key: "orientation",
        type: "select",
        fr: "Orientation",
        en: "Orientation",
        default: "horizontal",
        options: [
          { value: "horizontal", fr: "Horizontale", en: "Horizontal" },
          { value: "vertical", fr: "Verticale", en: "Vertical" },
        ],
      },
      {
        key: "scale",
        type: "select",
        fr: "Échelle",
        en: "Scale",
        default: "proportional",
        options: [
          { value: "proportional", fr: "Proportionnelle aux dates", en: "Proportional to dates" },
          { value: "regular", fr: "Régulière", en: "Even spacing" },
        ],
      },
      { key: "events", type: "number", fr: "Événements", en: "Events", min: 1, max: 16, default: 4 },
    ],
    build: buildTimeline,
  },
  {
    id: "figure",
    cat: "geometry",
    sub: SUB.figures,
    fr: "Figure géométrique",
    en: "Geometric figure",
    hintFr: "Type, dimensions et mesures",
    hintEn: "Type, dimensions and measurements",
    keywords: "figure géométrie triangle carré cercle rectangle dimensions",
    icon: Shapes,
    fields: [
      {
        key: "shape",
        type: "select",
        fr: "Type de figure",
        en: "Figure type",
        default: "rect",
        options: [
          { value: "rect", fr: "Rectangle", en: "Rectangle" },
          { value: "square", fr: "Carré", en: "Square" },
          { value: "triangle", fr: "Triangle", en: "Triangle" },
          { value: "circle", fr: "Cercle", en: "Circle" },
          { value: "ellipse", fr: "Ellipse", en: "Ellipse" },
          { value: "diamond", fr: "Losange", en: "Diamond" },
          { value: "hexagon", fr: "Hexagone", en: "Hexagon" },
        ],
      },
      { key: "width", type: "number", fr: "Largeur (px)", en: "Width (px)", min: 20, max: 2000, default: 280 },
      { key: "height", type: "number", fr: "Hauteur (px)", en: "Height (px)", min: 20, max: 2000, default: 200 },
    ],
    build: buildShape,
  },
  {
    id: "geometry",
    cat: "geometry",
    sub: SUB.figures,
    fr: "Construction dynamique",
    en: "Dynamic construction",
    hintFr: "Points, segments, angles et mesures",
    hintEn: "Points, segments, angles and measurements",
    keywords: "géométrie dynamique points segments angles mesures",
    icon: Ruler,
    build: () => [createElement("geometry", { w: 640, h: 440 })],
  },
  {
    id: "sim-lens",
    cat: "science",
    sub: SUB.simulations,
    fr: "Lentille mince",
    en: "Thin lens",
    hintFr: "Optique : distances et image",
    hintEn: "Optics: distances and image",
    keywords: "simulation optique lentille physique",
    icon: Atom,
    build: () => [createElement("sim", { sim: { kind: "lens" }, w: 760, h: 480 })],
  },
  {
    id: "sim-motion",
    cat: "science",
    sub: SUB.simulations,
    fr: "Mouvement rectiligne",
    en: "Linear motion",
    hintFr: "Vitesse, temps et distance",
    hintEn: "Speed, time and distance",
    keywords: "simulation mouvement vitesse cinématique",
    icon: Atom,
    build: () => [createElement("sim", { sim: { kind: "motion" }, w: 760, h: 480 })],
  },
  {
    id: "sim-circuit",
    cat: "science",
    sub: SUB.simulations,
    fr: "Circuit électrique",
    en: "Electric circuit",
    hintFr: "Tension, résistance et intensité",
    hintEn: "Voltage, resistance and current",
    keywords: "simulation circuit électricité tension intensité",
    icon: Atom,
    build: () => [createElement("sim", { sim: { kind: "circuit" }, w: 760, h: 480 })],
  },
  {
    id: "formula",
    cat: "science",
    sub: SUB.math,
    fr: "Formule mathématique",
    en: "Math formula",
    hintFr: "Expression saisie, calcul déterministe",
    hintEn: "Typed expression, deterministic evaluation",
    keywords: "formule maths équation sigma",
    icon: Sigma,
    fields: [{ key: "expr", type: "text", fr: "Expression", en: "Expression", default: "" }],
    build: (values) => [createElement("formula", { formula: { expr: values.expr || "" }, w: 340, h: 96 })],
  },
  {
    id: "text",
    cat: "visuals",
    sub: SUB.texts,
    fr: "Zone de texte",
    en: "Text box",
    hintFr: "Titre, paragraphe ou étiquette",
    hintEn: "Title, paragraph or label",
    keywords: "texte text titre paragraphe étiquette",
    icon: Type,
    fields: [
      { key: "text", type: "text", fr: "Texte", en: "Text", default: "" },
      { key: "size", type: "number", fr: "Taille", en: "Size", min: 10, max: 120, default: 28 },
    ],
    build: (values) => [
      createElement("text", {
        text: values.text || "",
        w: 360,
        h: 64,
        style: { fontSize: clamp(values.size, 10, 120) },
      }),
    ],
  },
  {
    id: "button",
    cat: "visuals",
    sub: SUB.texts,
    fr: "Bouton",
    en: "Button",
    hintFr: "Action, interaction ou navigation",
    hintEn: "Action, interaction or navigation",
    keywords: "bouton button action clic",
    icon: MousePointerClick,
    fields: [{ key: "label", type: "text", fr: "Libellé", en: "Label", default: "" }],
    build: (values) => [createElement("button", { text: values.label || "" })],
  },
  {
    id: "quiz",
    cat: "interactive",
    sub: SUB.blocks,
    fr: "QCM",
    en: "Quiz",
    hintFr: "Questions, réponses et correction",
    hintEn: "Questions, answers and grading",
    keywords: "qcm quiz questions réponses points",
    icon: ListChecks,
    fields: [
      { key: "questions", type: "number", fr: "Questions", en: "Questions", min: 1, max: 20, default: 1 },
      { key: "options", type: "number", fr: "Réponses par question", en: "Answers per question", min: 2, max: 6, default: 3 },
    ],
    build: buildQuiz,
  },
  {
    id: "legend",
    cat: "interactive",
    sub: SUB.blocks,
    fr: "Légende",
    en: "Legend",
    hintFr: "Symboles et intitulés",
    hintEn: "Symbols and labels",
    keywords: "légende legend symboles",
    icon: ListOrdered,
    fields: [
      { key: "title", type: "text", fr: "Titre", en: "Title", default: "Légende" },
      { key: "items", type: "number", fr: "Éléments", en: "Items", min: 1, max: 12, default: 3 },
    ],
    build: buildLegend,
  },
];