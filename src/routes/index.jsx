import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock, Layers, Sparkles } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import TryButton from "@/components/site/TryButton";
import HeroVisual from "@/components/site/HeroVisual";
import DemoShowcase from "@/components/site/DemoShowcase";
import HeroPreview from "@/components/site/HeroPreview";
import FaqAccordion from "@/components/site/FaqAccordion";
import { CATEGORIES, FEATURES, AUDIENCES, READY, SOON } from "@/lib/siteContent";
import { TEMPLATES } from "@/lib/editor/templates";
import { templateText, TEMPLATE_CATEGORIES } from "@/lib/templateLabels";
import { FAQ } from "@/lib/faq";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VDCrafts — Créez, animez et donnez vie à vos idées." },
      {
        name: "description",
        content:
          "VDCrafts est une plateforme de création visuelle et interactive : cartes, schémas, graphiques, frises et présentations animées. Mode invité, compte gratuit, export PNG, PDF et SVG.",
      },
      { property: "og:title", content: "VDCrafts — Créez, animez et donnez vie à vos idées." },
      { property: "og:description", content: "Cartes, schémas, graphiques et présentations animées, pour tous les publics." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://vdcraft.base44.app/" },
    ],
    links: [{ rel: "canonical", href: "https://vdcraft.base44.app/" }],
  }),
  component: Home,
});

function SectionTitle({ eyebrow, title, text, className = "" }) {
  return (
    <div className={`max-w-2xl ${className}`}>
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-cyan-ink">{eyebrow}</p>
      <h2 className="mt-2 text-[1.55rem] font-extrabold tracking-[-0.03em] text-foreground sm:text-[1.95rem]">{title}</h2>
      {text ? <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">{text}</p> : null}
    </div>
  );
}

function Home() {
  const { t, tx, lang } = useLang();
  const featured = TEMPLATES.filter((item) =>
    ["blank", "world", "france", "science", "chart", "timeline", "mindmap", "interactive"].includes(item.id),
  );

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* ------------------------------- HERO ------------------------------- */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-70"
          style={{
            backgroundImage: "radial-gradient(hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
            maskImage: "radial-gradient(ellipse at 65% 0%, black 20%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(ellipse at 65% 0%, black 20%, transparent 72%)",
          }}
        />
        <div className="mx-auto grid w-full max-w-[1240px] items-center gap-12 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:pb-20 lg:pt-16">
          <div className="reveal">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-green/35 bg-brand-green/10 px-2.5 py-1 text-[11px] font-semibold text-brand-green-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan" />
              {t("home.badge")}
            </span>
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-cyan-ink">{t("home.devise")}</p>
            <h1 className="mt-3 text-[2.2rem] font-extrabold leading-[1.08] tracking-[-0.04em] text-foreground sm:text-[3.2rem]">
              {t("home.title")}
            </h1>
            <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-muted-foreground">{t("home.text")}</p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <TryButton className="h-11 px-5 text-[13.5px]" />
              <Link
                to="/modeles"
                className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition-colors hover:border-brand-cyan/40 hover:bg-brand-cyan/5"
              >
                {t("nav.templates")} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">{t("home.trust")}</p>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-5">
              {[
                { icon: Layers, label: lang === "en" ? "Layers and pages" : "Calques et pages" },
                { icon: Sparkles, label: lang === "en" ? "No-code interactions" : "Interactions sans code" },
                { icon: Check, label: lang === "en" ? "Guest mode" : "Mode invité" },
              ].map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <item.icon className="h-3.5 w-3.5 text-brand-cyan-ink" />
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          <div className="reveal lg:pl-2">
            <HeroVisual />
          </div>
        </div>
      </section>

      {/* ---------------------------- CATÉGORIES ---------------------------- */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle eyebrow={t("home.categories.eyebrow")} title={t("home.categories.title")} text={t("home.categories.text")} />
            <Link to="/fonctionnalites" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-[12px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent">
              {t("nav.features")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((category) => (
              <Link
                key={category.id}
                to="/guides/$slug"
                params={{ slug: category.guide }}
                className="group rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-green/40 hover:shadow-pop"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-green/12 text-brand-green-ink">
                  <category.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-[13.5px] font-bold tracking-tight text-foreground">{tx(category.title)}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{tx(category.text)}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-cyan-ink opacity-0 transition-opacity group-hover:opacity-100">
                  {lang === "en" ? "Open the guide" : "Ouvrir le guide"} <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------- DÉMONSTRATIONS ------------------------ */}
      <section className="border-y border-border bg-card py-14 sm:py-16">
        <div className="mx-auto grid w-full max-w-[1240px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <SectionTitle eyebrow={t("home.demo.eyebrow")} title={t("home.demo.title")} text={t("home.demo.text")} />
            <div className="mt-6 space-y-2.5">
              {[
                lang === "en" ? "A map that colours and reveals itself" : "Une carte qui se colorie et se révèle",
                lang === "en" ? "A cycle built step by step" : "Un cycle construit étape par étape",
                lang === "en" ? "A chart that comments itself" : "Un graphique qui se commente",
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success/12 text-success">
                    <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                  </span>
                  <span className="text-[12.5px] text-foreground/80">{line}</span>
                </div>
              ))}
            </div>
            <Link
              to="/decouvrir"
              className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground"
            >
              {t("nav.discover")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <DemoShowcase />
        </div>
      </section>

      {/* ------------------------------ ÉDITEUR ----------------------------- */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto grid w-full max-w-[1240px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
          <HeroPreview />
          <div>
            <SectionTitle eyebrow={t("home.editor.eyebrow")} title={t("home.editor.title")} text={t("home.editor.text")} />
            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {[
                lang === "en" ? "Layers, visibility, locking" : "Calques, visibilité, verrouillage",
                lang === "en" ? "Zoom, pan, snapping" : "Zoom, déplacement, accrochage",
                lang === "en" ? "Numeric position and size" : "Position et taille numériques",
                lang === "en" ? "Undo, grouping, alignment" : "Annuler, groupement, alignement",
                lang === "en" ? "Interactions and animations" : "Interactions et animations",
                lang === "en" ? "Export with preview" : "Export avec aperçu",
              ].map((line) => (
                <div key={line} className="rounded-lg border border-border bg-card px-3 py-2 text-[11.5px] font-medium text-foreground/80">
                  {line}
                </div>
              ))}
            </div>
            <TryButton className="mt-6 h-10 px-4 text-[12.5px]" label={lang === "en" ? "Open the editor" : "Ouvrir l'éditeur"} />
          </div>
        </div>
      </section>

      {/* ------------------------------ MODÈLES ----------------------------- */}
      <section className="border-y border-border bg-card py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle eyebrow={t("home.templates.eyebrow")} title={t("home.templates.title")} text={t("home.templates.text")} />
            <Link to="/modeles" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-[12px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent">
              {lang === "en" ? "All templates" : "Tous les modèles"} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((template) => {
              const text = templateText(template.id);
              const category = TEMPLATE_CATEGORIES.find((item) => item.id === template.category);
              return (
                <Link
                  key={template.id}
                  to="/modeles"
                  className="group flex flex-col rounded-xl border border-border bg-background p-4 transition-colors hover:border-brand-cyan/40 hover:bg-brand-cyan/5"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-cyan-ink">
                    {category ? tx(category.label) : template.category}
                  </span>
                  <h3 className="mt-1.5 text-[13px] font-bold text-foreground">{tx(text.title)}</h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{tx(text.text)}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                    {lang === "en" ? "Use this template" : "Utiliser ce modèle"} <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------- FONCTIONNALITÉS ----------------------- */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <SectionTitle eyebrow={t("home.features.eyebrow")} title={t("home.features.title")} />
          <div className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <article key={tx(feature.title)} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-violet/10 text-brand-violet-ink">
                  <feature.icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[12.5px] font-bold tracking-tight text-foreground">{tx(feature.title)}</h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{tx(feature.text)}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ PUBLICS ----------------------------- */}
      <section className="border-y border-border bg-card py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <SectionTitle eyebrow={t("home.audiences.eyebrow")} title={t("home.audiences.title")} text={t("home.audiences.text")} />
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {AUDIENCES.map((audience) => (
              <div key={tx(audience.title)} className="rounded-xl border border-border bg-background p-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-yellow/20 text-brand-yellow-ink">
                  <audience.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-2.5 text-[13px] font-bold text-foreground">{tx(audience.title)}</h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{tx(audience.text)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------- ÉTAT ------------------------------- */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto grid w-full max-w-[1240px] gap-4 px-4 sm:px-6 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-success">
              <Check className="h-3.5 w-3.5" strokeWidth={3} /> {lang === "en" ? "Available now" : "Disponible aujourd'hui"}
            </h3>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {READY.map((item) => (
                <li key={tx(item)} className="flex gap-2 text-[12px] text-foreground/80">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-success" />
                  {tx(item)}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <Clock className="h-3.5 w-3.5" /> {lang === "en" ? "In preparation" : "En préparation"}
            </h3>
            <ul className="mt-3 grid gap-1.5">
              {SOON.map((item) => (
                <li key={tx(item)} className="flex gap-2 text-[12px] text-muted-foreground">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
                  {tx(item)}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              {lang === "en"
                ? "These features are not available yet and are not presented as working."
                : "Ces fonctionnalités ne sont pas encore disponibles et ne sont pas présentées comme actives."}
            </p>
          </div>
        </div>
      </section>

      {/* -------------------------------- FAQ ------------------------------- */}
      <section className="border-y border-border bg-card py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle eyebrow={t("home.faq.eyebrow")} title={t("home.faq.title")} />
            <Link to="/aide" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-[12px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent">
              {t("home.faq.all")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-7">
            <FaqAccordion items={FAQ} limit={6} />
          </div>
        </div>
      </section>

      {/* -------------------------------- CTA ------------------------------- */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-5 rounded-xl border border-border bg-card p-6 shadow-card sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-[1.35rem] font-extrabold tracking-[-0.02em] text-foreground">{t("home.cta.title")}</h2>
              <p className="mt-1.5 text-[12.5px] text-muted-foreground">{t("home.cta.text")}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <TryButton className="h-9 px-3.5 text-[12px]" />
              <Link to="/demo" className="inline-flex h-9 items-center rounded-md border border-brand-cyan/40 px-3.5 text-[12px] font-semibold text-brand-cyan-ink transition-colors hover:bg-brand-cyan/10">
                {t("common.guest")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}