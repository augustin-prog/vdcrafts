import { useState } from "react";
import AdSlot from "@/components/AdSlot";
import { Fragment } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, GraduationCap, Sparkles } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { TOOLS_LIST } from "@/lib/siteContent";
import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/outils")({
  head: () => ({
    meta: [
      { title: "Outils de dessin, cartographie et création visuelle — VDCrafts" },
      {
        name: "description",
        content:
          "Sélection, main, texte, formes, dessin, cartes, graphiques, tableaux, frises, images, animations et interactions : la liste des outils disponibles dans l'éditeur VDCrafts.",
      },
      { property: "og:url", content: "https://vdcrafts.com/outils" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.com/outils" }],
  }),
  component: ToolsPage,
});

function ToolsPage() {
  const { lang, tx } = useLang();
  const [level, setLevel] = useState("all");

  const tools = TOOLS_LIST.filter((tool) => level === "all" || tool.level === level);

  return (
    <PageShell
      eyebrow={lang === "en" ? "Tools" : "Outils"}
      title={lang === "en" ? "Every tool in the editor." : "Tous les outils de l'éditeur."}
      intro={
        lang === "en"
          ? "The same tools serve every content type. Beginner mode hides the advanced ones until you need them."
          : "Les mêmes outils servent tous les types de supports. Le mode débutant masque les outils avancés tant que vous n'en avez pas besoin."
      }
      wide
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {[
          { id: "all", label: lang === "en" ? "All" : "Tous" },
          { id: "essentiel", label: lang === "en" ? "Essentials" : "Essentiels" },
          { id: "avance", label: lang === "en" ? "Advanced" : "Avancés" },
        ].map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setLevel(option.id)}
            aria-pressed={level === option.id}
            className={cn(
              "rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors",
              level === option.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
        <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          {level === "avance" ? <Sparkles className="h-3.5 w-3.5 text-brand-violet-ink" /> : <GraduationCap className="h-3.5 w-3.5 text-brand-cyan-ink" />}
          {level === "avance"
            ? lang === "en"
              ? "Visible in advanced mode"
              : "Visible en mode avancé"
            : level === "essentiel"
              ? lang === "en"
                ? "Visible in beginner mode"
                : "Visible en mode débutant"
              : lang === "en"
                ? "All levels"
                : "Tous les niveaux"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool,index) => (
          <Fragment key={tx(tool.name)}>
          {index===Math.min(3,tools.length-1) && <div className="col-span-full"><AdSlot placement="tools" lang={lang} /></div>}
          <article key={tx(tool.name)} className="rounded-xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-cyan/12 text-brand-cyan-ink">
                <tool.icon className="h-4 w-4" />
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-success">
                <Check className="h-2.5 w-2.5" strokeWidth={3.5} /> {lang === "en" ? "Available" : "Disponible"}
              </span>
            </div>
            <h2 className="mt-2.5 text-[13px] font-bold text-foreground">{tx(tool.name)}</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{tx(tool.text)}</p>
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {tool.level === "avance" ? (lang === "en" ? "Advanced" : "Avancé") : lang === "en" ? "Essential" : "Essentiel"}
            </p>
          </article>
          </Fragment>
        ))}
      </div>

      <div className="mt-7 rounded-xl border border-border bg-muted/30 p-4">
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          {lang === "en"
            ? "The editor interface itself is being translated progressively: public pages, menus, settings, help and recorded answers are available in French and English today."
            : "L'interface de l'éditeur est traduite progressivement : les pages publiques, les menus, les paramètres, l'aide et les réponses enregistrées sont déjà disponibles en français et en anglais."}
        </p>
        <Link to="/aide" className="mt-2 inline-flex text-[12px] font-semibold text-primary hover:underline">
          {lang === "en" ? "Help and guides" : "Aide et guides"}
        </Link>
      </div>
    </PageShell>
  );
}