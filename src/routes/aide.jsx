import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Search, Sparkles, X } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import FaqAccordion from "@/components/site/FaqAccordion";
import { FAQ, FAQ_CATEGORIES } from "@/lib/faq";
import { searchFaq } from "@/lib/faqMatch";
import { GUIDES } from "@/lib/guides";
import { TUTORIALS } from "@/lib/siteContent";
import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/aide")({
  head: () => ({
    meta: [
      { title: "Aide, FAQ et guides — VDCrafts" },
      {
        name: "description",
        content:
          "Recherchez une réponse parmi les questions enregistrées sur la création, les cartes, les graphiques, les animations, les exports, la confidentialité et les comptes. Guides par type de support et tutoriels.",
      },
      { property: "og:url", content: "https://vdcrafts.base44.app/aide" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.base44.app/aide" }],
  }),
  component: HelpPage,
});

function HelpPage() {
  const { lang, tx, t } = useLang();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const results = useMemo(() => {
    if (query.trim()) return searchFaq(query, lang);
    return category === "all" ? FAQ : FAQ.filter((item) => item.category === category);
  }, [query, category, lang]);

  return (
    <PageShell
      eyebrow={lang === "en" ? "Help" : "Aide"}
      title={lang === "en" ? "Find an answer, then a guide." : "Trouvez une réponse, puis un guide."}
      intro={
        lang === "en"
          ? `${FAQ.length} recorded questions, searchable without any AI call or integration credit. Guides and tutorials cover each content type step by step.`
          : `${FAQ.length} questions enregistrées, cherchables sans aucun appel à l'IA ni crédit d'intégration. Des guides et tutoriels détaillent chaque type de support.`
      }
      wide
    >
      <section id="faq">
        <div className="rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("faq.searchPlaceholder")}
              aria-label={t("faq.searchPlaceholder")}
              className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-9 text-[13px] text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label={t("common.cancel")} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setQuery("");
              }}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                !query && category === "all" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {t("common.all")}
            </button>
            {FAQ_CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCategory(item.id);
                  setQuery("");
                }}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  !query && category === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {tx(item.label)}
              </button>
            ))}
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
            <Sparkles className="h-3 w-3 text-brand-violet-ink" />
            {t("faq.recorded")} · {results.length} {t("faq.results")}
          </p>
        </div>

        <div className="mt-4">
          {results.length ? (
            <FaqAccordion items={results} showCategory={!query} />
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
              <p className="text-[13px] font-semibold text-foreground">{t("faq.noResult")}</p>
              <Link to="/contact" className="mt-2 inline-flex text-[12px] font-semibold text-primary hover:underline">
                {t("faq.askTeam")}
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-foreground">
            {lang === "en" ? "Guides by content type" : "Guides par type de support"}
          </h2>
          <span className="text-[11px] text-muted-foreground">{GUIDES.length}</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              to="/guides/$slug"
              params={{ slug: guide.slug }}
              className="group rounded-xl border border-border bg-card p-4 shadow-card transition-colors hover:border-brand-green/40"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-green/12 text-brand-green-ink">
                <BookOpen className="h-4 w-4" />
              </span>
              <h3 className="mt-2.5 text-[13px] font-bold text-foreground">{tx(guide.title)}</h3>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{tx(guide.intro)}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-cyan-ink">
                {lang === "en" ? "Read the guide" : "Lire le guide"} <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-foreground">
          {lang === "en" ? "Illustrated tutorials" : "Tutoriels illustrés"}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TUTORIALS.map((tutorial, index) => (
            <article key={tutorial.id} className="rounded-xl border border-border bg-card p-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-violet/12 text-[11px] font-bold text-brand-violet-ink">
                {index + 1}
              </span>
              <h3 className="mt-2.5 text-[12.5px] font-bold text-foreground">{tx(tutorial.title)}</h3>
              <ol className="mt-2 space-y-1">
                {tutorial.steps.map((step, stepIndex) => (
                  <li key={tx(step)} className="flex gap-1.5 text-[11px] text-muted-foreground">
                    <span className="font-semibold text-brand-cyan-ink">{stepIndex + 1}.</span>
                    {tx(step)}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-xl border border-border bg-card p-5">
        <h2 className="text-[13px] font-bold text-foreground">
          {lang === "en" ? "Still stuck?" : "Toujours bloqué ?"}
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {lang === "en"
            ? "Write to the team with what you were doing and what happened. No response time is guaranteed."
            : "Écrivez à l'équipe en précisant ce que vous faisiez et ce qui s'est passé. Aucun délai de réponse n'est garanti."}
        </p>
        <Link to="/contact" className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground">
          {t("faq.askTeam")} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </PageShell>
  );
}