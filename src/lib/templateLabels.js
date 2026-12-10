/** Titres et descriptions bilingues des modèles réellement disponibles. */
export const TEMPLATE_TEXT = {
  blank: {
    title: { fr: "Page blanche", en: "Blank page" },
    text: { fr: "Un espace vide pour tout construire librement.", en: "An empty space to build anything." },
  },
  world: {
    title: { fr: "Carte du monde", en: "World map" },
    text: { fr: "Contours seuls, pays coloriables un par un.", en: "Outlines only, countries colourable one by one." },
  },
  france: {
    title: { fr: "Carte de France", en: "Map of France" },
    text: { fr: "Régions ou départements, fond vierge.", en: "Regions or departments, blank background." },
  },
  europe: {
    title: { fr: "Carte de l'Europe", en: "Map of Europe" },
    text: { fr: "Cadrage européen, pays sélectionnables.", en: "European framing, selectable countries." },
  },
  "geo-sketch": {
    title: { fr: "Croquis de géographie", en: "Geography sketch" },
    text: { fr: "Fond et repères vides pour un croquis.", en: "Blank background and markers for a sketch." },
  },
  history: {
    title: { fr: "Carte historique", en: "Historical map" },
    text: { fr: "Recherche par année, période ou zone.", en: "Search by year, period or area." },
  },
  science: {
    title: { fr: "Schéma scientifique", en: "Science diagram" },
    text: { fr: "Blocs, flèches et étiquettes à composer.", en: "Blocks, arrows and labels to compose." },
  },
  mindmap: {
    title: { fr: "Carte mentale", en: "Mind map" },
    text: { fr: "Une idée centrale et ses branches.", en: "A central idea and its branches." },
  },
  timeline: {
    title: { fr: "Frise chronologique", en: "Timeline" },
    text: { fr: "Un axe vide pour des dates et des repères.", en: "An empty axis for dates and markers." },
  },
  chart: {
    title: { fr: "Graphique", en: "Chart" },
    text: { fr: "Barres, courbes, secteurs ou nuage de points.", en: "Bars, lines, pie or scatter." },
  },
  geometry: {
    title: { fr: "Figure géométrique", en: "Geometry figure" },
    text: { fr: "Formes, segments et mesures au clavier.", en: "Shapes, segments and measurements." },
  },
  interactive: {
    title: { fr: "Carte à animer", en: "Animated map" },
    text: { fr: "Carte au choix, étapes et interactions.", en: "Map of your choice, steps and interactions." },
  },
  orgchart: {
    title: { fr: "Organigramme", en: "Organizational chart" },
    text: { fr: "Organisez vos idées, équipes ou processus avec des blocs et des liens personnalisables.", en: "Organize ideas, teams or processes with customizable blocks and connections." },
  },
  data: {
    title: { fr: "Tableau et graphique", en: "Table and chart" },
    text: { fr: "Saisissez vos données dans un tableau et représentez-les sous forme de graphique.", en: "Enter your data in a table and visualize it as a chart." },
  },
};

export const TEMPLATE_CATEGORIES = [
  { id: "Essentiel", label: { fr: "Essentiel", en: "Essentials" } },
  { id: "Cartes", label: { fr: "Cartes", en: "Maps" } },
  { id: "Croquis", label: { fr: "Croquis", en: "Sketches" } },
  { id: "Schémas", label: { fr: "Schémas", en: "Diagrams" } },
  { id: "Interactif", label: { fr: "Interactif", en: "Interactive" } },
];

export function templateText(id) {
  return TEMPLATE_TEXT[id] || { title: { fr: id, en: id }, text: { fr: "", en: "" } };
}