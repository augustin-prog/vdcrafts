import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Layers,
  MousePointerClick,
  Play,
  Presentation,
  Shapes,
  Sparkles,
  Map as MapIcon,
  PencilRuler,
  Move3d,
  Check,
  Clock,
  Tablet,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import HeroPreview from "@/components/site/HeroPreview";

const features = [
  {
    icon: MapIcon,
    title: "Fonds de cartes vectoriels réels",
    text: "Monde, Europe, France par régions et départements. Données ouvertes Natural Earth et IGN : chaque pays, région ou département est un objet sélectionnable.",
  },
  {
    icon: Shapes,
    title: "Figurés scolaires complets",
    text: "Ponctuels, linéaires et de surface : cercles proportionnels, hachures, flèches courbes, flux, ports, aéroports. Tous personnalisables au pixel.",
  },
  {
    icon: Layers,
    title: "Calques professionnels",
    text: "Fond de carte, frontières, métropoles, flux, légende : un calque par couche d'information, avec visibilité, verrouillage et transparence.",
  },
  {
    icon: MousePointerClick,
    title: "Interactions sans code",
    text: "Cliquez sur une ville pour ouvrir sa fiche, sur un bouton pour révéler un flux. Déclencheur, action, cible : trois choix, aucune ligne de code.",
  },
  {
    icon: Play,
    title: "Animations et étapes",
    text: "Une même carte qui évolue : frontières initiales, déplacements, nouveaux territoires. Chaque étape mémorise la scène.",
  },
  {
    icon: Presentation,
    title: "Présentation en classe",
    text: "Plein écran, barre d'outils discrète, annotations en direct, zoom sur une zone. Vos modifications restent temporaires ou sont enregistrées.",
  },
];

const maps = [
  { name: "Monde", detail: "180 pays · frontières et noms activables" },
  { name: "Europe", detail: "Cadrage régional, pays sélectionnables" },
  { name: "France — régions", detail: "13 régions métropolitaines, contours IGN" },
  { name: "France — départements", detail: "96 départements vectoriels" },
  { name: "Fonds vierges", detail: "Sans frontières ni noms, pour croquis" },
  { name: "Vos propres fonds", detail: "Import SVG, PNG, JPEG, GeoJSON" },
];

const roadmapReady = [
  "Tableau de bord, dossiers, recherche et duplication",
  "Éditeur vectoriel : déplacer, redimensionner, pivoter, aligner",
  "Fonds de cartes réels et coloriage des territoires",
  "Figurés ponctuels, linéaires et de surface",
  "Calques, pages, annuler/rétablir, enregistrement automatique",
  "Interactions, fenêtres explicatives, étapes et mode présentation",
  "Export PNG, JPEG, PDF, SVG et fichier projet",
];

const roadmapNext = [
  "Partage par lien en modification collaborative",
  "Bibliothèque de modèles enrichie et styles réutilisables",
  "Frises chronologiques et graphiques avancés",
  "Optimisation tactile avancée pour tablettes",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EduCroquis — Créez vos cartes et schémas interactifs" },
      {
        name: "description",
        content:
          "Créez des cartes géographiques, croquis, schémas et frises interactifs, puis présentez-les en classe. Fonds de cartes vectoriels réels, calques, interactions sans code.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.55]"
          style={{
            backgroundImage: "radial-gradient(hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "radial-gradient(ellipse at 50% 0%, black 30%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 30%, transparent 72%)",
          }}
        />
        <div className="mx-auto grid w-full max-w-[1240px] items-center gap-14 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.02fr_1.1fr] lg:pb-28 lg:pt-24">
          <div className="reveal">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Éditeur pédagogique interactif
            </span>
            <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.03] tracking-[-0.03em] sm:text-6xl">
              Créez des cartes et des schémas
              <span className="font-display italic font-normal text-primary"> qui prennent vie</span>.
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted-foreground">
              EduCroquis réunit la cartographie vectorielle, l'éditeur graphique et la présentation
              interactive. Coloriez un territoire, tracez un flux, projetez en classe et modifiez tout
              en direct, sans une ligne de code.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-[0_18px_40px_-18px_rgba(29,78,216,0.7)] transition-transform hover:-translate-y-0.5"
              >
                Créer mon premier support
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/demo"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted"
              >
                Essayer sans compte
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Sans installation · Fonds de cartes issus de données ouvertes (Natural Earth, IGN)
            </p>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
              {[
                ["4", "fonds de cartes"],
                ["40+", "figurés scolaires"],
                ["∞", "calques et pages"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="text-2xl font-extrabold tracking-tight">{value}</dt>
                  <dd className="text-xs text-muted-foreground">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="reveal lg:pl-4">
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="fonctionnalites" className="border-t border-border bg-muted/40 py-20 sm:py-24">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Fonctionnalités</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
              Tout ce qu'il faut pour construire un support, sans détour.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Un seul espace de travail pour la carte, le croquis, le schéma et la présentation.
              Chaque élément reste indépendant et modifiable.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <article
                key={f.title}
                className="group rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_20px_50px_-30px_rgba(15,35,70,0.5)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <f.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-base font-bold tracking-tight">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* MAPS */}
      <section id="cartes" className="py-20 sm:py-24">
        <div className="mx-auto grid w-full max-w-[1240px] items-start gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Fonds de cartes</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
              De vraies données géographiques, pas des approximations.
            </h2>
            <p className="mt-4 max-w-lg text-muted-foreground">
              Les fonds de cartes sont construits à partir de données vectorielles ouvertes et
              fiables. Chaque territoire est un objet distinct : vous le sélectionnez, vous le
              coloriez, vous le masquez, vous modifiez son contour.
            </p>
            <div className="mt-7 space-y-3">
              {[
                "Colorier un pays, une région ou un département individuellement",
                "Afficher ou masquer les frontières et les noms",
                "Importer un fonds SVG, PNG, JPEG ou GeoJSON",
                "Construire une carte historique en dessinant ses propres frontières",
              ].map((line) => (
                <div key={line} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  <span className="text-sm text-foreground/85">{line}</span>
                </div>
              ))}
            </div>
            <p className="mt-7 rounded-xl border border-border bg-muted/50 p-4 text-xs leading-relaxed text-muted-foreground">
              Sources : Natural Earth (domaine public) pour le monde, fonds régionaux et
              départementaux issus des données ouvertes IGN. Les licences sont respectées et les
              fichiers restent modifiables.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {maps.map((m) => (
              <div
                key={m.name}
                className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30"
              >
                <div className="flex items-center gap-2 text-primary">
                  <MapIcon className="h-4 w-4" />
                  <span className="text-sm font-bold text-foreground">{m.name}</span>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{m.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CLASSROOM */}
      <section
        id="classe"
        className="border-y border-border bg-[hsl(var(--navy))] py-20 text-[hsl(var(--navy-foreground))] sm:py-24"
      >
        <div className="mx-auto grid w-full max-w-[1240px] gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">En classe</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
              Un support vivant, projeté et manipulé en direct.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/65">
              Le mode présentation n'affiche pas une image fixe. Vous déclenchez les animations,
              révélez la légende, zoomez sur une zone, ajoutez un figuré et annotez pendant le cours.
            </p>
            <Link
              to="/demo"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[hsl(var(--navy))] transition-opacity hover:opacity-90"
            >
              Tester le mode présentation
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Presentation, title: "Plein écran", text: "Barre d'outils masquable, navigation par étapes et par pages." },
              { icon: PencilRuler, title: "Annotations", text: "Crayon, surligneur et figurés ajoutés à la volée." },
              { icon: Move3d, title: "Manipulation", text: "Déplacez, colorez et redimensionnez les éléments projetés." },
              { icon: Tablet, title: "Tactile", text: "Pensé pour les tablettes et les tableaux numériques interactifs." },
            ].map((c) => (
              <div key={c.title} className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
                <c.icon className="h-5 w-5 text-white/80" />
                <h3 className="mt-4 text-sm font-bold">{c.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-white/55">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ROADMAP */}
      <section id="etat" className="py-20 sm:py-24">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">État du projet</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
              Ce qui fonctionne aujourd'hui, ce qui arrive ensuite.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Nous préférons un éditeur réellement utilisable à une liste de promesses. Voici l'état
              exact de cette version.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-primary/25 bg-primary/[0.04] p-6">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary">
                <Check className="h-4 w-4" strokeWidth={3} /> Opérationnel
              </h3>
              <ul className="mt-4 space-y-2.5">
                {roadmapReady.map((r) => (
                  <li key={r} className="flex gap-2.5 text-sm text-foreground/85">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                <Clock className="h-4 w-4" /> En préparation
              </h3>
              <ul className="mt-4 space-y-2.5">
                {roadmapNext.map((r) => (
                  <li key={r} className="flex gap-2.5 text-sm text-muted-foreground">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <div className="overflow-hidden rounded-3xl border border-border bg-card px-6 py-14 text-center sm:px-12">
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
              Votre prochaine séance commence par un croquis.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Créez un compte pour enregistrer vos supports, ou ouvrez l'éditeur de démonstration
              immédiatement.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/register"
                className="rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
              >
                Créer un compte gratuit
              </Link>
              <Link
                to="/demo"
                className="rounded-full border border-border px-6 py-3.5 text-sm font-bold transition-colors hover:bg-muted"
              >
                Ouvrir la démo
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-10">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-4 px-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="font-semibold text-foreground">EduCroquis</span>
          <span>Fonds de cartes : Natural Earth (domaine public), IGN (licence ouverte).</span>
          <span>Éditeur pédagogique — version 1</span>
        </div>
      </footer>
    </div>
  );
}