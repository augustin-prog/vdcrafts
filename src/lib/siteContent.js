import {
  Map as MapIcon,
  History,
  PencilRuler,
  FlaskConical,
  BarChart3,
  CalendarClock,
  Network,
  Shapes,
  Table2,
  Presentation,
  LayoutTemplate,
  Layers,
  MousePointerClick,
  Play,
  Type,
  Image as ImageIcon,
  Hand,
  PenTool,
  Upload,
  Download,
  Share2,
  Sparkles,
  GraduationCap,
  Briefcase,
  Building2,
  Video,
  Users,
  BookOpen,
} from "lucide-react";

const t = (fr, en) => ({ fr, en });

export const CATEGORIES = [
  { id: "carte-geographique", guide: "carte-geographique", icon: MapIcon, title: t("Cartes géographiques", "Geographic maps"), text: t("Monde, Europe, France par régions et départements, à colorier territoire par territoire.", "World, Europe, France by region and department, coloured territory by territory.") },
  { id: "carte-historique", guide: "carte-historique", icon: History, title: t("Cartes historiques", "Historical maps"), text: t("Des fonds documentés, proposés uniquement lorsque la période correspond vraiment.", "Documented backgrounds, offered only when the period truly matches.") },
  { id: "croquis", guide: "carte-geographique", icon: PencilRuler, title: t("Croquis et schémas", "Sketches and diagrams"), text: t("Tracés libres, flèches, zones et étiquettes pour organiser un raisonnement.", "Free strokes, arrows, areas and labels to organise a reasoning.") },
  { id: "schema-scientifique", guide: "schema-scientifique", icon: FlaskConical, title: t("Schémas scientifiques", "Science diagrams"), text: t("Cycles, coupes et organisations avec blocs, flèches et légendes.", "Cycles, cross-sections and organisations with blocks, arrows and legends.") },
  { id: "graphique", guide: "graphique", icon: BarChart3, title: t("Graphiques", "Charts"), text: t("Barres, courbes, nuage de points et secteurs, avec données modifiables.", "Bars, lines, scatter plots and pie charts, with editable data.") },
  { id: "frise", guide: "frise-chronologique", icon: CalendarClock, title: t("Frises chronologiques", "Timelines"), text: t("Des dates, des événements et une hiérarchie lisible sur un axe.", "Dates, events and a readable hierarchy on one axis.") },
  { id: "carte-mentale", guide: "carte-mentale", icon: Network, title: t("Cartes mentales", "Mind maps"), text: t("Une idée centrale, des branches reliées et des blocs regroupés.", "A central idea, linked branches and grouped blocks.") },
  { id: "geometrie", guide: "figure-geometrique", icon: Shapes, title: t("Figures géométriques", "Geometry figures"), text: t("Formes, segments, angles et mesures positionnés au clavier.", "Shapes, segments, angles and measurements placed with the keyboard.") },
  { id: "tableaux", guide: "page-blanche", icon: Table2, title: t("Tableaux", "Tables"), text: t("Des tableaux à en-têtes et cellules modifiables, intégrés au support.", "Tables with editable headers and cells, part of the file.") },
  { id: "presentation", guide: "presentation-animee", icon: Presentation, title: t("Présentations animées", "Animated presentations"), text: t("Pages, étapes, interactions et plein écran pour projeter en direct.", "Pages, steps, interactions and full screen to present live.") },
  { id: "infographie", guide: "page-blanche", icon: LayoutTemplate, title: t("Affiches et infographies", "Posters and infographics"), text: t("Textes, formes, images et graphiques composés sur un format libre.", "Text, shapes, images and charts composed on any format.") },
];

export const FEATURES = [
  { icon: Layers, title: t("Calques et pages", "Layers and pages"), text: t("Un calque par famille d'information, une page par idée. Visibilité, verrouillage et transparence.", "One layer per information family, one page per idea. Visibility, locking and opacity.") },
  { icon: MousePointerClick, title: t("Interactions sans code", "No-code interactions"), text: t("Un déclencheur, une action, une cible : clic, survol, touche ou délai.", "A trigger, an action, a target: click, hover, key or delay.") },
  { icon: Play, title: t("Animations et étapes", "Animations and steps"), text: t("Apparition, glissement, rotation, tracé. Les étapes mémorisent l'état de la scène.", "Fade, slide, rotate, draw. Steps record the scene state.") },
  { icon: MapIcon, title: t("Cartes vectorielles réelles", "Real vector maps"), text: t("Natural Earth et IGN, chaque territoire sélectionnable et coloriable.", "Natural Earth and IGN, every territory selectable and colourable.") },
  { icon: BarChart3, title: t("Graphiques et tableaux", "Charts and tables"), text: t("Des données saisies dans le panneau Propriétés, redessinées immédiatement.", "Data entered in the Properties panel, redrawn immediately.") },
  { icon: Hand, title: t("Vue maîtrisée", "Controlled view"), text: t("Zoom borné, déplacement à la main, accrochage et barres de défilement.", "Bounded zoom, hand panning, snapping and scrollbars.") },
  { icon: Share2, title: t("Partage privé", "Private sharing"), text: t("Lecture seule par lien révocable, expiration et adresses autorisées.", "Read-only through a revocable link, with expiry and allowed addresses.") },
  { icon: Download, title: t("Exports utiles", "Useful exports"), text: t("PNG, JPEG, PDF, SVG et fichier projet, avec aperçu avant téléchargement.", "PNG, JPEG, PDF, SVG and project file, with a preview before download.") },
];

export const TOOLS_LIST = [
  { icon: MousePointerClick, name: t("Sélection et déplacement", "Select and move"), text: t("Cliquer, déplacer, redimensionner, pivoter, aligner.", "Click, move, resize, rotate, align."), level: "essentiel" },
  { icon: Hand, name: t("Main / vue", "Hand / view"), text: t("Déplacer la vue au glisser, sans rien modifier.", "Pan the view by dragging, without changing anything."), level: "essentiel" },
  { icon: Type, name: t("Texte", "Text"), text: t("Titres, étiquettes, paragraphes, styles et alignements.", "Titles, labels, paragraphs, styles and alignment."), level: "essentiel" },
  { icon: Shapes, name: t("Formes", "Shapes"), text: t("Remplissage transparent ou blanc, contour visible et modifiable.", "Transparent or white fill, visible editable outline."), level: "essentiel" },
  { icon: PenTool, name: t("Dessin libre", "Free drawing"), text: t("Crayon, surligneur et gomme pour annoter.", "Pencil, highlighter and eraser to annotate."), level: "essentiel" },
  { icon: MapIcon, name: t("Fonds de cartes", "Map backgrounds"), text: t("Monde, Europe, France, import GeoJSON ou image.", "World, Europe, France, GeoJSON or image import."), level: "essentiel" },
  { icon: BarChart3, name: t("Graphiques", "Charts"), text: t("Barres, courbes, nuage de points et secteurs.", "Bars, lines, scatter and pie charts."), level: "essentiel" },
  { icon: Table2, name: t("Tableaux", "Tables"), text: t("En-têtes, cellules et mise en forme simple.", "Headers, cells and simple formatting."), level: "essentiel" },
  { icon: CalendarClock, name: t("Frises", "Timelines"), text: t("Dates, repères et hiérarchie sur un axe.", "Dates, markers and hierarchy on an axis."), level: "essentiel" },
  { icon: ImageIcon, name: t("Images", "Images"), text: t("Import PNG, JPEG et SVG, recadrage et redimensionnement.", "PNG, JPEG and SVG import, cropping and resizing."), level: "essentiel" },
  { icon: Play, name: t("Animations", "Animations"), text: t("Apparition, glissement, rotation, pulsation, tracé.", "Fade, slide, rotate, pulse, draw."), level: "avance" },
  { icon: MousePointerClick, name: t("Interactions", "Interactions"), text: t("Déclencheurs et actions sur les objets et les pages.", "Triggers and actions on objects and pages."), level: "avance" },
  { icon: Upload, name: t("Imports", "Imports"), text: t("Projet VDCrafts, GeoJSON, CSV de données.", "VDCrafts project, GeoJSON, data CSV."), level: "avance" },
  { icon: Sparkles, name: t("Assistant Vizio et Crafta", "Vizio and Crafta assistant"), text: t("Réponses enregistrées d'abord, sans consommer de crédit IA.", "Recorded answers first, with no AI credit spent."), level: "essentiel" },
];

export const DEMOS = [
  { id: "map", title: t("Carte qui se révèle", "Map that reveals itself"), text: t("Colorier, révéler un flux, ouvrir une fiche : la même carte change de sens au clic.", "Colour, reveal a flow, open a card: the same map changes meaning on click.") },
  { id: "science", title: t("Schéma animé", "Animated diagram"), text: t("Un cycle se construit étape par étape, avec flèches et légendes.", "A cycle builds step by step, with arrows and legends.") },
  { id: "chart", title: t("Graphique commenté", "Annotated chart"), text: t("Des barres apparaissent puis s'expliquent, sans quitter le support.", "Bars appear then explain themselves, without leaving the file.") },
];

export const AUDIENCES = [
  { icon: BookOpen, title: t("Élèves et étudiants", "Pupils and students"), text: t("Réviser avec des schémas clairs, des frises et des cartes mentales.", "Revise with clear diagrams, timelines and mind maps.") },
  { icon: GraduationCap, title: t("Enseignants", "Teachers"), text: t("Construire des supports projetables et modifiables en direct.", "Build files you can project and edit live.") },
  { icon: Briefcase, title: t("Professionnels", "Professionals"), text: t("Expliquer une organisation, un flux ou un résultat avec des visuels.", "Explain an organisation, a flow or a result with visuals.") },
  { icon: Building2, title: t("Entreprises", "Companies"), text: t("Présenter un territoire, un marché ou un process en quelques pages.", "Present a territory, a market or a process in a few pages.") },
  { icon: Video, title: t("Créateurs de contenu", "Content creators"), text: t("Préparer des visuels animés pour une vidéo ou une publication.", "Prepare animated visuals for a video or a post.") },
  { icon: Users, title: t("Grand public", "Everyone"), text: t("Donner forme à une idée sans logiciel de graphisme.", "Give shape to an idea without design software.") },
];

export const TUTORIALS = [
  { id: "first", title: t("Créer un support en 3 minutes", "Create content in 3 minutes"), steps: [t("Choisir un modèle vierge", "Pick a blank template"), t("Régler le format", "Set the format"), t("Enregistrer et rouvrir", "Save and reopen")] },
  { id: "map", title: t("Colorier une carte", "Colour a map"), steps: [t("Sélectionner la carte", "Select the map"), t("Activer la peinture", "Enable painting"), t("Cliquer un territoire", "Click a territory")] },
  { id: "anim", title: t("Animer puis présenter", "Animate then present"), steps: [t("Sélectionner un objet", "Select an object"), t("Choisir une animation", "Choose an animation"), t("Ouvrir Présenter", "Open Present")] },
  { id: "export", title: t("Exporter sans surprise", "Export without surprises"), steps: [t("Vérifier l'aperçu", "Check the preview"), t("Choisir le format", "Choose the format"), t("Télécharger", "Download")] },
];

export const READY = [
  t("Éditeur vectoriel complet, calques et pages", "Full vector editor, layers and pages"),
  t("Fonds de cartes réels et coloriage des territoires", "Real map backgrounds and territory colouring"),
  t("Graphiques, tableaux, frises et cartes mentales", "Charts, tables, timelines and mind maps"),
  t("Interactions, animations et mode présentation", "Interactions, animations and presentation mode"),
  t("Mon espace : favoris, tags, tri, filtres et corbeille", "My space: favourites, tags, sorting, filters and trash"),
  t("Partage privé par lien révocable", "Private sharing through a revocable link"),
  t("Export PNG, JPEG, PDF, SVG et fichier projet", "PNG, JPEG, PDF, SVG and project file export"),
  t("Interface français / anglais", "French / English interface"),
];

export const SOON = [
  t("Collaboration simultanée", "Real-time collaboration"),
  t("Historique des versions", "Version history"),
  t("Modération et signalement des modèles communautaires", "Community template moderation and reporting"),
  t("Traduction de l'ensemble des outils de l'éditeur", "Translation of every editor tool"),
];