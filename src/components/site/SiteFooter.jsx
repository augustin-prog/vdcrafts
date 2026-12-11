import { Link } from "@tanstack/react-router";
import { Instagram, Youtube, Link2 } from "lucide-react";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function SiteFooter() {
  const { t, lang } = useLang();

  const product = [
    { to: "/fonctionnalites", label: t("nav.features") },
    { to: "/outils", label: t("nav.tools") },
    { to: "/modeles", label: t("nav.templates") },
    { to: "/decouvrir", label: t("nav.discover") },
    { to: "/tarifs", label: lang === "en" ? "Pricing" : "Tarifs" },
  ];
  const resources = [
    { to: "/aide", label: t("nav.help") },
    { to: "/guide", label: "Guides" },
    { to: "/a-propos", label: t("nav.about") },
    { to: "/a-propos", hash: "a-venir", label: lang === "en" ? "Coming soon" : "À venir" },
    { to: "/contact", label: "Contact" },
  ];
  const legal = [
    { to: "/confidentialite", label: t("footer.privacy") },
    { to: "/mentions-legales", label: t("footer.terms") },
  ];

  const linkClass = "text-[12px] text-foreground/80 transition-colors hover:text-brand-cyan-ink";

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid w-full max-w-[1240px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo size={28} />
          <p className="mt-3 max-w-xs text-[12px] leading-relaxed text-muted-foreground">{t("footer.tagline")}</p>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-cyan-ink">
            {t("home.devise")}
          </p>
          <div className="mt-4">
            <LanguageSwitcher />
            <nav aria-label={lang === "en" ? "Official social links" : "Réseaux sociaux officiels"} className="mt-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{lang === "en" ? "Follow VDCrafts" : "Suivre VDCrafts"}</p>
              <ul className="mt-3 flex flex-nowrap items-center gap-2.5">
                {[
                  { label: "Instagram", language: "FR", href: "https://www.instagram.com/vdcrafts.officiel.fr/", Icon: Instagram, accent: "group-hover:text-brand-cyan-ink" },
                  { label: "Instagram", language: "EN", href: "https://www.instagram.com/vdcrafts.official/", Icon: Instagram, accent: "group-hover:text-brand-cyan-ink" },
                  { label: "YouTube", href: "https://www.youtube.com/@vdcrafts.officiel-s2o", Icon: Youtube, accent: "group-hover:text-brand-cyan-ink" },
                  { label: "Linktree", href: "https://linktr.ee/VDCrafts", Icon: Link2, accent: "group-hover:text-brand-cyan-ink" },
                ].map(({ label, language, href, Icon, accent }) => (
                  <li key={href} className="shrink-0">
                    <a href={href} target="_blank" rel="noopener noreferrer"
                      aria-label={label + (language ? " — " + language : "")}
                      title={label + (language ? " — " + language : "")}
                      className="group relative flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/50 text-foreground/80 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-cyan/60 hover:bg-brand-cyan/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transform-none">
                      <Icon aria-hidden="true" className={"h-[19px] w-[19px] transition-colors " + accent} strokeWidth={1.8} />
                      {language && <span aria-hidden="true" className="absolute -bottom-1 -right-1 rounded-full border border-border bg-card px-1.5 py-0.5 text-[9px] font-bold leading-none text-brand-cyan-ink">{language}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t("footer.product")}</p>
          <ul className="mt-2.5 space-y-1.5">
            {product.map((item) => (
              <li key={item.label}>
                <Link to={item.to} hash={item.hash} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t("footer.resources")}</p>
          <ul className="mt-2.5 space-y-1.5">
            {resources.map((item) => (
              <li key={item.label}>
                <Link to={item.to} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t("footer.legal")}</p>
          <ul className="mt-2.5 space-y-1.5">
            {legal.map((item) => (
              <li key={item.label}>
                <Link to={item.to} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("footer.data")}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{t("footer.dataText")}</p>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-1 px-4 py-3 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>VDCrafts · {t("home.devise")}</span>
          <span>
            {t("footer.rights")} {t("footer.theme")}
          </span>
        </div>
      </div>
    </footer>
  );
}