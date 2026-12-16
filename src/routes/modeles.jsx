import { READY_TEMPLATES } from "@/lib/editor/readyTemplates";
import { useEffect, useState } from "react";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import ExpandablePreview from "@/components/ui/ExpandablePreview";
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
  const hash=useLocation({select:location=>location.hash});
  useEffect(()=>{if(String(hash||"").replace(/^#/,"")==="communaute")setTab("community");},[hash]);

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
      <div role="group" aria-label={L("Types de modèles","Template types")} className="relative mb-5 grid grid-cols-3 rounded-xl border border-border bg-muted p-1">
        <span aria-hidden="true" className="motion-tab-thumb pointer-events-none absolute inset-y-1 left-1 w-[calc((100%_-_0.5rem)/3)] rounded-lg bg-primary shadow-sm" style={{transform:"translateX("+Math.max(0,["blank","ready","community"].indexOf(tab))*100+"%)"}}/>
        {[["blank",L("Bases vierges","Blank bases")],["ready",L("Prêts à personnaliser","Ready to customize")],["community",L("Communauté","Community")]].map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setQuery("");}} className={cn("ui-press relative z-10 min-h-11 rounded-lg px-1 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm",tab===id?"text-primary-foreground":"text-muted-foreground")}>{label}</button>)}
      </div>
      {tab!=="community"&&<><label className="mb-1 block text-sm font-medium" htmlFor="template-search">{L("Rechercher un modèle","Search templates")}</label><input id="template-search" aria-label={L("Rechercher un modèle","Search templates")} placeholder={L("Rechercher un modèle ou une matière…","Search a template or subject…")} value={query} onChange={e=>setQuery(e.target.value)} className="mb-4 w-full rounded-lg border border-border bg-background p-3 text-sm"/>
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
      {!templates.length&&<div className="py-8 text-sm"><p>{L("Aucun modèle correspondant. Essayez un autre mot ou élargissez la catégorie.","No matching templates. Try another word or broaden the category.")}</p><button type="button" className="mt-3 font-semibold text-primary underline" onClick={()=>{setQuery("");setCategory("Tous");}}>{L("Effacer les filtres","Clear filters")}</button></div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => {
          const text = template.ready?{title:{fr:template.title,en:template.titleEn},text:{fr:template.description,en:template.descriptionEn}}:templateText(template.id);
          const categoryLabel = TEMPLATE_CATEGORIES.find((item) => item.id === template.category);
          return (
            <article key={template.id} className="lesson-card-preview flex flex-col rounded-lg border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {template.ready ? template.subject : categoryLabel ? tx(categoryLabel.label) : template.category}
                </span>
              </div>
              <h2 className="mt-2.5 text-[13.5px] font-bold text-foreground">{tx(text.title)}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{tx(text.text)}</p>
              <ExpandablePreview label={L("Aperçu","Preview")} closeLabel={L("Réduire l’aperçu","Collapse preview")}>
                {template.ready&&template.previewBlocks?<ul className="space-y-1.5">{template.previewBlocks.map((block,i)=><li key={i} className="rounded-md border border-border bg-muted/50 p-2"><strong className="block text-foreground">{block[lang==="en"?"en":"fr"][0]}</strong>{block[lang==="en"?"en":"fr"][1]}</li>)}</ul>:<div className="rounded-md border border-border bg-muted/50 p-3"><span className="block font-semibold text-foreground">{tx(text.title)}</span>{L("Base personnalisable dans l’éditeur.","Customizable starting point in the editor.")}</div>}
              </ExpandablePreview>
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  search={{ create: "1", template: template.id }}
                  className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground"
                >
                  {lang === "en" ? "Use this template" : "Utiliser ce modèle"}
                </Link>
              ) : (
                <Link
                  to="/demo"
                  search={{ template: template.id }}
                  className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-border px-3 text-[11.5px] font-semibold text-foreground hover:bg-accent"
                >
                  {lang === "en" ? "Try in guest mode" : "Essayer en mode invité"}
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