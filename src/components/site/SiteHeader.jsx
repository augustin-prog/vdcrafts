import InstallApp from "@/components/InstallApp";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu, X, Settings, Sparkles } from "lucide-react";
import ThemeToggle from "@/components/ui/theme-toggle";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import CreateTypeDialog from "./CreateTypeDialog";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

const linkClass = "rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground";
const activeClass = { className: "bg-accent text-primary font-semibold", "aria-current": "page" };

function NavGroup({ label, links }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" className={cn(linkClass, "ui-press site-nav-trigger inline-flex items-center gap-1.5")}>
          {label}<ChevronDown className="site-nav-chevron h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="site-nav-menu min-w-[210px] rounded-xl p-1.5">
        {links.map(({ to, label, hash }) => (
          <DropdownMenuItem asChild key={to+(hash||"")}>
            <Link to={to} hash={hash} className="cursor-pointer rounded-lg px-3 py-2.5 text-sm" activeProps={activeClass}>{label}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function SiteHeader() {
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const { t, lang } = useLang();
  const en = lang === "en";
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const menuButton = useRef(null);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = event => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown",closeOnEscape);
    return () => document.removeEventListener("keydown",closeOnEscape);
  },[open]);
  const explore = [
    { to: "/fonctionnalites", label: t("nav.features") },
    { to: "/outils", label: en ? "Creation tools" : "Outils de création" },
    { to: "/decouvrir", label: en ? "Demos and lessons" : "Démonstrations et tutoriels" },
    ...(isAuthenticated ? [{ to: "/visual-harmony", label: en ? "AI presentation design" : "Mise en forme IA" }] : []),
  ];
  const help = [
    { to: "/aide", label: en ? "Help and FAQ" : "Centre d'aide et FAQ" },
    { to: "/a-propos", label: en ? "About VDCrafts" : "À propos de VDCrafts" },
    { to: "/a-propos", hash: "a-venir", label: en ? "Coming soon" : "À venir" },
  ];
  const openCreate = () => { setOpen(false); setCreateOpen(true); };
  const close = () => setOpen(false);
  const mobileLink = "block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-accent";
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Link to="/" aria-label="VDCrafts" className="shrink-0"><Logo size={30} /></Link>
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label={en ? "Main navigation" : "Navigation principale"}>
          <Link to="/" className={linkClass} activeOptions={{ exact: true }} activeProps={activeClass}>{en ? "Home" : "Accueil"}</Link>
          <button type="button" onClick={openCreate} className={cn(linkClass, "font-semibold text-primary")}>{t("nav.create")}</button>
          <Link to="/modeles" className={linkClass} activeProps={activeClass}>{t("nav.templates")}</Link>
          <NavGroup label={en ? "Explore" : "Explorer"} links={explore} />
          <Link to="/tarifs" className={linkClass} activeProps={activeClass}>{en ? "Plans" : "Offres"}</Link>
          <NavGroup label={en ? "Help & info" : "Aide et infos"} links={help} />
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <ThemeToggle className="h-9 w-9" />
          {isLoadingAuth ? (
            <span className="hidden h-8 w-20 animate-pulse rounded-lg bg-muted sm:block" />
          ) : isAuthenticated ? (
            <Link to="/dashboard" className="hidden h-9 items-center rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:inline-flex">{t("nav.space")}</Link>
          ) : (
            <button type="button" onClick={() => navigateToLogin()} className="hidden h-9 items-center rounded-lg px-3 text-sm font-medium hover:bg-accent sm:inline-flex">{t("nav.login")}</button>
          )}
          <button ref={menuButton} type="button" onClick={() => setOpen(v => !v)} aria-label={open ? (en ? "Close menu" : "Fermer le menu") : t("nav.menu")} aria-expanded={open} aria-controls="site-menu" className="ui-press inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-accent active:bg-muted">
            <span className="relative block h-4 w-4" aria-hidden="true"><Menu data-visible={!open} className="site-menu-icon h-4 w-4" /><X data-visible={open} className="site-menu-icon h-4 w-4" /></span>
          </button>
        </div>
      </div>
      <div id="site-menu" className="site-menu-collapse" data-open={open} aria-hidden={!open} inert={!open}>
        <div className="min-h-0 overflow-hidden">
        <div className="site-menu-inner max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-background px-4 py-3">
          <div className="mx-auto max-w-[1240px]">
            <nav className="grid gap-1 lg:hidden" aria-label={en ? "Mobile navigation" : "Navigation mobile"}>
              <Link to="/" onClick={close} className={mobileLink}>{en ? "Home" : "Accueil"}</Link>
              <button type="button" onClick={openCreate} className={cn(mobileLink, "flex items-center gap-2 text-left font-semibold text-primary")}><Sparkles className="h-4 w-4" />{t("nav.create")}</button>
              <Link to="/modeles" onClick={close} className={mobileLink}>{t("nav.templates")}</Link>
              <details className="rounded-lg">
                <summary className="cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-accent">{en ? "Explore" : "Explorer"}</summary>
                <div className="ml-3 border-l border-border pl-2">{explore.map(({to,label}) => <Link key={to} to={to} onClick={close} className={mobileLink}>{label}</Link>)}</div>
              </details>
              <Link to="/tarifs" onClick={close} className={mobileLink}>{en ? "Plans" : "Offres"}</Link>
              <details className="rounded-lg">
                <summary className="cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-accent">{en ? "Help & info" : "Aide et infos"}</summary>
                <div className="ml-3 border-l border-border pl-2">{help.map(({to,label,hash}) => <Link key={to+(hash||"")} to={to} hash={hash} onClick={close} className={mobileLink}>{label}</Link>)}</div>
              </details>
            </nav>
            <div className="grid gap-1 border-t border-border pt-3 lg:ml-auto lg:max-w-xs lg:border-0 lg:pt-0">
              {!isLoadingAuth && (isAuthenticated ? (
                <>
                  <Link to="/dashboard" onClick={close} className={mobileLink}>{t("nav.space")}</Link>
                  <Link to="/settings" onClick={close} className={cn(mobileLink,"flex items-center gap-2")}><Settings className="h-4 w-4" />{en ? "Settings" : "Paramètres"}</Link>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => {close();navigateToLogin();}} className={cn(mobileLink,"text-left")}>{t("nav.login")}</button>
                  <Link to="/register" onClick={close} className={cn(mobileLink,"text-primary")}>{t("nav.register")}</Link>
                </>
              ))}
              <InstallApp lang={lang} />
              <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm"><span>{en ? "Language" : "Langue"}</span><LanguageSwitcher /></div>
            </div>
          </div>
        </div>
        </div>
      </div>
      <CreateTypeDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </header>
  );
}
