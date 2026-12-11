import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CreateTypeDialog from "@/components/site/CreateTypeDialog";
import HeroVisual, { CreationIllustration } from "@/components/site/HeroVisual";
import CommunityLibrary from "@/components/site/CommunityLibrary";
import { GUIDES } from "@/lib/guides";
import { groupLessons } from "@/lib/learningSubjects";
import { Atom, Globe, Calculator, Orbit, Dna, Landmark, Network, BarChart3, Palette, BookOpen } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
const SUBJECT_ICONS={atom:Atom,globe:Globe,calculator:Calculator,orbit:Orbit,dna:Dna,landmark:Landmark,network:Network,chart:BarChart3,palette:Palette,book:BookOpen};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VDCrafts — Créez, animez et donnez vie à vos idées." },
      {
        name: "description",
        content:
          "Créez des cartes, croquis, schémas et présentations interactives avec VDCrafts. Explorez aussi des cours gratuits, des simulations scientifiques et des quiz.",
      },
      { property: "og:title", content: "VDCrafts — Créez, animez et donnez vie à vos idées." },
      { property: "og:description", content: "Cartes, schémas, graphiques et présentations animées, cours interactifs et simulations scientifiques." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://vdcrafts.com/favicon.png" },
      { property: "og:image:alt", content: "Logo VDCrafts" },
      { property: "og:url", content: "https://vdcrafts.com/" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.com/" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": "https://vdcrafts.com/#website",
          "url": "https://vdcrafts.com/",
          "name": "VDCrafts",
          "description": "VDCrafts est une plateforme de création visuelle et interactive : cartes et croquis géographiques, schémas scientifiques, graphiques, frises chronologiques et présentations animées, avec des cours interactifs gratuits et des quiz.",
          "publisher": {
            "@id": "https://vdcrafts.com/#organization"
          },
          "inLanguage": [
            "fr",
            "en"
          ]
        },
        {
          "@type": "Organization",
          "@id": "https://vdcrafts.com/#organization",
          "name": "VDCrafts",
          "url": "https://vdcrafts.com/",
          "logo": "https://vdcrafts.com/favicon.png",
          "description": "VDCrafts est une plateforme de création visuelle et interactive : cartes et croquis géographiques, schémas scientifiques, graphiques, frises chronologiques et présentations animées, avec des cours interactifs gratuits et des quiz.",
          "sameAs": [
            "https://www.instagram.com/vdcrafts.officiel.fr/",
            "https://www.instagram.com/vdcrafts.official/",
            "https://www.youtube.com/@vdcrafts.officiel-s2o",
            "https://linktr.ee/VDCrafts"
          ]
        }
      ]
    }) }],
  }),
  component: Home,
});


const FAMILIES = [
  { fr: "Cartes et croquis", en: "Maps and sketches", template: "france", example: 1 },
  { fr: "Graphiques et tableaux", en: "Charts and tables", template: "chart", example: 0 },
  { fr: "Schémas et sciences", en: "Diagrams and science", template: "science", example: 2 },
  { fr: "Mathématiques et géométrie", en: "Math and geometry", template: "geometry", example: 3 },
  { fr: "Organisation et frises", en: "Organisation and timelines", template: "mindmap", example: 4 },
  { fr: "Présentations et création libre", en: "Presentations and free creation", template: "blank", example: 5 },
];
const wrap = "mx-auto w-full max-w-[1160px] px-4 sm:px-6";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-accent";
const title = "text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl";

function Home() {
  const { lang } = useLang();
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const en = lang === "en";
  const L = (fr, enText) => en ? enText : fr;
  const [createOpen, setCreateOpen] = useState(false);
  const courses = GUIDES.filter(guide => guide.lesson);
  const subjects = groupLessons(courses);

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

        <section id="exemples" className="py-8 sm:py-10">
          <div className={wrap}>
            <h2 className={title}>{L("Exemples de créations", "Creation examples")}</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {FAMILIES.map(({fr,en:english,template,example})=>(
                <Link key={template} to={isAuthenticated?"/dashboard":"/demo"} search={isAuthenticated?{create:"1",template}:{template}} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card hover:border-primary/50">
                  <div className="overflow-hidden border-b border-border bg-white"><CreationIllustration example={example} en={en}/></div>
                  <h3 className="px-3 py-2.5 text-sm font-semibold leading-snug">{L(fr,english)}</h3>
                </Link>
              ))}
            </div>
            <div className="mt-4 flex justify-center">
              <Link to="/modeles" className={secondary}>{L("Voir tous les modèles", "See all templates")}<ArrowRight className="h-4 w-4"/></Link>
            </div>
          </div>
        </section>

        <section id="cours" className="scroll-mt-24 border-t border-border py-8 sm:py-10">
          <div className={wrap}>
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className={title}>{L("Apprendre et réviser", "Learn and review")}</h2><Link to="/decouvrir" hash="cours" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Tous les cours","All lessons")}<ArrowRight className="h-4 w-4"/></Link></div>
            <p className="mt-2 text-sm text-muted-foreground">{courses.length} {L("cours gratuits, classés par matière.","free lessons, grouped by subject.")}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
              {subjects.map(subject=>{const Icon=SUBJECT_ICONS[subject.icon]||BookOpen;return <Link key={subject.id} to="/decouvrir" hash={"matiere-"+subject.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary/50"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg" style={{background:subject.color+"18",color:subject.color}}><Icon className="h-5 w-5"/></span><span className="min-w-0"><span className="block text-sm font-bold">{subject[en?"en":"fr"]}</span><span className="text-xs text-muted-foreground">{subject.lessons.length} {L("cours","lessons")}</span></span></Link>;})}
            </div>
          </div>
        </section>

        <CommunityLibrary compact />

        <section id="offres" className="border-t border-border py-8 sm:py-10">
          <div className={wrap}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={title}>{L("Offres", "Plans")}</h2>
              <Link to="/tarifs" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Comparer les offres", "Compare plans")}<ArrowRight className="h-4 w-4"/></Link>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{L("Aucun abonnement payant n’est nécessaire pour utiliser VDCrafts et suivre les cours.", "No paid subscription is required to use VDCrafts and take lessons.")}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {[[L("Invité","Guest"),L("Sans compte","No account"),L("Créer sans sauvegarde en ligne.","Create without online saving.")],[L("Free","Free"),L("Gratuit","Free"),L("Créer et enregistrer ses supports.","Create and save projects.")],[L("Pro","Pro"),L("Facultatif · en préparation","Optional · in preparation"),L("Des limites plus élevées.","Higher limits.")]].map(([name,label,description])=>(
                <article key={name} className="rounded-xl border border-border bg-card p-3"><h3 className="text-sm font-bold">{name}</h3><p className="mt-1 text-sm font-semibold text-brand-blue-ink">{label}</p><p className="mt-1 text-xs text-muted-foreground">{description}</p></article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <CreateTypeDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
