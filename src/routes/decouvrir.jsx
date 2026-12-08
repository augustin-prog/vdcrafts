import LearningCatalog from "@/components/site/LearningCatalog";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock, Compass, Layers, MousePointerClick, Presentation } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import DemoShowcase from "@/components/site/DemoShowcase";
import TryButton from "@/components/site/TryButton";
import { READY, SOON } from "@/lib/siteContent";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/decouvrir")({
  head: () => ({
    meta: [
      { title: "Découvrir VDCrafts — démonstrations et usages" },
      {
        name: "description",
        content:
          "Découvrez VDCrafts en action : carte qui se révèle, schéma animé, graphique commenté, et les usages réels selon votre public. Ce qui est disponible et ce qui est en préparation.",
      },
      { property: "og:url", content: "https://vdcrafts.base44.app/decouvrir" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.base44.app/decouvrir" }],
  }),
  component: DiscoverPage,
});

const USES = [
  {
    icon: Compass,
    title: { fr: "Expliquer un territoire", en: "Explain a territory" },
    text: {
      fr: "Une carte, trois figurés et une légende suffisent pour rendre une organisation spatiale évidente.",
      en: "One map, three symbols and a legend are enough to make a spatial organisation obvious.",
    },
  },
  {
    icon: Layers,
    title: { fr: "Dérouler un raisonnement", en: "Unfold a reasoning" },
    text: {
      fr: "Les étapes révèlent une couche à la fois : le public suit la démonstration au lieu de tout lire d'un coup.",
      en: "Steps reveal one layer at a time: the audience follows the reasoning instead of reading everything at once.",
    },
  },
  {
    icon: MousePointerClick,
    title: { fr: "Faire manipuler", en: "Let people interact" },
    text: {
      fr: "Un clic ouvre une fiche, change une couleur, révèle un flux : le support devient un outil, pas une affiche.",
      en: "A click opens a card, changes a colour, reveals a flow: the content becomes a tool, not a poster.",
    },
  },
  {
    icon: Presentation,
    title: { fr: "Projeter sans logiciel", en: "Present without software" },
    text: {
      fr: "Le mode présentation s'ouvre dans le navigateur, avec zoom, déplacement et annotations.",
      en: "Presentation mode opens in the browser, with zoom, panning and annotations.",
    },
  },
];

function DiscoverPage() {
  const { lang, tx } = useLang();

  return (
    <PageShell
      eyebrow={lang === "en" ? "Discover" : "Découvrir"}
      title={lang === "en" ? "See VDCrafts in motion." : "Voyez VDCrafts en mouvement."}
      intro={
        lang === "en"
          ? "Short demonstrations built with the editor's own tools, real use cases, and a clear separation between what works today and what is still being prepared."
          : "Des démonstrations courtes construites avec les outils de l'éditeur, des usages réels, et une séparation nette entre ce qui fonctionne aujourd'hui et ce qui reste en préparation."
      }
      wide
    >
      <section id="cours" className="mb-8 scroll-mt-24"><LearningCatalog /></section>
      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <DemoShowcase />
        <div className="grid gap-3 sm:grid-cols-2">
          {USES.map((use) => (
            <article key={tx(use.title)} className="rounded-xl border border-border bg-card p-4 shadow-card">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-violet/10 text-brand-violet-ink">
                <use.icon className="h-4 w-4" />
              </span>
              <h2 className="mt-2.5 text-[13px] font-bold text-foreground">{tx(use.title)}</h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{tx(use.text)}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 shadow-card">
          <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-success">
            <Check className="h-3.5 w-3.5" strokeWidth={3} /> {lang === "en" ? "Available now" : "Disponible aujourd'hui"}
          </h2>
          <ul className="mt-3 grid gap-1.5">
            {READY.map((item) => (
              <li key={tx(item)} className="flex gap-2 text-[12.5px] text-foreground/80">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-success" />
                {tx(item)}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-dashed border-border bg-muted/30 p-5">
          <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <Clock className="h-3.5 w-3.5" /> {lang === "en" ? "In preparation" : "En préparation"}
          </h2>
          <ul className="mt-3 grid gap-1.5">
            {SOON.map((item) => (
              <li key={tx(item)} className="flex gap-2 text-[12.5px] text-muted-foreground">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
                {tx(item)}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            {lang === "en"
              ? "These are deliberately not built yet, and nothing in the app pretends they work."
              : "Ces éléments ne sont volontairement pas encore développés, et rien dans l'application ne prétend qu'ils fonctionnent."}
          </p>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <TryButton className="h-10 px-4 text-[12.5px]" />
        <Link to="/modeles" className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-4 text-[12.5px] font-semibold text-foreground hover:bg-accent">
          {lang === "en" ? "Browse templates" : "Parcourir les modèles"} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </PageShell>
  );
}