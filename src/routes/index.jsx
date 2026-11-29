import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Layers,
  Map as MapIcon,
  MousePointerClick,
  PencilRuler,
  Play,
  Presentation,
  Shapes,
  Sparkles,
  Clock,
  Tablet,
  Move3d,
  Table2,
  FileDown,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import HeroPreview from "@/components/site/HeroPreview";
import InteractiveDemo from "@/components/site/InteractiveDemo";

const features = [
  {
    icon: MapIcon,
    tone: "bg-brand-blue/10 text-brand-blue-ink",
    title: "Fonds de cartes vectoriels",
    text: "Monde, Europe, France par régions et départements. Chaque territoire est un objet sélectionnable, coloriable et masquable.",
  },
  {
    icon: Shapes,
    tone: "bg-brand-cyan/15 text-brand-cyan-ink",
    title: "Figurés scolaires",
    text: "Ponctuels, linéaires et de surface : cercles proportionnels, hachures, flèches courbes, flux, ports, aéroports.",
  },
  {
    icon: Layers,
    tone: "bg-brand-green/15 text-brand-green-ink",
    title: "Calques",
    text: "Un calque par couche d'information, avec visibilité, verrouillage, transparence et réorganisation.",
  },
  {
    icon: MousePointerClick,
    tone: "bg-brand-violet/12 text-brand-violet-ink",
    title: "Interactions sans code",
    text: "Déclencheur, action, cible. Cliquez sur une ville pour ouvrir sa fiche, sur un bouton pour révéler un flux.",
  },
  {
    icon: Play,
    tone: "bg-brand-yellow/25 text-brand-yellow-ink",
    title: "Étapes et animations",
    text: "Une même carte qui évolue : frontières initiales, déplacements, territoires révélés. Chaque étape mémorise la scène.",
  },
  {
    icon: Presentation,
    tone: "bg-brand-orange/15 text-brand-orange-ink",
    title: "Présentation en classe",
    text: "Plein écran, commandes discrètes, annotations en direct, zoom sur une zone, modifications enregistrables.",
  },
];

const maps = [
  { name: "Monde", detail: "Pays vectoriels, frontières et noms activables" },
  { name: "Europe", detail: "Cadrage régional, pays sélectionnables" },
  { name: "France — régions", detail: "13 régions métropolitaines, contours IGN" },
  { name: "France — départements", detail: "96 départements vectoriels" },
  { name: "Fonds vierges", detail: "Sans frontières ni noms, pour croquis" },
  { name: "Vos propres fonds", detail: "Import SVG, PNG, JPEG, GeoJSON" },
];

const creations = [
  {
    title: "Carte thématique",
    tone: "bg-brand-green/15 text-brand-green-ink",
    text: "Coloriez les territoires, ajoutez une légende, des flux et des figurés proportionnels.",
    bullets: ["Coloriage territoire par territoire", "Légende éditable", "Frontières et noms au choix"],
  },
  {
    title: "Croquis de géographie",
    tone: "bg-brand-cyan/15 text-brand-cyan-ink",
    text: "Partez d'un fond vierge, tracez les limites et les axes, hiérarchisez les informations.",
    bullets: ["Fond vierge", "Tracés libres et flèches", "Organisation par calques"],
  },
  {
    title: "Schéma interactif",
    tone: "bg-brand-yellow/25 text-brand-yellow-ink",
    text: "Reliez des blocs, des tableaux et des frises, puis rendez chaque élément cliquable.",
    bullets: ["Blocs et tableaux", "Fenêtres explicatives", "Étapes de révélation"],
  },
];

const usages = [
  { subject: "Géographie", text: "Étudier un littoral, un flux migratoire, une métropole et son aire d'influence." },
  { subject: "Histoire", text: "Reconstituer des frontières, situer des événements, comparer deux périodes." },
  { subject: "Sciences", text: "Schématiser un cycle, un réseau ou une organisation spatiale." },
  { subject: "EMC", text: "Cartographier des acteurs, des territoires et des débats de société." },
];

const ready = [
  "Tableau de bord, dossiers, recherche, duplication",
  "Éditeur vectoriel complet et annuler/rétablir",
  "Fonds de cartes réels et coloriage des territoires",
  "Figurés ponctuels, linéaires et de surface",
  "Calques, pages, étapes et enregistrement automatique",
  "Interactions, fenêtres explicatives, mode présentation",
  "Export PNG, JPEG, PDF, SVG et fichier projet",
];

const next = [
  "Modification collaborative par lien",
  "Bibliothèque de modèles enrichie",
  "Styles réutilisables d'un projet à l'autre",
  "Optimisation tactile avancée",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VDCraft — Where ideas come to life." },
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

      {/* ------------------------------- HERO ------------------------------- */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-70"
          style={{
            backgroundImage: "radial-gradient(hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
            maskImage: "radial-gradient(ellipse at 60% 0%, black 20%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse at 60% 0%, black 20%, transparent 70%)",
          }}
        />
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-12 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:pb-20 lg:pt-16">
          <div className="reveal">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-green/35 bg-brand-green/10 px-2.5 py-1 text-[11px] font-semibold text-brand-green-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan" />
              Éditeur pédagogique · sans code
            </span>
            <h1 className="mt-5 text-[2.1rem] font-extrabold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[3rem]">
              Des cartes et des schémas
              <br className="hidden sm:block" /> qui s'animent en classe.
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
              VDCraft réunit la cartographie vectorielle, l'édition graphique et la présentation
              interactive. Coloriez un territoire, tracez un flux, projetez, puis modifiez en direct
              devant vos élèves.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Link
                to="/register"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                Créer mon premier support
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/demo"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-brand-cyan/40 bg-card px-4 text-[13px] font-semibold text-brand-cyan-ink transition-colors hover:bg-brand-cyan/10"
              >
                Essayer sans compte
              </Link>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              Aucune installation · Fonds Natural Earth et IGN · Thème clair et sombre
            </p>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-5">
              {[
                { icon: MapIcon, label: "4 familles de fonds de cartes" },
                { icon: Layers, label: "Calques et pages illimités" },
                { icon: FileDown, label: "Export PNG, PDF, SVG" },
              ].map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <item.icon className="h-3.5 w-3.5 text-brand-cyan-ink" />
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          <div className="reveal lg:pl-2">
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* ---------------------------- CRÉATION ------------------------------ */}
      <section id="creation" className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-green-ink">Ce que vous pouvez créer</p>
            <h2 className="mt-2 text-[1.6rem] font-extrabold tracking-[-0.025em] sm:text-[2rem]">
              Trois manières de construire un support.
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {creations.map((c, i) => (
              <article
                key={c.title}
                className="group rounded-xl border border-border bg-card p-5 shadow-card transition-all hover:border-primary/30 hover:shadow-pop"
              >
                <div className="flex items-center gap-2">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${c.tone}`}>
                    {i === 0 ? <MapIcon className="h-4 w-4" /> : i === 1 ? <PencilRuler className="h-4 w-4" /> : <Shapes className="h-4 w-4" />}
                  </span>
                  <h3 className="text-[14px] font-bold tracking-tight text-foreground">{c.title}</h3>
                </div>
                <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{c.text}</p>
                <ul className="mt-3 space-y-1.5">
                  {c.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-1.5 text-[11.5px] text-foreground/75">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" strokeWidth={3} />
                      {b}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------- FONCTIONNALITÉS ------------------------ */}
      <section id="fonctionnalites" className="border-y border-border bg-card py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-cyan-ink">Fonctionnalités</p>
              <h2 className="mt-2 text-[1.6rem] font-extrabold tracking-[-0.025em] sm:text-[2rem]">
                Un seul espace de travail, sans détour.
              </h2>
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                La carte, le croquis, le schéma et la présentation partagent le même éditeur. Chaque
                élément reste indépendant et modifiable.
              </p>
            </div>
            <Link
              to="/demo"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-brand-cyan/40 px-3 text-[12px] font-semibold text-brand-cyan-ink transition-colors hover:bg-brand-cyan/10"
            >
              Voir l'éditeur <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <article key={f.title} className="flex gap-3">
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${f.tone}`}>
                  <f.icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[13px] font-bold tracking-tight text-foreground">{f.title}</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{f.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ CARTES ------------------------------ */}
      <section id="cartes" className="py-14 sm:py-16">
        <div className="mx-auto grid w-full max-w-[1200px] items-start gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-blue-ink">Fonds de cartes</p>
            <h2 className="mt-2 text-[1.6rem] font-extrabold tracking-[-0.025em] sm:text-[2rem]">
              De vraies données géographiques.
            </h2>
            <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-muted-foreground">
              Les fonds sont construits à partir de données vectorielles ouvertes. Chaque territoire
              est un objet distinct : vous le sélectionnez, le coloriez, le masquez, modifiez son
              contour.
            </p>
            <div className="mt-6 space-y-2.5">
              {[
                "Colorier un pays, une région ou un département individuellement",
                "Afficher ou masquer les frontières et les noms",
                "Importer un fonds SVG, PNG, JPEG ou GeoJSON",
                "Dessiner ses propres frontières sur un fond vierge",
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success/12 text-success">
                    <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                  </span>
                  <span className="text-[12.5px] text-foreground/80">{line}</span>
                </div>
              ))}
            </div>
            <p className="mt-6 rounded-lg border border-border bg-muted/60 p-3 text-[11px] leading-relaxed text-muted-foreground">
              Sources : Natural Earth (domaine public) pour le monde, données ouvertes IGN pour les
              fonds français. Les fichiers restent modifiables.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {maps.map((m) => (
              <div
                key={m.name}
                className="rounded-lg border border-border bg-card p-3 shadow-card transition-colors hover:border-primary/30"
              >
                <div className="flex items-center gap-1.5">
                  <MapIcon className="h-3.5 w-3.5 text-brand-cyan-ink" />
                  <span className="text-[12px] font-bold text-foreground">{m.name}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{m.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------- INTERACTIONS --------------------------- */}
      <section id="interactions" className="border-y border-border bg-card py-14 sm:py-16">
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-violet-ink">Interactions et animations</p>
            <h2 className="mt-2 text-[1.6rem] font-extrabold tracking-[-0.025em] sm:text-[2rem]">
              Le support répond au clic.
            </h2>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted-foreground">
              Sans écrire de code, vous associez un déclencheur à une action : afficher une fiche,
              révéler un calque, changer d'étape, zoomer sur une zone, lancer une animation.
            </p>
            <div className="mt-6 space-y-2.5">
              {[
                { icon: MousePointerClick, label: "Clic, survol, touche du clavier ou délai" },
                { icon: Play, label: "Animations d'apparition, de déplacement et de dessin" },
                { icon: Layers, label: "Révélation progressive par calque ou par étape" },
                { icon: Table2, label: "Fiches explicatives avec texte et image" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border border-brand-violet/20 bg-brand-violet/10 text-brand-violet-ink">
                    <item.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[12.5px] text-foreground/80">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
          <InteractiveDemo />
        </div>
      </section>

      {/* ------------------------------ EN CLASSE --------------------------- */}
      <section id="classe" className="relative overflow-hidden bg-navy py-14 text-navy-foreground sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(60% 80% at 12% 0%, hsl(var(--brand-violet) / 0.34), transparent 70%), radial-gradient(55% 75% at 92% 100%, hsl(var(--brand-blue) / 0.30), transparent 70%)",
          }}
        />
        <div className="relative mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-yellow">En classe</p>
              <h2 className="mt-2 text-[1.6rem] font-extrabold tracking-[-0.025em] sm:text-[2rem]">
                Un support vivant, projeté et manipulé en direct.
              </h2>
              <p className="mt-3 max-w-md text-[13px] leading-relaxed text-white/65">
                Le mode présentation n'affiche pas une image fixe. Vous déclenchez les animations,
                révélez la légende, zoomez, annotez et revenez à l'état initial en un clic.
              </p>
              <Link
                to="/demo"
                className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-md bg-brand-yellow px-3.5 text-[12px] font-bold text-navy transition-opacity hover:opacity-90"
              >
                Tester le mode présentation <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: Presentation, tone: "text-brand-cyan", title: "Plein écran", text: "Commandes masquables, navigation par étapes et par pages." },
                { icon: PencilRuler, tone: "text-brand-yellow", title: "Annotations", text: "Crayon, couleurs et figurés ajoutés à la volée." },
                { icon: Move3d, tone: "text-brand-pink", title: "Manipulation", text: "Déplacez, colorez et redimensionnez les éléments projetés." },
                { icon: Tablet, tone: "text-brand-green", title: "Tactile", text: "Pensé pour les tablettes et les tableaux numériques." },
              ].map((c) => (
                <div key={c.title} className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
                  <c.icon className={`h-4 w-4 ${c.tone}`} />
                  <h3 className="mt-3 text-[12.5px] font-bold">{c.title}</h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-white/55">{c.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">Usages pédagogiques</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {usages.map((u) => (
                <div key={u.subject}>
                  <p className="text-[12.5px] font-bold text-white/90">{u.subject}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-white/55">{u.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------- ÉTAT ------------------------------- */}
      <section id="etat" className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-orange-ink">État du projet</p>
            <h2 className="mt-2 text-[1.6rem] font-extrabold tracking-[-0.025em] sm:text-[2rem]">
              Ce qui fonctionne, ce qui arrive ensuite.
            </h2>
          </div>
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-success">
                <Check className="h-3.5 w-3.5" strokeWidth={3} /> Opérationnel
              </h3>
              <ul className="mt-3 grid gap-1.5">
                {ready.map((r) => (
                  <li key={r} className="flex gap-2 text-[12.5px] text-foreground/80">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-success" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3.5 w-3.5" /> En préparation
              </h3>
              <ul className="mt-3 grid gap-1.5">
                {next.map((r) => (
                  <li key={r} className="flex gap-2 text-[12.5px] text-muted-foreground">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------- CTA ------------------------------- */}
      <section className="pb-16">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-5 rounded-xl border border-border bg-card p-6 shadow-card sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-[1.35rem] font-extrabold tracking-[-0.02em] text-foreground">
                Votre prochaine séance commence par un croquis.
              </h2>
              <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                Créez un compte pour enregistrer vos supports, ou ouvrez l'éditeur de démonstration.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                to="/register"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                <Sparkles className="h-3.5 w-3.5" /> Créer un compte
              </Link>
              <Link
                to="/demo"
                className="inline-flex h-9 items-center rounded-md border border-brand-cyan/40 px-3.5 text-[12px] font-semibold text-brand-cyan-ink transition-colors hover:bg-brand-cyan/10"
              >
                Ouvrir la démo
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}