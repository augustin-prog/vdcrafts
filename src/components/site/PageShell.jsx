import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

/** Ossature commune des pages publiques : en-tête, titre, contenu, pied de page. */
export default function PageShell({ eyebrow, title, intro, children, wide = false, aside = null }) {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className={`mx-auto w-full px-4 py-12 sm:px-6 sm:py-14 ${wide ? "max-w-[1240px]" : "max-w-[900px]"}`}>
        <header className="max-w-3xl">
          {eyebrow && eyebrow !== title ? <p className="mb-2 text-sm text-muted-foreground">{eyebrow}</p> : null}
          <h1 className="mt-2 text-[1.9rem] font-bold leading-tight tracking-tight text-foreground sm:text-[2.3rem]">
            {title}
          </h1>
          {intro ? <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-foreground/80">{intro}</p> : null}
          {aside}
        </header>
        <div className="mt-9">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}