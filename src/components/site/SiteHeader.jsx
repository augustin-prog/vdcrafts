import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Menu, X } from "lucide-react";
import ThemeToggle from "@/components/ui/theme-toggle";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import TryButton from "./TryButton";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

export default function SiteHeader() {
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);

  const links = [
    { to: "/fonctionnalites", label: t("nav.features") },
    { to: "/outils", label: t("nav.tools") },
    { to: "/modeles", label: t("nav.templates") },
    { to: "/decouvrir", label: t("nav.discover") },
    { to: "/tarifs", label: lang === "en" ? "Pricing" : "Tarifs" },
    { to: "/aide", label: t("nav.help") },
    { to: "/a-propos", label: t("nav.about") },
  ];

  const linkClass =
    "rounded-md px-2 py-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-brand-cyan-ink";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-[1240px] items-center gap-3 px-4 sm:px-6">
        <Link to="/" aria-label="VDCraft" className="shrink-0">
          <Logo size={28} />
        </Link>

        <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label="Navigation principale">
          <Link to="/demo" className={cn(linkClass, "font-semibold text-foreground")}>
            {t("nav.create")}
          </Link>
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={linkClass}
              activeProps={{ className: "bg-accent font-semibold text-brand-cyan-ink" }}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <LanguageSwitcher compact className="hidden sm:inline-flex" />
          <ThemeToggle className="h-8 w-8" />
          {isLoadingAuth ? (
            <span className="h-8 w-24 animate-pulse rounded-md bg-muted" />
          ) : isAuthenticated ? (
            <Link
              to="/dashboard"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              {t("nav.space")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigateToLogin()}
                className="hidden h-8 items-center rounded-md px-2.5 text-[12.5px] font-medium text-foreground/75 transition-colors hover:bg-accent hover:text-brand-cyan-ink sm:inline-flex"
              >
                {t("nav.login")}
              </button>
              <TryButton className="hidden h-8 px-3 text-[12.5px] sm:inline-flex" />
            </>
          )}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={t("nav.menu")}
            aria-expanded={open}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted lg:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="animate-ui-fade max-h-[calc(100vh-3.5rem)] overflow-y-auto border-t border-border bg-background px-4 py-3 lg:hidden">
          <nav className="grid gap-0.5" aria-label="Navigation mobile">
            <Link to="/demo" onClick={() => setOpen(false)} className="rounded-md px-2 py-2 text-sm font-semibold text-foreground hover:bg-accent">
              {t("nav.create")}
            </Link>
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="rounded-md px-2 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-brand-cyan-ink"
              >
                {link.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <Link to="/dashboard" onClick={() => setOpen(false)} className="rounded-md px-2 py-2 text-sm font-semibold text-primary">
                {t("nav.space")}
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigateToLogin();
                  }}
                  className="rounded-md px-2 py-2 text-left text-sm font-medium text-muted-foreground hover:bg-accent"
                >
                  {t("nav.login")}
                </button>
                <Link to="/register" onClick={() => setOpen(false)} className="rounded-md px-2 py-2 text-sm font-semibold text-primary">
                  {t("nav.register")}
                </Link>
              </>
            )}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <LanguageSwitcher />
            <TryButton className="h-8 px-3 text-[12px]" />
          </div>
        </div>
      ) : null}
    </header>
  );
}