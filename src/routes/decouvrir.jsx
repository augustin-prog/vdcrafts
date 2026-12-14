import LearningCatalog from "@/components/site/LearningCatalog";
import PersonalLearn from "@/components/site/PersonalLearn";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import TryButton from "@/components/site/TryButton";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/decouvrir")({
  head: () => ({
    meta: [
      { title: "Cours interactifs, simulations et quiz gratuits — VDCrafts" },
      {
        name: "description",
        content:
          "Apprenez avec des cours interactifs, des simulations de physique, des animations en géographie et en sciences, des quiz et des tutoriels gratuits.",
      },
      { property: "og:url", content: "https://vdcrafts.com/decouvrir" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.com/decouvrir" }],
  }),
  component: DiscoverPage,
});

function DiscoverPage() {
  const { lang } = useLang();

  return (
    <PageShell
      eyebrow={lang === "en" ? "Discover" : "Découvrir"}
      title={lang === "en" ? "Learn with VDCrafts." : "Apprenez avec VDCrafts."}
      intro={
        lang === "en"
          ? "Explore free lessons, animations and revision exercises."
          : "Découvrez des cours, animations et exercices de révision gratuits."
      }
      wide
    >
      <nav aria-label={lang === "en" ? "Physics simulations" : "Simulations de physique"} className="mb-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-primary">
        {[["lentille-convergente", "Lentille convergente", "Converging lens"], ["dispersion-lumineuse", "Dispersion de la lumière", "Light dispersion"], ["chute-resistance-air", "Chute et résistance de l’air", "Falling and air resistance"]].map(([slug, fr, en]) => <Link key={slug} to="/guides/$slug" params={{ slug }} className="hover:underline">{lang === "en" ? en : fr}</Link>)}
      </nav>
      <section id="learn" className="mb-8 scroll-mt-24"><PersonalLearn /></section>
      <section id="cours" className="mb-8 scroll-mt-24"><LearningCatalog /></section>
      <div className="mt-8 flex flex-wrap gap-2">
        <TryButton className="h-10 px-4 text-[12.5px]" />
        <Link to="/modeles" className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-4 text-[12.5px] font-semibold text-foreground hover:bg-accent">
          {lang === "en" ? "Browse templates" : "Parcourir les modèles"} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </PageShell>
  );
}