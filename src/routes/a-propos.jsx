import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Database, ShieldCheck, Users } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import TryButton from "@/components/site/TryButton";
import { useLang } from "@/lib/i18n/LanguageContext";
import { AUDIENCES, READY, SOON } from "@/lib/siteContent";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos de VDCrafts — création visuelle et interactive pour tous" },
      {
        name: "description",
        content:
          "VDCrafts est une plateforme universelle de création visuelle et interactive : cartes, schémas, graphiques, frises et présentations animées. Découvrez la mission, les principes et les sources de données.",
      },
      { property: "og:url", content: "https://vdcrafts.base44.app/a-propos" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.base44.app/a-propos" }],
  }),
  component: AboutPage,
});

const SECTIONS = [
  {
    id: "mission",
    title: { fr: "Notre mission", en: "Our mission" },
    text: {
      fr: "VDCrafts existe pour qu'une idée devienne un support clair sans passer par un logiciel de graphisme. La plateforme réunit dans un même éditeur les cartes, les schémas, les graphiques, les frises et les présentations, avec des interactions et des animations accessibles sans code. L'objectif n'est pas de remplacer les outils professionnels, mais de rendre la création visuelle immédiate pour une personne qui n'a ni formation graphique ni temps à perdre.",
      en: "VDCrafts exists so an idea can become clear content without design software. The platform brings maps, diagrams, charts, timelines and presentations into one editor, with interactions and animations that need no code. The goal is not to replace professional tools, but to make visual creation immediate for someone with no design training and no time to lose.",
    },
  },
  {
    id: "who",
    title: { fr: "À qui s'adresse VDCrafts", en: "Who VDCrafts is for" },
    text: {
      fr: "Aux élèves et étudiants qui révisent, aux enseignants qui projettent, aux professionnels et aux entreprises qui expliquent, aux créateurs de contenu qui préparent un visuel, et au grand public qui veut donner forme à une idée. Aucun statut, aucune expertise préalable et aucune connaissance en programmation ne sont requis. L'assistant Vizio ou Crafta reste facultatif.",
      en: "Pupils and students revising, teachers presenting, professionals and companies explaining, content creators preparing a visual, and anyone who wants to give shape to an idea. No status, prior expertise or programming knowledge is required. The Vizio or Crafta assistant remains optional.",
    },
  },
  {
    id: "principles",
    title: { fr: "Nos principes", en: "Our principles" },
    text: {
      fr: "Trois règles guident le produit. D'abord la fiabilité : les fonds de cartes viennent de sources documentées et ne sont jamais inventés par une IA. Ensuite la transparence : une fonctionnalité en préparation est annoncée comme telle, jamais présentée comme active. Enfin la maîtrise : vos créations restent votre propriété, vos projets sont privés par défaut et les couleurs de l'interface ne modifient jamais celles de vos supports.",
      en: "Three rules guide the product. First reliability: map backgrounds come from documented sources and are never invented by an AI. Then transparency: a feature in preparation is labelled as such, never presented as working. Finally control: your creations remain yours, your projects are private by default, and interface colours never change the colours of your files.",
    },
  },
];

function AboutPage() {
  const { lang, tx } = useLang();

  return (
    <PageShell
      eyebrow={lang === "en" ? "About" : "À propos"}
      title={lang === "en" ? "A universal tool for visual ideas." : "Un outil universel pour les idées visuelles."}
      intro={
        lang === "en"
          ? "VDCrafts is a visual and interactive creation platform. It started in the classroom and is now designed for everyone who needs to explain, show or build something visually."
          : "VDCrafts est une plateforme de création visuelle et interactive. Née dans la classe, elle s'adresse aujourd'hui à toutes les personnes qui doivent expliquer, montrer ou construire quelque chose de visuel."
      }
      wide
    >
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          {SECTIONS.map((section) => (
            <section key={section.id} className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-foreground">{tx(section.title)}</h2>
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{tx(section.text)}</p>
            </section>
          ))}
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-cyan-ink">
              <Database className="h-3.5 w-3.5" /> {lang === "en" ? "Map sources" : "Sources cartographiques"}
            </p>
            <ul className="mt-2.5 space-y-1.5 text-[11.5px] text-muted-foreground">
              <li>Natural Earth — {lang === "en" ? "public domain" : "domaine public"}</li>
              <li>IGN — {lang === "en" ? "open licence" : "licence ouverte"}</li>
              <li>{lang === "en" ? "Historical map sources documented in the app" : "Sources historiques documentées dans l'application"}</li>
              <li>{lang === "en" ? "GeoJSON, SVG, PNG and JPEG imports" : "Imports GeoJSON, SVG, PNG et JPEG"}</li>
            </ul>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-green-ink">
              <ShieldCheck className="h-3.5 w-3.5" /> {lang === "en" ? "Privacy" : "Confidentialité"}
            </p>
            <ul className="mt-2.5 space-y-1.5 text-[11.5px] text-muted-foreground">
              <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-success" strokeWidth={3} /> {lang === "en" ? "Projects private by default" : "Projets privés par défaut"}</li>
              <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-success" strokeWidth={3} /> {lang === "en" ? "Server-side permission checks" : "Permissions vérifiées côté serveur"}</li>
              <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-success" strokeWidth={3} /> {lang === "en" ? "History and memory off by default" : "Historique et mémoire désactivés par défaut"}</li>
            </ul>
            <Link to="/confidentialite" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary hover:underline">
              {lang === "en" ? "Read the privacy page" : "Lire la page confidentialité"} <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-violet-ink">
              <Users className="h-3.5 w-3.5" /> {lang === "en" ? "Talk to us" : "Nous écrire"}
            </p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
              {lang === "en"
                ? "Questions, bugs and suggestions go through the contact form. No response time is guaranteed."
                : "Les questions, bugs et suggestions passent par le formulaire de contact. Aucun délai de réponse n'est garanti."}
            </p>
            <Link to="/contact" className="mt-3 inline-flex h-8 items-center rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground">
              Contact
            </Link>
          </div>
        </aside>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">{lang === "en" ? "Who is VDCrafts for?" : "À qui s’adresse VDCrafts ?"}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCES.map(({icon: Icon, title, text}) => (
            <article key={tx(title)} className="rounded-xl border border-border bg-card p-4">
              <Icon className="h-5 w-5 text-brand-blue-ink" />
              <h3 className="mt-2 text-sm font-semibold text-foreground">{tx(title)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{tx(text)}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-bold text-foreground">{lang === "en" ? "Available now" : "Disponible aujourd’hui"}</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {READY.map(item => <li key={tx(item)} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />{tx(item)}</li>)}
          </ul>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-bold text-foreground">{lang === "en" ? "In preparation" : "En préparation"}</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {SOON.map(item => <li key={tx(item)}>{tx(item)}</li>)}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">{lang === "en" ? "These features are not available yet." : "Ces fonctionnalités ne sont pas encore disponibles."}</p>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <p className="min-w-0 flex-1 text-[12px] text-muted-foreground">
          {lang === "en" ? "Try the editor, with or without an account." : "Essayez l'éditeur, avec ou sans compte."}
        </p>
        <TryButton className="h-9 px-3.5 text-[12px]" />
      </div>
    </PageShell>
  );
}