import { VIDEO_LESSONS } from "./videoLessons";
const SUBJECTS={geography:["Géographie","Geography"],design:["Création visuelle","Visual design"],astronomy:["Astronomie","Astronomy"],math:["Mathématiques","Mathematics"],biology:["SVT","Biology"],technology:["Technologie","Technology"],economics:["Économie","Economics"],history:["Histoire","History"]};
/**
 * Guides par type de support. Chaque guide décrit uniquement des outils
 * réellement présents dans l'éditeur et renvoie au modèle correspondant.
 */
export const GUIDES = [
 ...VIDEO_LESSONS.map(([slug,subject,template,fr,en,factsFr,factsEn])=>({slug,lesson:"topic",subject,schoolLevel:"general",difficulty:"beginner",template,title:{fr,en},category:{fr:SUBJECTS[subject][0],en:SUBJECTS[subject][1]},intro:{fr:factsFr[0],en:factsEn[0]},lessonSummary:{fr:"Animation · fiche · défi (6 questions)",en:"Animation · revision sheet · challenge (6 questions)"},steps:[]})),
 {slug:"dispersion-lumineuse",lesson:"dispersion",category:{fr:"Physique · Optique",en:"Physics · Optics"},template:"science",title:{fr:"Pourquoi un prisme sépare-t-il les couleurs ?",en:"Why does a prism separate colours?"},intro:{fr:"Explorez la réfraction et le spectre lumineux.",en:"Explore refraction and the light spectrum."},lessonSummary:{fr:"6 étapes · simulation · QCM (5 questions)",en:"6 steps · simulation · quiz (5 questions)"},steps:[]},
 {slug:"chute-resistance-air",lesson:"fall",category:{fr:"Physique · Mécanique",en:"Physics · Mechanics"},template:"science",title:{fr:"Pourquoi les objets ne tombent-ils pas toujours à la même vitesse ?",en:"Why do objects not always fall at the same speed?"},intro:{fr:"Comparez une chute dans le vide et dans l’air.",en:"Compare falling in vacuum and in air."},lessonSummary:{fr:"6 étapes · simulation · QCM (5 questions)",en:"6 steps · simulation · quiz (5 questions)"},steps:[]},
  {
    slug: "lentille-convergente",
    lesson: "lens",
    lessonSummary: { fr: "5 étapes · simulation interactive · quiz", en: "5 steps · interactive simulation · quiz" },
    category: { fr: "Physique · Optique", en: "Physics · Optics" },
    template: "science",
    title: { fr: "Pourquoi une lentille convergente renverse-t-elle une image ?", en: "Why does a converging lens invert an image?" },
    intro: { fr: "Suivez les rayons lumineux, déplacez l’objet et comprenez quand une image est réelle, renversée ou virtuelle. Un mini-cours interactif avec quiz, accessible sans compte.", en: "Follow light rays, move the object and understand when an image is real, inverted or virtual. An interactive mini-lesson with a quiz, no account required." },
    steps: [],
  },
  {
    slug: "carte-geographique",
    template: "france",
    title: { fr: "Créer une carte géographique", en: "Create a geographic map" },
    intro: {
      fr: "Partir d'un fond vectoriel fiable, colorier les territoires utiles et ajouter une légende lisible.",
      en: "Start from a reliable vector background, colour the relevant territories and add a readable legend.",
    },
    steps: [
      { fr: ["Choisir le fond", "Monde, Europe, France par régions ou départements : le support s'ouvre vierge, avec un titre modifiable."], en: ["Choose the background", "World, Europe, France by region or department: the file opens blank, with an editable title."] },
      { fr: ["Colorier les territoires", "Activez la peinture des territoires et cliquez sur chaque pays ou région. Le mode effacer retire une couleur, le mode cacher masque un territoire."], en: ["Colour territories", "Enable territory painting and click each country or region. Erase removes a colour, hide removes a territory."] },
      { fr: ["Ajouter les figurés et la légende", "Cercles proportionnels, flèches, hachures et étiquettes se posent par calque, puis s'expliquent dans une légende."], en: ["Add symbols and legend", "Proportional circles, arrows, hatching and labels go on their own layer, then get explained in a legend."] },
      { fr: ["Vérifier et présenter", "Masquez les frontières ou les noms si besoin, puis ouvrez le mode présentation pour tester la lisibilité."], en: ["Check and present", "Hide borders or names if needed, then open presentation mode to check readability."] },
    ],
  },
  {
    slug: "carte-historique",
    template: "history",
    title: { fr: "Créer une carte historique", en: "Create a historical map" },
    intro: {
      fr: "Rechercher une période documentée, puis construire un support vierge avec un titre qui précise l'espace et la date.",
      en: "Find a documented period, then build a blank file with a title stating the area and date.",
    },
    steps: [
      { fr: ["Rechercher une date ou une période", "Saisissez une année, une période ou une zone. VDCrafts propose les cartes réellement disponibles et signale les écarts."], en: ["Search a date or period", "Enter a year, a period or an area. VDCrafts offers the maps that actually exist and states the differences."] },
      { fr: ["Vérifier la correspondance", "Si aucune carte ne correspond vraiment, aucune carte approximative n'est proposée : vous pouvez importer votre propre fond."], en: ["Check the match", "If no map truly matches, no approximate map is offered: you can import your own background."] },
      { fr: ["Titrer et annoter", "Le titre indique l'espace et la période. Ajoutez ensuite les figurés et les repères utiles au raisonnement."], en: ["Title and annotate", "The title states the area and period. Then add the symbols and markers the reasoning needs."] },
    ],
  },
  {
    slug: "schema-scientifique",
    template: "science",
    title: { fr: "Créer un schéma scientifique", en: "Create a science diagram" },
    intro: {
      fr: "Représenter un cycle, une coupe ou une organisation avec des blocs, des flèches et des étiquettes.",
      en: "Represent a cycle, a cross-section or an organisation with blocks, arrows and labels.",
    },
    steps: [
      { fr: ["Poser les blocs", "Le modèle de schéma part d'une base vide : ajoutez les formes qui représentent chaque étape ou organe."], en: ["Place the blocks", "The diagram template starts blank: add the shapes that represent each stage or organ."] },
      { fr: ["Relier et orienter", "Lignes, flèches et flèches courbes indiquent le sens du cycle ou du flux. Chaque flèche reste modifiable."], en: ["Link and direct", "Lines, arrows and curved arrows show the direction of the cycle or flow. Every arrow stays editable."] },
      { fr: ["Étiqueter et expliquer", "Ajoutez les textes, puis une légende ou une fiche explicative pour les termes techniques."], en: ["Label and explain", "Add the texts, then a legend or explanation card for technical terms."] },
    ],
  },
  {
    slug: "graphique",
    template: "chart",
    title: { fr: "Créer un graphique", en: "Create a chart" },
    intro: {
      fr: "Transformer des données en barres, courbes, nuage de points ou secteurs, avec un titre et des libellés clairs.",
      en: "Turn data into bars, lines, a scatter plot or a pie chart, with a clear title and labels.",
    },
    steps: [
      { fr: ["Choisir le type", "Barres pour comparer, courbes pour une évolution, secteurs pour une répartition, nuage de points pour une corrélation."], en: ["Choose the type", "Bars to compare, lines for change, pie for shares, scatter for correlation."] },
      { fr: ["Saisir les données", "Chaque ligne du panneau Propriétés contient un libellé et une valeur. Le graphique se redessine immédiatement."], en: ["Enter the data", "Each row in the Properties panel holds a label and a value. The chart redraws immediately."] },
      { fr: ["Soigner la lecture", "Titre, unités et couleurs : une seule couleur par série suffit, et la source des données doit apparaître."], en: ["Make it readable", "Title, units and colours: one colour per series is enough, and the data source must appear."] },
    ],
  },
  {
    slug: "frise-chronologique",
    template: "timeline",
    title: { fr: "Créer une frise chronologique", en: "Create a timeline" },
    intro: {
      fr: "Aligner des dates et des événements sur un axe, avec des repères hiérarchisés.",
      en: "Line up dates and events on an axis, with clear milestones.",
    },
    steps: [
      { fr: ["Poser l'axe", "Le modèle de frise fournit un axe vide : réglez la période couverte et l'orientation."], en: ["Set the axis", "The timeline template gives an empty axis: set the period and orientation."] },
      { fr: ["Ajouter les événements", "Chaque date reçoit un libellé court. Les événements majeurs se distinguent par la taille ou la couleur."], en: ["Add events", "Each date gets a short label. Major events stand out through size or colour."] },
      { fr: ["Hiérarchiser", "Alignez les repères et répartissez-les pour éviter les chevauchements, puis ajoutez une échelle."], en: ["Prioritise", "Align and distribute the markers to avoid overlaps, then add a scale."] },
    ],
  },
  {
    slug: "carte-mentale",
    template: "mindmap",
    title: { fr: "Créer une carte mentale", en: "Create a mind map" },
    intro: {
      fr: "Organiser une idée centrale et ses branches, en gardant une hiérarchie visuelle claire.",
      en: "Organise a central idea and its branches while keeping a clear visual hierarchy.",
    },
    steps: [
      { fr: ["Placer l'idée centrale", "Un bloc au centre, un intitulé court. Le reste du support s'organise autour."], en: ["Place the central idea", "One block in the middle, one short title. The rest of the file is organised around it."] },
      { fr: ["Créer les branches", "Ajoutez les blocs secondaires puis reliez-les par des lignes ou des flèches courbes."], en: ["Create the branches", "Add secondary blocks then link them with lines or curved arrows."] },
      { fr: ["Regrouper et espacer", "Utilisez le groupement et la répartition équidistante pour garder un ensemble lisible."], en: ["Group and space", "Use grouping and equal distribution to keep the whole readable."] },
    ],
  },
  {
    slug: "figure-geometrique",
    template: "geometry",
    title: { fr: "Créer une figure géométrique", en: "Create a geometry figure" },
    intro: {
      fr: "Construire une figure précise avec des formes, des segments et des étiquettes.",
      en: "Build a precise figure with shapes, segments and labels.",
    },
    steps: [
      { fr: ["Choisir un cadre", "Le modèle de figure géométrique part d'une page vide, avec un titre modifiable."], en: ["Choose a frame", "The geometry template starts from a blank page with an editable title."] },
      { fr: ["Tracer la figure", "Formes, lignes et flèches se placent au clavier pour un positionnement exact, avec rotation et dimensions numériques."], en: ["Draw the figure", "Shapes, lines and arrows can be placed with the keyboard for exact positioning, with rotation and numeric sizes."] },
      { fr: ["Étiqueter", "Sommets, angles et mesures s'ajoutent en texte. Le contour des formes reste modifiable."], en: ["Label", "Vertices, angles and measurements are added as text. Shape outlines stay editable."] },
    ],
  },
  {
    slug: "presentation-animee",
    template: "interactive",
    title: { fr: "Créer une présentation animée", en: "Create an animated presentation" },
    intro: {
      fr: "Enchaîner des pages et des étapes, déclencher des animations et projeter en plein écran.",
      en: "Chain pages and steps, trigger animations and present full screen.",
    },
    steps: [
      { fr: ["Découper en pages", "Une page par idée. Chaque page garde ses calques et ses objets."], en: ["Split into pages", "One page per idea. Each page keeps its own layers and objects."] },
      { fr: ["Scénariser les étapes", "Les étapes mémorisent l'état de la scène pour dérouler un raisonnement, puis revenir au début."], en: ["Build the steps", "Steps record the scene state so a reasoning can unfold, then return to the start."] },
      { fr: ["Ajouter interactions et animations", "Clic, survol ou délai déclenchent une apparition, un déplacement, une fiche ou un changement de page."], en: ["Add interactions and animations", "Click, hover or delay trigger an appearance, a move, a card or a page change."] },
      { fr: ["Présenter", "Le mode plein écran propose navigation, zoom, déplacement et annotations au crayon."], en: ["Present", "Full-screen mode offers navigation, zoom, panning and pencil annotations."] },
    ],
  },
  {
    slug: "page-blanche",
    template: "blank",
    title: { fr: "Créer une affiche ou une infographie", en: "Create a poster or infographic" },
    intro: {
      fr: "Composer librement textes, formes, images et graphiques sur un format au choix.",
      en: "Freely compose text, shapes, images and charts on a format of your choice.",
    },
    steps: [
      { fr: ["Choisir le format", "Page blanche, format libre en px, cm, mm ou pouces, orientation paysage ou portrait."], en: ["Choose the format", "Blank page, custom size in px, cm, mm or inches, landscape or portrait."] },
      { fr: ["Construire par blocs", "Textes, formes et images se placent librement, avec alignement et répartition automatiques."], en: ["Build with blocks", "Text, shapes and images are placed freely, with automatic alignment and distribution."] },
      { fr: ["Exporter", "Vérifiez l'aperçu puis exportez en PNG, JPEG, PDF ou SVG selon l'usage."], en: ["Export", "Check the preview then export to PNG, JPEG, PDF or SVG depending on use."] },
    ],
  },
];

export function guideBySlug(slug) {
  return GUIDES.find((guide) => guide.slug === slug) || null;
}