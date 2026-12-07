import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, FlaskConical, Map as MapIcon, Shapes, Network, Presentation } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CreateTypeDialog from "@/components/site/CreateTypeDialog";
import HeroVisual from "@/components/site/HeroVisual";
import DemoShowcase from "@/components/site/DemoShowcase";
import HeroPreview from "@/components/site/HeroPreview";
import { TEMPLATES } from "@/lib/editor/templates";
import { templateText } from "@/lib/templateLabels";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VDCrafts — Créez, animez et donnez vie à vos idées." },
      {
        name: "description",
        content:
          "VDCrafts est une plateforme de création visuelle et interactive : cartes, schémas, graphiques, frises et présentations animées. Mode invité, compte gratuit, export PNG, PDF et SVG.",
      },
      { property: "og:title", content: "VDCrafts — Créez, animez et donnez vie à vos idées." },
      { property: "og:description", content: "Cartes, schémas, graphiques et présentations animées, pour tous les publics." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://vdcrafts.base44.app/favicon.png" },
      { property: "og:image:alt", content: "Logo VDCrafts" },
      { property: "og:url", content: "https://vdcrafts.base44.app/" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.base44.app/" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": "https://vdcrafts.base44.app/#website",
          "url": "https://vdcrafts.base44.app/",
          "name": "VDCrafts",
          "description": "VDCrafts est une plateforme de création visuelle et interactive : cartes et croquis géographiques, schémas scientifiques, graphiques, frises chronologiques et présentations animées.",
          "publisher": {
            "@id": "https://vdcrafts.base44.app/#organization"
          },
          "inLanguage": [
            "fr",
            "en"
          ]
        },
        {
          "@type": "Organization",
          "@id": "https://vdcrafts.base44.app/#organization",
          "name": "VDCrafts",
          "url": "https://vdcrafts.base44.app/",
          "logo": "https://vdcrafts.base44.app/favicon.png",
          "description": "VDCrafts est une plateforme de création visuelle et interactive : cartes et croquis géographiques, schémas scientifiques, graphiques, frises chronologiques et présentations animées.",
          "sameAs": [
            "https://linktr.ee/VDCrafts"
          ]
        }
      ]
    }) }],
  }),
  component: Home,
});


const FAMILIES = [
  { icon: MapIcon, color: "bg-brand-blue/15 text-brand-blue-ink", fr: "Cartes et croquis", en: "Maps and sketches", guide: "carte-geographique" },
  { icon: BarChart3, color: "bg-brand-green/15 text-brand-green-ink", fr: "Graphiques et tableaux", en: "Charts and tables", guide: "graphique" },
  { icon: FlaskConical, color: "bg-brand-yellow/20 text-brand-yellow-ink", fr: "Schémas et sciences", en: "Diagrams and science", guide: "schema-scientifique" },
  { icon: Shapes, color: "bg-brand-violet/15 text-brand-violet-ink", fr: "Mathématiques et géométrie", en: "Math and geometry", guide: "figure-geometrique" },
  { icon: Network, color: "bg-brand-cyan/15 text-brand-cyan-ink", fr: "Organisation et frises", en: "Organisation and timelines", guide: "carte-mentale" },
  { icon: Presentation, color: "bg-brand-orange/15 text-brand-orange-ink", fr: "Présentations et création libre", en: "Presentations and free creation", guide: "presentation-animee" },
];
const wrap = "mx-auto w-full max-w-[1160px] px-4 sm:px-6";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-accent";
const title = "text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl";

function Home() {
  const { lang, tx } = useLang();
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const en = lang === "en";
  const L = (fr, enText) => en ? enText : fr;
  const [createOpen, setCreateOpen] = useState(false);
  const featured = ["chart", "science", "interactive"].map(id => TEMPLATES.find(item => item.id === id)).filter(Boolean);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden border-b border-border">
          <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-brand-cyan/15 blur-3xl" />
          <div className={wrap + " grid items-center gap-9 py-12 sm:py-16 lg:grid-cols-[1fr_1fr] lg:gap-12"}>
            <div>
              <p className="text-sm font-bold tracking-wide text-brand-cyan-ink">Where ideas come to life.</p>
              <h1 className="mt-4 text-4xl font-extrabold leading-[1.07] tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]">{L("Donnez vie à vos idées.", "Bring your ideas to life.")}</h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">{L("VDCrafts est un outil de création visuelle et interactive pour réaliser des cartes et croquis géographiques, des schémas scientifiques, des graphiques, des frises chronologiques et des présentations animées dans un seul espace.", "VDCrafts is a visual and interactive creation tool for maps, geographic sketches, scientific diagrams, charts, timelines and animated presentations in one workspace.")}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button type="button" className={primary} onClick={() => setCreateOpen(true)}>{L("Commencer à créer", "Start creating")}<ArrowRight className="h-4 w-4" /></button>
                {!isLoadingAuth && !isAuthenticated && <Link to="/demo" className={secondary}>{L("Essayer sans compte", "Try without an account")}</Link>}
              </div>
              <Link to="/decouvrir" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">{L("Découvrir les possibilités", "Explore the possibilities")}<ArrowRight className="h-4 w-4" /></Link>
            </div>
            <HeroVisual />
          </div>
        </section>

        <section className="py-10 sm:py-12">
          <div className={wrap}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className={title}>{L("Que souhaitez-vous créer ?", "What would you like to create?")}</h2>
              <Link to="/outils" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Tous les outils", "All tools")}<ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
              {FAMILIES.map(({ icon: Icon, color, fr, en: english, guide }) => (
                <Link key={guide} to="/guides/$slug" params={{ slug: guide }} className="group flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40 sm:flex-row sm:items-center">
                  <span className={"flex h-11 w-11 shrink-0 items-center justify-center rounded-xl " + color}><Icon className="h-5 w-5" /></span>
                  <h3 className="min-w-0 text-sm font-semibold leading-snug text-foreground sm:text-base">{L(fr, english)}</h3>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card py-10 sm:py-12">
          <div className={wrap + " grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr]"}>
            <div>
              <h2 className={title}>{L("Essayez les possibilités.", "Try the possibilities.")}</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{L("Explorez une carte, animez un schéma ou découvrez un graphique étape par étape.", "Explore a map, animate a diagram or discover a chart step by step.")}</p>
              <Link to="/decouvrir" className={secondary + " mt-5"}>{L("Démonstrations et tutoriels", "Demos and lessons")}<ArrowRight className="h-4 w-4" /></Link>
              <Link to="/guides/$slug" params={{slug:"lentille-convergente"}} className="mt-3 block text-sm font-semibold text-primary hover:underline">{L("À découvrir : pourquoi une lentille renverse-t-elle une image ?", "Discover: why does a lens invert an image?")}</Link>
            </div>
            <DemoShowcase />
          </div>
        </section>

        <section className="py-10 sm:py-12">
          <div className={wrap + " grid items-center gap-7 lg:grid-cols-2"}>
            <HeroPreview />
            <div>
              <h2 className={title}>{L("Un espace pour toutes vos idées.", "One workspace for all your ideas.")}</h2>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {[L("Créez avec précision.", "Create with precision."), L("Personnalisez chaque élément.", "Customise every element."), L("Ajoutez des animations et des interactions.", "Add animations and interactions.")].map(line => <li key={line} className="flex items-start gap-2"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-green" />{line}</li>)}
              </ul>
              <button type="button" onClick={() => setCreateOpen(true)} className={secondary + " mt-5"}>{L("Ouvrir l’éditeur", "Open the editor")}<ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card py-10 sm:py-12">
          <div className={wrap}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={title}>{L("Un point de départ pour créer.", "A starting point for creating.")}</h2>
              <Link to="/modeles" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Tous les modèles", "All templates")}<ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {featured.map((template, i) => {
                const label = templateText(template.id);
                const Icon = [BarChart3, FlaskConical, Presentation][i];
                return <Link key={template.id} to="/modeles" className="rounded-2xl border border-border bg-background p-4 hover:border-primary/40"><span className={"mb-3 flex h-10 w-10 items-center justify-center rounded-xl " + ["bg-brand-blue/15 text-brand-blue-ink","bg-brand-green/15 text-brand-green-ink","bg-brand-violet/15 text-brand-violet-ink"][i]}><Icon className="h-5 w-5" /></span><h3 className="font-semibold text-foreground">{tx(label.title)}</h3></Link>;
              })}
            </div>
          </div>
        </section>

        <section className="py-10 sm:py-12">
          <div className={wrap}>
            <div className="rounded-2xl border border-border bg-gradient-to-br from-brand-blue/10 via-card to-brand-green/10 p-6 text-center sm:p-9">
              <h2 className={title}>{L("Et si votre prochaine idée prenait vie ?", "What if your next idea came to life?")}</h2>
              <button type="button" onClick={() => setCreateOpen(true)} className={primary + " mt-5"}>{L("Commencer à créer", "Start creating")}<ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <CreateTypeDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
