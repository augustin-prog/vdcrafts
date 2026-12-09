import LearningCatalog from "@/components/site/LearningCatalog";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import TryButton from "@/components/site/TryButton";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/decouvrir")({
  head: () => ({
    meta: [
      { title: "Découvrir VDCrafts — cours et tutoriels" },
      {
        name: "description",
        content:
          "Découvrez les cours, animations, exercices et tutoriels gratuits de VDCrafts.",
      },
      { property: "og:url", content: "https://vdcrafts.base44.app/decouvrir" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.base44.app/decouvrir" }],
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