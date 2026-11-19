import { createDoc, createElement, createLayer, uid } from "./model";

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

function legendItem(label, shape, color) {
  return { id: uid(), label, shape, color };
}

function snapshotOf(page) {
  return {
    elements: page.elements.map((el) => ({
      id: el.id,
      visible: el.visible,
      x: el.x,
      y: el.y,
      w: el.w,
      h: el.h,
      rotation: el.rotation,
      opacity: el.opacity,
      text: el.text,
      fill: el.style?.fill,
    })),
    layers: page.layers.map((l) => ({ id: l.id, visible: l.visible, opacity: l.opacity })),
  };
}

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
    description: "Fond de carte mondial vectoriel, prêt à colorier.",
    category: "Cartes",
    subject: "Géographie",
    cover: "#1d4ed8",
    build: () =>
      buildDoc({
        layers: ["Fond de carte", "Annotations"],
        elements: ([fond, anno]) => [
          createElement("text", {
            layerId: fond,
            x: 64,
            y: 32,
            w: 720,
            h: 56,
            text: "Carte du monde",
            style: { fontSize: 36, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "Fond de carte — Monde",
            mapId: "world",
            x: 64,
            y: 104,
            w: 880,
            h: 540,
            map: { showNames: false, showBorders: true },
          }),
          createElement("legend", {
            layerId: anno,
            x: 972,
            y: 104,
            w: 244,
            h: 250,
            legend: {
              title: "Légende",
              items: [
                legendItem("Espace étudié", "square", "#1d4ed8"),
                legendItem("Flux principal", "line", "#0e9f8a"),
                legendItem("Métropole", "circle", "#c8433f"),
              ],
            },
          }),
        ],
      }),
  },
  {
    id: "france",
    title: "Carte de France",
    description: "Départements vectoriels, sélectionnables un par un.",
    category: "Cartes",
    subject: "Géographie",
    cover: "#0e9f8a",
    build: () =>
      buildDoc({
        layers: ["Fond de carte", "Territoires", "Annotations"],
        elements: ([fond, terr, anno]) => [
          createElement("text", {
            layerId: fond,
            x: 64,
            y: 32,
            w: 620,
            h: 56,
            text: "La France : un territoire organisé",
            style: { fontSize: 32, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "France — départements",
            mapId: "france-dept",
            x: 72,
            y: 108,
            w: 540,
            h: 560,
          }),
          createElement("map", {
            layerId: terr,
            name: "Territoires coloriés",
            mapId: "france-dept",
            x: 72,

            y: 108,
            w: 540,
            h: 560,
            map: {
              showBorders: false,
              baseColor: "transparent",
              fills: { "75": "#1d4ed8", "13": "#0e9f8a", "69": "#e8863c", "31": "#6b4fa0", "44": "#2f8f4e" },
            },
            style: { fill: "transparent", stroke: "none" },
          }),
          createElement("legend", {
            layerId: anno,
            x: 660,
            y: 120,
            w: 280,
            h: 260,
            legend: {
              title: "Légende",
              items: [
                legendItem("Métropoles majeures", "square", "#1d4ed8"),
                legendItem("Littoraux attractifs", "square", "#0e9f8a"),
                legendItem("Axes industriels", "square", "#e8863c"),
              ],
            },
          }),
        ],
      }),
  },
  {
    id: "europe",
    title: "Carte de l'Europe",
    description: "Cadrage européen avec pays sélectionnables.",
    category: "Cartes",
    subject: "Géographie",
    cover: "#6b4fa0",
    build: () =>
      buildDoc({
        layers: ["Fond de carte", "Annotations"],
        elements: ([fond, anno]) => [
          createElement("text", {
            layerId: fond,
            x: 64,
            y: 32,
            w: 720,
            h: 56,
            text: "L'Europe, un espace en construction",
            style: { fontSize: 32, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "Europe",
            mapId: "europe",
            x: 64,
            y: 104,
            w: 880,
            h: 560,
            map: {
              fills: { FRA: "#1d4ed8", DEU: "#0e9f8a", ITA: "#e8863c", ESP: "#f2c14e", POL: "#6b4fa0" },
              showNames: true,
            },
          }),
          createElement("legend", {
            layerId: anno,
            x: 972,
            y: 104,
            w: 244,
            h: 220,
            legend: {
              title: "Légende",
              items: [
                legendItem("États fondateurs", "square", "#1d4ed8"),
                legendItem("Élargissements récents", "square", "#0e9f8a"),
                legendItem("Frontières", "line", "#0b1b33"),
              ],
            },
          }),
        ],
      }),
  },
  {
    id: "geo-sketch",
    title: "Croquis de géographie",
    description: "Croquis complet : territoires, flux, figurés et légende.",
    category: "Croquis",
    subject: "Géographie",
    cover: "#0b1b33",
    build: () => {
      const doc = buildDoc({
        layers: ["Fond de carte", "Territoires", "Flux", "Légende"],
        elements: ([fond, terr, flux, leg]) => [
          createElement("text", {
            layerId: fond,
            x: 56,
            y: 28,
            w: 760,
            h: 48,
            text: "La mondialisation des échanges",
            style: { fontSize: 30, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "Monde",
            mapId: "world",
            x: 56,
            y: 96,
            w: 800,
            h: 500,
          }),
          createElement("map", {
            layerId: terr,
            name: "Pôles de la triade",
            mapId: "world",
            x: 56,
            y: 96,
            w: 800,
            h: 500,
            map: {
              showBorders: false,
              baseColor: "transparent",
              fills: { USA: "#1d4ed8", DEU: "#1d4ed8", FRA: "#1d4ed8", GBR: "#1d4ed8", JPN: "#1d4ed8", CHN: "#e8863c", IND: "#e8863c", BRA: "#2f8f4e" },
            },
            style: { fill: "transparent", stroke: "none" },
          }),
          arrow(flux, 300, 330, 620, 300, { curve: 0.35, stroke: "#0e9f8a", strokeWidth: 3.5, name: "Flux transatlantique" }),
          arrow(flux, 640, 300, 880, 380, { curve: 0.3, stroke: "#0e9f8a", strokeWidth: 3, dash: "dash" }),
          arrow(flux, 330, 360, 700, 470, { curve: 0.4, stroke: "#c8433f", strokeWidth: 2.5 }),
          createElement("legend", {
            layerId: leg,
            x: 890,
            y: 96,
            w: 320,
            h: 330,
            legend: {
              title: "Légende",
              items: [
                legendItem("Pôles de la Triade", "square", "#1d4ed8"),
                legendItem("Puissances émergentes", "square", "#e8863c"),
                legendItem("Flux majeurs", "line", "#0e9f8a"),
                legendItem("Flux secondaires", "line", "#c8433f"),
              ],
            },
          }),
          createElement("text", {
            layerId: leg,
            x: 890,
            y: 450,
            w: 320,
            h: 90,
            text: "Les échanges se concentrent entre trois pôles dominants.",
            style: { fontSize: 15, fontWeight: "500", fill: "#3d4d63" },
          }),
        ],
      });
      return doc;
    },
  },
  {
    id: "history",
    title: "Carte historique",
    description: "Empires, frontières et déplacements de troupes.",
    category: "Cartes",
    subject: "Histoire",
    cover: "#8c2f39",
    build: () =>
      buildDoc({
        layers: ["Fond de carte", "Empires", "Mouvements", "Annotations"],
        elements: ([fond, emp, mvt, anno]) => [
          createElement("text", {
            layerId: fond,
            x: 56,
            y: 28,
            w: 800,
            h: 48,
            text: "L'Europe napoléonienne en 1812",
            style: { fontSize: 30, fontWeight: "800" },
          }),
          createElement("map", {
            layerId: fond,
            name: "Europe",
            mapId: "europe",
            x: 56,
            y: 96,
            w: 820,
            h: 520,
            map: { showNames: true },
          }),
          createElement("map", {
            layerId: emp,
            name: "Empire français",
            mapId: "europe",
            x: 56,
            y: 96,
            w: 820,
            h: 520,
            map: {
              showBorders: false,
              baseColor: "transparent",
              fills: { FRA: "#8c2f39", ITA: "#c8433f", ESP: "#c8433f", DEU: "#e8863c", POL: "#e8863c" },
            },
            style: { fill: "transparent", stroke: "none" },
          }),
          arrow(mvt, 420, 330, 900, 240, { curve: 0.3, stroke: "#0b1b33", strokeWidth: 4, dash: "dash", name: "Campagne de Russie" }),
          createElement("legend", {
            layerId: anno,
            x: 908,
            y: 110,
            w: 300,
            h: 250,
            legend: {
              title: "Légende",
              items: [
                legendItem("Empire français", "square", "#8c2f39"),
                legendItem("États vassaux", "square", "#e8863c"),
                legendItem("Mouvements de troupes", "line", "#0b1b33"),
              ],
            },
          }),
          createElement("timeline", {
            layerId: anno,
            x: 56,
            y: 630,
            w: 1140,
            h: 70,
            timeline: {
              title: "",
              events: [
                { id: uid(), year: "1799", label: "Consulat" },
                { id: uid(), year: "1804", label: "Empire" },
                { id: uid(), year: "1812", label: "Russie" },
                { id: uid(), year: "1815", label: "Waterloo" },
              ],
            },
            style: { fill: "#ffffff", stroke: "#dbe3ee" },
          }),
        ],
      }),
  },
  {
    id: "science",
    title: "Schéma scientifique",
    description: "Cycle de l'eau : formes, flèches et étiquettes.",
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
    description: "Une idée centrale et ses branches.",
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
    description: "Repères datés, modifiables et réutilisables.",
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
    description: "Barres, courbes, secteurs ou nuage de points.",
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
    description: "Formes, mesures et annotations.",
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
    title: "Carte interactive",
    description: "Bouton qui révèle les flux et fiche explicative au clic.",
    category: "Interactif",
    subject: "Géographie",
    cover: "#1d4ed8",
    build: () => {
      const doc = buildDoc({
        layers: ["Fond de carte", "Flux", "Interactions"],
        elements: ([fond, flux, inter]) => {
          const flux1 = arrow(flux, 420, 300, 620, 220, {
            curve: 0.3,
            stroke: "#0e9f8a",
            strokeWidth: 4,
            name: "Flux Paris — Lille",
          });
          const flux2 = arrow(flux, 430, 320, 480, 470, {
            curve: 0.35,
            stroke: "#c8433f",
            strokeWidth: 4,
            name: "Flux Paris — Bordeaux",
          });
          flux1.visible = false;
          flux2.visible = false;

          const city = createElement("shape", {
            layerId: inter,
            shape: "city",
            x: 392,
            y: 286,
            w: 34,
            h: 34,
            name: "Paris",
            style: { fill: "#0b1b33", stroke: "#ffffff", strokeWidth: 2 },
          });
          city.popup = {
            title: "Paris",
            text: "Capitale politique et économique de la France, Paris concentre 2,1 millions d'habitants et commande une aire urbaine de plus de 13 millions.",
            image: "",
          };
          city.interactions = [
            {
              id: uid(),
              trigger: "click",
              actions: [{ id: uid(), type: "popup", target: city.id }],
            },
          ];

          const button = createElement("button", {
            layerId: inter,
            x: 940,
            y: 540,
            w: 250,
            h: 56,
            text: "Afficher les flux",
            style: { fill: "#1d4ed8", stroke: "#1d4ed8", textColor: "#ffffff", fontSize: 16, fontWeight: "700", align: "center" },
          });
          button.interactions = [
            {
              id: uid(),
              trigger: "click",
              actions: [
                { id: uid(), type: "toggle", targets: [flux1.id, flux2.id] },
                { id: uid(), type: "setColor", target: button.id, value: "#0e9f8a" },
              ],
            },
          ];

          return [
            createElement("text", {
              layerId: fond,
              x: 56,
              y: 28,
              w: 760,
              h: 48,
              text: "Paris et ses connexions",
              style: { fontSize: 30, fontWeight: "800" },
            }),
            createElement("map", { layerId: fond, mapId: "france-dept", x: 240, y: 90, w: 700, h: 580, name: "France" }),
            flux1,
            flux2,
            city,
            button,
            createElement("text", {
              layerId: inter,
              x: 940,
              y: 600,
              w: 250,
              h: 60,
              text: "Cliquez sur Paris pour ouvrir sa fiche.",
              style: { fontSize: 13, fontWeight: "500", align: "center" },
            }),
          ];
        },
      });
      const page = doc.pages[0];
      const visibleSnapshot = snapshotOf(page);
      page.elements = page.elements.map((el) => ({ ...el, visible: el.name?.startsWith("Flux") ? true : el.visible }));
      const hiddenSnapshot = snapshotOf(page);
      page.elements = page.elements.map((el) => ({ ...el, visible: el.name?.startsWith("Flux") ? false : el.visible }));
      page.steps = [
        { id: uid(), name: "Étape 1 — carte muette", snapshot: snapshotOf(page) },
        { id: uid(), name: "Étape 2 — flux révélés", snapshot: visibleSnapshot },
        { id: uid(), name: "Étape 3 — tout affiché", snapshot: hiddenSnapshot },
      ];
      return doc;
    },
  },
];

export function templateById(id) {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}