import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { useLang } from "@/lib/i18n/LanguageContext";
import { SOON } from "@/lib/siteContent";

export const Route = createFileRoute("/fonctionnalites")({
  head: () => ({
    meta: [
      { title: "Fonctionnalités — VDCrafts" },
      {
        name: "description",
        content:
          "Éditeur vectoriel, calques, cartes vectorielles, graphiques, interactions sans code, animations, mode présentation, partage privé et exports : ce que VDCrafts permet réellement.",
      },
      { property: "og:url", content: "https://vdcrafts.base44.app/fonctionnalites" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.base44.app/fonctionnalites" }],
  }),
  component: FeaturesPage,
});

const GROUPS = [
  {
    id: "creation",
    title: { fr: "Créer et composer", en: "Create and compose" },
    text: {
      fr: "Un seul document peut mélanger textes, formes, images, cartes, graphiques et tableaux.",
      en: "A single document can mix text, shapes, images, maps, charts and tables.",
    },
    items: [
      { fr: "Calques avec visibilité, verrouillage et transparence", en: "Layers with visibility, locking and opacity" },
      { fr: "Pages multiples pour découper un raisonnement", en: "Multiple pages to split a reasoning" },
      { fr: "Formes à remplissage blanc ou transparent et contour modifiable", en: "Shapes with white or transparent fill and editable outline" },
      { fr: "Position, taille et rotation numériques", en: "Numeric position, size and rotation" },
      { fr: "Alignement, répartition équidistante et groupement", en: "Alignment, equal distribution and grouping" },
      { fr: "Annuler et rétablir, copier-coller, duplication", en: "Undo and redo, copy-paste, duplication" },
    ],
  },
  {
    id: "maps",
    title: { fr: "Cartes et données géographiques", en: "Maps and geographic data" },
    text: {
      fr: "Des fonds vectoriels réels, jamais dessinés approximativement par une IA.",
      en: "Real vector backgrounds, never roughly drawn by an AI.",
    },
    items: [
      { fr: "Monde, Europe, France par régions et départements", en: "World, Europe, France by region and department" },
      { fr: "Coloriage, effacement et masquage territoire par territoire", en: "Paint, erase and hide territory by territory" },
      { fr: "Frontières et noms activables séparément", en: "Borders and names toggled separately" },
      { fr: "Cartes historiques documentées, proposées avec leurs écarts", en: "Documented historical maps, offered with their differences" },
      { fr: "Import GeoJSON, SVG, PNG et JPEG", en: "GeoJSON, SVG, PNG and JPEG import" },
    ],
  },
  {
    id: "interactions",
    title: { fr: "Interactions et animations", en: "Interactions and animations" },
    text: {
      fr: "Le support réagit sans écrire une ligne de code.",
      en: "The content reacts without a single line of code.",
    },
    items: [
      { fr: "Déclencheurs : clic, double-clic, survol, touche, délai, étape", en: "Triggers: click, double-click, hover, key, delay, step" },
      { fr: "Actions : afficher, masquer, déplacer, colorer, ouvrir une fiche", en: "Actions: show, hide, move, colour, open a card" },
      { fr: "Animations d'apparition, de glissement, de rotation et de tracé", en: "Fade, slide, rotate and draw animations" },
      { fr: "Étapes qui mémorisent l'état de la scène", en: "Steps that record the scene state" },
    ],
  },
  {
    id: "present",
    title: { fr: "Présenter", en: "Present" },
    text: {
      fr: "Un mode plein écran pensé pour la classe comme pour la réunion.",
      en: "A full-screen mode designed for classrooms and meetings alike.",
    },
    items: [
      { fr: "Navigation par pages et par étapes", en: "Page and step navigation" },
      { fr: "Zoom, déplacement de la vue et annotations au crayon", en: "Zoom, panning and pencil annotations" },
      { fr: "Modifications de séance enregistrables", en: "Session edits can be saved" },
    ],
  },
  {
    id: "projects",
    title: { fr: "Projets et partage", en: "Projects and sharing" },
    text: {
      fr: "Vos supports restent privés par défaut, et le partage reste sous votre contrôle.",
      en: "Your work stays private by default, and sharing stays under your control.",
    },
    items: [
      { fr: "Enregistrement automatique et indicateur de sauvegarde", en: "Autosave and save indicator" },
      { fr: "Favoris, tags, dossiers, matières, tri et filtres", en: "Favourites, tags, folders, subjects, sorting and filters" },
      { fr: "Corbeille avec restauration et suppression confirmée", en: "Trash with restore and confirmed deletion" },
      { fr: "Lien de lecture seule révocable, avec expiration et adresses autorisées", en: "Revocable read-only link, with expiry and allowed addresses" },
      { fr: "Permissions vérifiées côté serveur, y compris par URL directe", en: "Permissions checked server-side, including direct URLs" },
    ],
  },
  {
    id: "export",
    title: { fr: "Exporter", en: "Export" },
    text: {
      fr: "Un aperçu avant téléchargement, puis le format adapté à l'usage.",
      en: "A preview before download, then the format that fits the use.",
    },
    items: [
      { fr: "PNG et JPEG pour une image", en: "PNG and JPEG for an image" },
      { fr: "PDF et SVG pour l'impression et le vectoriel", en: "PDF and SVG for print and vectors" },
      { fr: "Fichier projet pour rouvrir et modifier", en: "Project file to reopen and edit" },
      { fr: "Rappel clair : les images et PDF ne conservent pas les interactions", en: "Clear reminder: images and PDFs do not keep interactions" },
    ],
  },
];

function FeaturesPage() {
  const { lang, tx } = useLang();

  return (
    <PageShell
      eyebrow={lang === "en" ? "Features" : "Fonctionnalités"}
      title={lang === "en" ? "What VDCrafts really does." : "Ce que VDCrafts fait réellement."}
      intro={
        lang === "en"
          ? "Every item below is available in the editor today. Features still in preparation are listed separately and never presented as working."
          : "Chaque élément ci-dessous est disponible dans l'éditeur aujourd'hui. Les fonctionnalités en préparation sont listées à part et jamais présentées comme actives."
      }
      wide
    >
      <div className="space-y-5">
        {GROUPS.map((group) => (
          <section key={group.id} className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-foreground">{tx(group.title)}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-success">
                <Check className="h-2.5 w-2.5" strokeWidth={3.5} /> {lang === "en" ? "Available" : "Disponible"}
              </span>
            </div>
            <p className="mt-1 text-[12px] text-muted-foreground">{tx(group.text)}</p>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {group.items.map((item) => (
                <li key={tx(item)} className="flex gap-2 text-[12.5px] text-foreground/80">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-cyan" />
                  {tx(item)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="mt-5 rounded-xl border border-dashed border-border bg-muted/30 p-5">
        <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          <Clock className="h-3.5 w-3.5" /> {lang === "en" ? "Not available yet" : "Pas encore disponible"}
        </h2>
        <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5">
          {SOON.map((item) => (
            <li key={tx(item)} className="text-[12px] text-muted-foreground">
              {tx(item)}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-7 flex flex-wrap gap-2">
        <Link to="/outils" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground">
          {lang === "en" ? "See every tool" : "Voir tous les outils"} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link to="/aide" className="inline-flex h-9 items-center rounded-md border border-border px-3.5 text-[12px] font-semibold text-foreground hover:bg-accent">
          {lang === "en" ? "Help and FAQ" : "Aide et FAQ"}
        </Link>
      </div>
    </PageShell>
  );
}