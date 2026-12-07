export const APP_NAME = "VDCrafts";

/**
 * Source unique des formats de support. Utilisée par la création de projet et
 * par le panneau « Format » de l'éditeur : un seul endroit à maintenir.
 * `ratio` sert uniquement à proposer l'orientation pertinente.
 */
export const PAGE_PRESETS = [
  { id: "story", label: "Story / Reels 9:16", width: 1080, height: 1920, ratio: "9:16" },
  { id: "portrait45", label: "Portrait 4:5", width: 1080, height: 1350, ratio: "4:5" },
  { id: "post", label: "Post carré 1:1", width: 1080, height: 1080, ratio: "1:1" },
  { id: "square", label: "Carré", width: 1000, height: 1000, ratio: "1:1" },
  { id: "hd", label: "Vidéo Full HD 16:9", width: 1920, height: 1080, ratio: "16:9" },
  { id: "wide", label: "Écran 16:9", width: 1280, height: 720, ratio: "16:9" },
  { id: "classic", label: "Classique 4:3", width: 1200, height: 900, ratio: "4:3" },
  { id: "a4l", label: "A4 paysage", width: 1123, height: 794, ratio: "A4" },
  { id: "a4p", label: "A4 portrait", width: 794, height: 1123, ratio: "A4" },
  { id: "a3l", label: "A3 paysage", width: 1587, height: 1123, ratio: "A3" },
  { id: "a3p", label: "A3 portrait", width: 1123, height: 1587, ratio: "A3" },
  { id: "poster", label: "Affiche A2", width: 1191, height: 1684, ratio: "A2" },
  { id: "banner", label: "Bannière", width: 1200, height: 628, ratio: "bannière" },
];

/** Format correspondant exactement à des dimensions, ou null. */
export function presetForSize(width, height) {
  return PAGE_PRESETS.find((p) => p.width === width && p.height === height) || null;
}

export const PALETTE = [
  { name: "Bleu nuit", value: "#0b1b33" },
  { name: "Bleu", value: "#1d4ed8" },
  { name: "Bleu clair", value: "#5b8def" },
  { name: "Azur", value: "#8fb8e8" },
  { name: "Turquoise", value: "#0e9f8a" },
  { name: "Vert", value: "#2f8f4e" },
  { name: "Vert clair", value: "#a8c97f" },
  { name: "Jaune", value: "#f2c14e" },
  { name: "Orange", value: "#e8863c" },
  { name: "Rouge", value: "#c8433f" },
  { name: "Bordeaux", value: "#8c2f39" },
  { name: "Violet", value: "#6b4fa0" },
  { name: "Brun", value: "#8a6a4a" },
  { name: "Gris", value: "#8a97a8" },
  { name: "Blanc", value: "#ffffff" },
];

export const MAP_COLORS = ["#dbe6f2", "#c9d8e9", "#e9eef6", "#f4f7fb"];

export const FONTS = [
  { label: "Manrope", value: "Manrope, sans-serif" },
  { label: "Instrument Serif", value: "'Instrument Serif', Georgia, serif" },
  { label: "Georgia", value: "Georgia, 'Times New Roman', serif" },
  { label: "Système", value: "ui-sans-serif, system-ui, sans-serif" },
  { label: "Monospace", value: "ui-monospace, SFMono-Regular, monospace" },
];

export const POINT_FIGURES = [
  { kind: "circle", label: "Cercle plein" },
  { kind: "ring", label: "Cercle vide" },
  { kind: "square", label: "Carré" },
  { kind: "rect", label: "Rectangle" },
  { kind: "triangle", label: "Triangle" },
  { kind: "diamond", label: "Losange" },
  { kind: "star", label: "Étoile" },
  { kind: "point", label: "Point" },
  { kind: "cross", label: "Croix" },
  { kind: "hexagon", label: "Hexagone" },
  { kind: "ellipse", label: "Ellipse" },
  { kind: "parallelogram", label: "Parallélogramme" },
  { kind: "city", label: "Ville" },
  { kind: "port", label: "Port" },
  { kind: "airport", label: "Aéroport" },
  { kind: "industry", label: "Industrie" },
  { kind: "military", label: "Symbole militaire" },
];

export const LINE_FIGURES = [
  { label: "Ligne simple", props: { arrowStart: false, arrowEnd: false, dash: "none", curve: 0 } },
  { label: "Flèche", props: { arrowStart: false, arrowEnd: true, dash: "none", curve: 0 } },
  { label: "Double flèche", props: { arrowStart: true, arrowEnd: true, dash: "none", curve: 0 } },
  { label: "Flèche courbe", props: { arrowStart: false, arrowEnd: true, dash: "none", curve: 0.45 } },
  { label: "Ligne pointillée", props: { arrowStart: false, arrowEnd: false, dash: "dot", curve: 0 } },
  { label: "Ligne en tirets", props: { arrowStart: false, arrowEnd: false, dash: "dash", curve: 0 } },
  { label: "Frontière", props: { arrowStart: false, arrowEnd: false, dash: "long", curve: 0, strokeWidth: 2.6 } },
  { label: "Flux migratoire", props: { arrowStart: false, arrowEnd: true, dash: "dash", curve: 0.4 } },
  { label: "Flux commercial", props: { arrowStart: false, arrowEnd: true, dash: "none", curve: 0.4 } },
  { label: "Route terrestre", props: { arrowStart: false, arrowEnd: false, dash: "dash", curve: 0.2, strokeWidth: 3 } },
  { label: "Route maritime", props: { arrowStart: false, arrowEnd: true, dash: "dot", curve: 0.5 } },
  { label: "Ligne brisée", props: { arrowStart: false, arrowEnd: false, dash: "none", curve: 0, zigzag: true } },
];

export const SURFACE_FIGURES = [
  { label: "Aplati de couleur", pattern: "none" },
  { label: "Hachures horizontales", pattern: "hatch-h" },
  { label: "Hachures verticales", pattern: "hatch-v" },
  { label: "Hachures diagonales", pattern: "hatch-d" },
  { label: "Hachures croisées", pattern: "cross" },
  { label: "Motif à points", pattern: "dots" },
  { label: "Dégradé", pattern: "gradient" },
  { label: "Zone transparente", pattern: "none", fillOpacity: 0.25 },
];

export const PATTERNS = [
  { value: "none", label: "Aucun (aplat)" },
  { value: "hatch-h", label: "Hachures horizontales" },
  { value: "hatch-v", label: "Hachures verticales" },
  { value: "hatch-d", label: "Hachures diagonales" },
  { value: "cross", label: "Hachures croisées" },
  { value: "dots", label: "Points" },
  { value: "gradient", label: "Dégradé" },
];

export const DASHES = [
  { value: "none", label: "Continu", dasharray: null },
  { value: "dot", label: "Pointillé", dasharray: "1 5" },
  { value: "dash", label: "Tirets", dasharray: "9 6" },
  { value: "long", label: "Longs tirets", dasharray: "16 7" },
  { value: "dashdot", label: "Tiret-point", dasharray: "12 5 2 5" },
];

export function dashArray(value) {
  return DASHES.find((d) => d.value === value)?.dasharray || null;
}

/**
 * Fonds vectoriels disponibles. `origin` reprend la source réellement utilisée
 * par le chargeur de cartes ; `license` reste vide quand elle n'est pas
 * documentée dans l'application (aucune licence n'est inventée).
 */
export const MAPS = [
  { id: "world", label: "Monde", detail: "Pays du monde entier", source: "world", origin: "johan/world.geo.json", license: "" },
  { id: "europe", label: "Europe", detail: "Cadrage européen", source: "europe", origin: "johan/world.geo.json", license: "" },
  { id: "france-reg", label: "France — régions", detail: "13 régions métropolitaines", source: "france-reg", origin: "gregoiredavid/france-geojson", license: "" },
  { id: "france-dept", label: "France — départements", detail: "96 départements", source: "france-dept", origin: "gregoiredavid/france-geojson", license: "" },
];

export const TRIGGERS = [
  { value: "click", label: "Clic" },
  { value: "dblclick", label: "Double-clic" },
  { value: "hover", label: "Survol de la souris" },
  { value: "step", label: "Passage à une étape" },
  { value: "delay", label: "Automatique après un délai" },
  { value: "key", label: "Raccourci clavier" },
];

export const ACTIONS = [
  { value: "toggle", label: "Afficher / masquer (alterner)", needsTarget: true },
  { value: "show", label: "Afficher un élément", needsTarget: true },
  { value: "hide", label: "Masquer un élément", needsTarget: true },
  { value: "toggleLayer", label: "Afficher / masquer un calque", needsLayer: true },
  { value: "setColor", label: "Modifier une couleur", needsTarget: true, needsValue: "color" },
  { value: "setOpacity", label: "Modifier la transparence", needsTarget: true, needsValue: "number" },
  { value: "move", label: "Déplacer un élément", needsTarget: true, needsValue: "point" },
  { value: "rotate", label: "Faire pivoter un élément", needsTarget: true, needsValue: "number" },
  { value: "setSize", label: "Modifier une taille", needsTarget: true, needsValue: "size" },
  { value: "popup", label: "Ouvrir une fenêtre explicative", needsTarget: true },
  { value: "animate", label: "Lancer une animation", needsTarget: true },
  { value: "gotoPage", label: "Passer à une autre page", needsValue: "page" },
  { value: "gotoStep", label: "Passer à une étape", needsValue: "step" },
  { value: "zoom", label: "Zoomer sur une zone", needsTarget: true },
  { value: "reset", label: "Réinitialiser le support", needsValue: "none" },
];

export const ANIMATIONS = [
  { value: "fadeIn", label: "Apparition (fondu)" },
  { value: "fadeOut", label: "Disparition (fondu)" },
  { value: "slideIn", label: "Déplacement" },
  { value: "grow", label: "Agrandissement" },
  { value: "shrink", label: "Réduction" },
  { value: "spin", label: "Rotation" },
  { value: "blink", label: "Clignotement" },
  { value: "draw", label: "Dessin progressif" },
  { value: "pulse", label: "Pulsation" },
  { value: "colorShift", label: "Changement de couleur" },
  { value: "slideUp", label: "Montée" },
  { value: "zoomOut", label: "Recul" },
];

export const ANIMATION_TRIGGERS = [
  { value: "auto", label: "À l'arrivée sur l'étape" },
  { value: "manual", label: "Manuel (via une interaction)" },
];

export const PAGE_TRANSITIONS = [
  { value: "none", label: "Aucune" },
  { value: "fade", label: "Fondu" },
  { value: "slide", label: "Glissement" },
  { value: "zoom", label: "Zoom" },
  { value: "rise", label: "Montée" },
];

export const QUIZ_TYPES = [
  { value: "single", label: "Choix unique" },
  { value: "multiple", label: "Choix multiple" },
  { value: "truefalse", label: "Vrai / Faux" },
  { value: "short", label: "Réponse courte" },
];

export const EASINGS = [
  { value: "ease", label: "Fluide" },
  { value: "linear", label: "Linéaire" },
  { value: "ease-in-out", label: "Doux (entrée/sortie)" },
  { value: "ease-out", label: "Décélération" },
];

export const ICON_SHAPES = [
  { value: "tree", label: "Arbre" },
  { value: "factory", label: "Usine" },
  { value: "building", label: "Immeuble" },
  { value: "cloud", label: "Nuage" },
  { value: "sun", label: "Soleil" },
  { value: "mountain", label: "Montagne" },
  { value: "flag", label: "Drapeau" },
  { value: "boat", label: "Bateau" },
  { value: "plane", label: "Avion" },
  { value: "anchor", label: "Ancre" },
  { value: "drop", label: "Goutte" },
  { value: "leaf", label: "Feuille" },
];

export const SHAPE_TOOLS = [
  { tool: "rect", label: "Rectangle" },
  { tool: "ellipse", label: "Ellipse" },
  { tool: "triangle", label: "Triangle" },
  { tool: "diamond", label: "Losange" },
  { tool: "star", label: "Étoile" },
];

export const TOOL_LABELS = {
  select: "Sélection",
  pan: "Déplacer la vue",
  text: "Texte",
  draw: "Crayon",
  highlight: "Surligneur",
  eraser: "Gomme",
  line: "Ligne",
  arrow: "Flèche",
  curve: "Flèche courbe",
  polygon: "Zone libre",
  rect: "Rectangle",
  ellipse: "Ellipse",
  triangle: "Triangle",
  diamond: "Losange",
  star: "Étoile",
  point: "Point",
};

export const COVER_COLORS = [
  "#1d4ed8",
  "#0e9f8a",
  "#e8863c",
  "#6b4fa0",
  "#c8433f",
  "#0b1b33",
  "#2f8f4e",
  "#5b8def",
];