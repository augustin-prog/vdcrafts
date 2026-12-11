import { READY_TEMPLATES } from "@/lib/editor/readyTemplates";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Layers } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import TryButton from "@/components/site/TryButton";
import CommunityLibrary from "@/components/site/CommunityLibrary";
import { TEMPLATES } from "@/lib/editor/templates";
import { TEMPLATE_CATEGORIES, templateText } from "@/lib/templateLabels";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/modeles")({
  head: () => ({
    meta: [
      { title: "Modèles — VDCrafts" },
      {
        name: "description",
        content:
          "Tous les modèles VDCrafts : page blanche, cartes du monde, d'Europe et de France, croquis, schéma scientifique, carte mentale, frise, graphique, figure géométrique et carte à animer.",
      },
      { property: "og:url", content: "https://vdcrafts.com/modeles" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.com/modeles" }],
  }),
  component: TemplatesPage,
});

function TemplatesPage() {
  const { lang, tx } = useLang();
  const { isAuthenticated } = useAuth();
  const [category, setCategory] = useState("Tous");
  const [tab,setTab]=useState("blank");
  const [query,setQuery]=useState("");
  const L=(fr,en)=>lang==="en"?en:fr;
  useEffect(()=>{const sync=()=>{if(window.location.hash==="#communaute")setTab("community");};sync();window.addEventListener("hashchange",sync);return()=>window.removeEventListener("hashchange",sync);},[]);

  const categories = [{ id: "Tous", label: { fr: "Tous", en: "All" } }, ...TEMPLATE_CATEGORIES];
  const templates = (tab==="ready"?READY_TEMPLATES:TEMPLATES.filter(template=>category==="Tous"||template.category===category)).filter(t=>[t.title,t.titleEn,t.subject,templateText(t.id).title.en].join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <PageShell
      eyebrow={lang === "en" ? "Templates" : "Modèles"}
      title={lang === "en" ? "Find a starting point for your ideas." : "Trouvez un point de départ pour vos idées."}
      intro={
        lang === "en"
          ? "Choose a blank starting point, an editable thematic template or a community creation. Every copy is independent."
          : "Choisissez une base vierge, un modèle thématique à personnaliser ou une création communautaire. Chaque copie est indépendante."
      }
      wide
    >
      <div className="mb-5 flex flex-wrap gap-2">{[["blank",L("Bases vierges","Blank bases")],["ready",L("Prêts à personnaliser","Ready to customize")],["community",L("Communauté","Community")]].map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setQuery("");}} className={cn("rounded-lg border border-border px-4 py-2 text-sm font-semibold",tab===id&&"bg-primary text-primary-foreground")}>{label}</button>)}</div>
      {tab!=="community"&&<><input aria-label={L("Rechercher un modèle","Search templates")} placeholder={L("Rechercher un modèle ou une matière…","Search a template or subject…")} value={query} onChange={e=>setQuery(e.target.value)} className="mb-4 w-full rounded-lg border border-border bg-background p-3 text-sm"/>
      {tab==="blank"&&<div className="mb-5 flex flex-wrap gap-1.5">
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            aria-pressed={category === item.id}
            className={cn(
              "rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors",
              category === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {tx(item.label)}
          </button>
        ))}
      </div>}
      <p className="mb-3 text-xs text-muted-foreground">{templates.length} {L("modèles","templates")}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => {
          const text = template.ready?{title:{fr:template.title,en:template.titleEn},text:{fr:template.description,en:template.descriptionEn}}:templateText(template.id);
          const categoryLabel = TEMPLATE_CATEGORIES.find((item) => item.id === template.category);
          return (
            <article key={template.id} className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-green/12 text-brand-green-ink">
                  <Layers className="h-4 w-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-cyan-ink">
                  {template.ready ? template.subject : categoryLabel ? tx(categoryLabel.label) : template.category}
                </span>
              </div>
              <h2 className="mt-2.5 text-[13.5px] font-bold text-foreground">{tx(text.title)}</h2>
              <p className="mt-1 flex-1 text-[11.5px] leading-relaxed text-muted-foreground">{tx(text.text)}</p>
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  search={{ create: "1", template: template.id }}
                  className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground"
                >
                  {lang === "en" ? "Use this template" : "Utiliser ce modèle"} <ArrowRight className="h-3 w-3" />
                </Link>
              ) : (
                <Link
                  to="/demo"
                  search={{ template: template.id }}
                  className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-border px-3 text-[11.5px] font-semibold text-foreground hover:bg-accent"
                >
                  {lang === "en" ? "Try in guest mode" : "Essayer en mode invité"} <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <p className="min-w-0 flex-1 text-[12px] text-muted-foreground">
          {lang === "en"
            ? "Sign in to keep your files, or open the editor right away without an account."
            : "Connectez-vous pour conserver vos supports, ou ouvrez l'éditeur tout de suite sans compte."}
        </p>
        <TryButton className="h-9 px-3.5 text-[12px]" />
      </div>
      </>}
      <section id="communaute" className="scroll-mt-24" hidden={tab!=="community"}>{tab==="community"&&<CommunityLibrary />}</section>
    </PageShell>
  );
}