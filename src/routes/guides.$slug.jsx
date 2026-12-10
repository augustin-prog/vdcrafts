import TopicLesson from "@/components/site/TopicLesson";
import LearningExtras from "@/components/site/LearningExtras";
import ScienceLesson from "@/components/site/ScienceLesson";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import TryButton from "@/components/site/TryButton";
import LensLesson from "@/components/site/LensLesson";
import { GUIDES, guideBySlug } from "@/lib/guides";
import { useLang } from "@/lib/i18n/LanguageContext";

const SEO_TITLES = {
  "carte-geographique": "Créer une carte ou un croquis de géographie en ligne",
  "carte-historique": "Créer une carte historique personnalisée en ligne",
  "schema-scientifique": "Créer un schéma scientifique en ligne",
  "graphique": "Créer un graphique à partir de données",
  "frise-chronologique": "Créer une frise chronologique en ligne",
  "carte-mentale": "Créer une carte mentale en ligne",
  "figure-geometrique": "Construire une figure géométrique en ligne",
  "presentation-animee": "Créer une présentation animée et interactive",
  "page-blanche": "Créer un support visuel personnalisé",
  "lentille-convergente": "Lentille convergente : cours et simulation interactive",
  "dispersion-lumineuse": "Dispersion de la lumière par un prisme : simulation et cours",
  "chute-resistance-air": "Chute libre et résistance de l’air : simulation et cours"
};

export const Route = createFileRoute("/guides/$slug")({
  loader: ({ params }) => {
    const guide = guideBySlug(params.slug);
    if (!guide) throw notFound();
    return { guide };
  },
  head: ({ loaderData }) => {
    const guide = loaderData?.guide;
    if (!guide) return { meta: [{ title: "Guide — VDCrafts" }] };
    const pageTitle = `${SEO_TITLES[guide.slug] || guide.title.fr} — ${guide.lesson === "topic" ? "Cours VDCrafts" : "VDCrafts"}`;
    return {
      meta: [
        { title: pageTitle },
        { name: "description", content: guide.intro.fr },
        { property: "og:title", content: pageTitle },
        { property: "og:description", content: guide.intro.fr },
        { property: "og:url", content: `https://vdcrafts.com/guides/${guide.slug}` },
      ],
      links: [{ rel: "canonical", href: `https://vdcrafts.com/guides/${guide.slug}` }],
    };
  },
  component: GuidePage,
});

const ACCENTS = ["bg-brand-blue", "bg-brand-cyan", "bg-brand-green", "bg-brand-violet"];

function GuidePage() {
  const { guide } = Route.useLoaderData();
  const { lang, tx } = useLang();
  const index = GUIDES.findIndex((item) => item.slug === guide.slug);
  const previous = GUIDES[index - 1];
  const next = GUIDES[index + 1];

  if (guide.lesson==="topic") return <PageShell eyebrow={tx(guide.category)} title={tx(guide.title)} intro={tx(guide.intro)} aside={<Link to="/decouvrir" hash="cours" className="text-sm text-primary">{lang==="en"?"All lessons":"Tous les cours"}</Link>}><LearningExtras key={guide.slug} guide={guide}><TopicLesson key={guide.slug} slug={guide.slug}/></LearningExtras></PageShell>;
  if (["dispersion","fall"].includes(guide.lesson)) return <PageShell eyebrow={tx(guide.category)} title={tx(guide.title)} intro={tx(guide.intro)} aside={<Link to="/decouvrir" hash="cours" className="text-sm text-primary">{lang==="en"?"All lessons":"Tous les cours"}</Link>}><LearningExtras key={guide.slug} guide={guide}><ScienceLesson key={guide.lesson} kind={guide.lesson}/></LearningExtras></PageShell>;
  if (guide.lesson === "lens") return (
    <PageShell eyebrow={tx(guide.category)} title={tx(guide.title)} intro={tx(guide.intro)}
      aside={<Link to="/decouvrir" hash="cours" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><ArrowLeft className="h-4 w-4"/>{lang === "en" ? "All interactive lessons" : "Tous les cours interactifs"}</Link>}>
      <LearningExtras key={guide.slug} guide={guide}><LensLesson /></LearningExtras>
    </PageShell>
  );

  return (
    <PageShell
      eyebrow={lang === "en" ? "Guide" : "Guide"}
      title={tx(guide.title)}
      intro={tx(guide.intro)}
      wide
      aside={
        <Link to="/aide" className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> {lang === "en" ? "All guides and FAQ" : "Tous les guides et la FAQ"}
        </Link>
      }
    >
      {guide.slug === "schema-scientifique" && <Link to="/guides/$slug" params={{slug:"lentille-convergente"}} className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-brand-cyan/30 bg-brand-cyan/5 p-4 text-sm font-semibold text-primary hover:underline">{lang === "en" ? "Interactive lesson: the converging lens" : "Cours interactif : la lentille convergente"}<ArrowRight className="h-4 w-4 shrink-0"/></Link>}
      {/* Illustration : les étapes du guide, reliées */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          {guide.steps.map((step, stepIndex) => (
            <div key={tx(step.fr ? { fr: step.fr[0], en: step.en[0] } : { fr: "", en: "" })} className="flex items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white ${ACCENTS[stepIndex % ACCENTS.length]}`}>
                {stepIndex + 1}
              </span>
              <span className="text-[11.5px] font-semibold text-foreground">{lang === "en" ? step.en[0] : step.fr[0]}</span>
              {stepIndex < guide.steps.length - 1 ? <span className="hidden h-px w-6 bg-border sm:block" /> : null}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {guide.steps.map((step, stepIndex) => {
          const [title, text] = lang === "en" ? step.en : step.fr;
          return (
            <article key={title} className="rounded-xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${ACCENTS[stepIndex % ACCENTS.length]}`}>
                  {stepIndex + 1}
                </span>
                <div>
                  <h2 className="text-[14px] font-bold tracking-tight text-foreground">{title}</h2>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-brand-green/30 bg-brand-green/5 p-4">
        <Check className="h-4 w-4 shrink-0 text-brand-green-ink" strokeWidth={3} />
        <p className="min-w-0 flex-1 text-[12px] text-foreground/80">
          {lang === "en"
            ? "Every step uses tools that are available today. The template opens blank, with an editable title only."
            : "Chaque étape utilise des outils disponibles aujourd'hui. Le modèle s'ouvre vierge, avec un seul titre modifiable."}
        </p>
        <TryButton className="h-9 px-3.5 text-[12px]" />
      </div>

      <nav className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        {previous ? (
          <Link to="/guides/$slug" params={{ slug: previous.slug }} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> {tx(previous.title)}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to="/guides/$slug" params={{ slug: next.slug }} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary hover:underline">
            {tx(next.title)} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </nav>
    </PageShell>
  );
}