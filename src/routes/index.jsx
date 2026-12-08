import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, FlaskConical, Map as MapIcon, Shapes, Network, Presentation } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CreateTypeDialog from "@/components/site/CreateTypeDialog";
import HeroVisual, { CreationIllustration } from "@/components/site/HeroVisual";
import CommunityLibrary from "@/components/site/CommunityLibrary";
import { GUIDES } from "@/lib/guides";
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
  { icon: MapIcon, color: "bg-brand-blue/15 text-brand-blue-ink", fr: "Cartes et croquis", en: "Maps and sketches", template: "france", example: 1 },
  { icon: BarChart3, color: "bg-brand-green/15 text-brand-green-ink", fr: "Graphiques et tableaux", en: "Charts and tables", template: "chart", example: 0 },
  { icon: FlaskConical, color: "bg-brand-yellow/20 text-brand-yellow-ink", fr: "Schémas et sciences", en: "Diagrams and science", template: "science", example: 2 },
  { icon: Shapes, color: "bg-brand-violet/15 text-brand-violet-ink", fr: "Mathématiques et géométrie", en: "Math and geometry", template: "geometry", example: 3 },
  { icon: Network, color: "bg-brand-cyan/15 text-brand-cyan-ink", fr: "Organisation et frises", en: "Organisation and timelines", template: "mindmap", example: 4 },
  { icon: Presentation, color: "bg-brand-orange/15 text-brand-orange-ink", fr: "Présentations et création libre", en: "Presentations and free creation", template: "blank", example: 5 },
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
  const courses = GUIDES.filter(guide => guide.lesson);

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

        <section className="py-12 sm:py-16">
          <div className={wrap}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className={title}>{L("Que souhaitez-vous créer ?", "What would you like to create?")}</h2>
              <Link to="/modeles" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Voir tous les modèles", "See all templates")}<ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
              {FAMILIES.map(({icon:Icon,color,fr,en:english,template,example})=>(
                <Link key={template} to={isAuthenticated?"/dashboard":"/demo"} search={isAuthenticated?{create:"1",template}:{template}} className="group min-w-0 overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/40">
                  <div className="border-b border-border bg-white"><CreationIllustration example={example} en={en}/></div>
                  <div className="flex items-center gap-2 p-3 sm:p-4"><span className={"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg "+color}><Icon className="h-4 w-4"/></span><h3 className="text-sm font-semibold leading-snug">{L(fr,english)}</h3></div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="cours" className="scroll-mt-24 border-y border-border bg-card py-12 sm:py-16">
          <div className={wrap}>
            <div className="flex flex-wrap items-end justify-between gap-3"><h2 className={title}>{L("Apprendre et expérimenter", "Learn and experiment")}</h2><Link to="/decouvrir" hash="cours" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Tous les cours et tutoriels","All lessons and tutorials")}<ArrowRight className="h-4 w-4"/></Link></div>
            <p className="mt-2 text-sm text-muted-foreground">{L("Des cours visuels et interactifs, accessibles gratuitement sans compte.", "Visual, interactive lessons, free without an account.")}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map(guide=><Link key={guide.slug} to="/guides/$slug" params={{slug:guide.slug}} className="overflow-hidden rounded-2xl border border-border bg-background transition-colors hover:border-primary/40">
                {guide.lesson==="lens"&&<div className="border-b border-border bg-white"><CreationIllustration example={2} en={en}/></div>}
                <div className="p-4"><p className="text-xs font-semibold text-brand-cyan-ink">{tx(guide.category)}</p><h3 className="mt-2 text-base font-bold">{tx(guide.title)}</h3><p className="mt-2 text-xs text-muted-foreground">{tx(guide.lessonSummary)}</p><span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">{L("Commencer le cours","Start lesson")}<ArrowRight className="h-4 w-4"/></span></div>
              </Link>)}
            </div>
          </div>
        </section>

        <section id="communaute" className="scroll-mt-24 py-12 sm:py-16">
          <div className={wrap}><CommunityLibrary compact /></div>
        </section>

        <section className="border-t border-border py-12 sm:py-16">
          <div className={wrap}>
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className={title}>{L("Créez gratuitement, à votre rythme.", "Create for free, at your own pace.")}</h2><Link to="/tarifs" className="text-sm font-semibold text-primary hover:underline">{L("Comparer les offres","Compare plans")} →</Link></div>
              <p className="mt-3 max-w-3xl text-sm text-muted-foreground">{L("Aucun abonnement payant n’est nécessaire pour commencer à créer ou suivre les cours. Choisissez une offre seulement si vos besoins évoluent.", "No paid subscription is required to start creating or take lessons. Choose a plan only if your needs change.")}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[[L("Invité","Guest"),L("Essayer sans compte","Try without an account"),L("Créez et explorez sans enregistrement en ligne.","Create and explore without online storage.")],[L("Free","Free"),L("Gratuit","Free"),L("Enregistrez vos supports avec un compte gratuit, dans les limites de l’offre.","Save projects with a free account, within plan limits.")],[L("Pro","Pro"),L("En préparation","In preparation"),L("Des limites plus élevées pour les besoins avancés. Facultatif.","Higher limits for advanced needs. Optional.")]].map(([name,label,description])=><article key={name} className="rounded-xl border border-border bg-background p-4"><h3 className="font-bold">{name}</h3><p className="mt-1 text-sm font-semibold text-brand-blue-ink">{label}</p><p className="mt-2 text-sm text-muted-foreground">{description}</p></article>)}
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <CreateTypeDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
