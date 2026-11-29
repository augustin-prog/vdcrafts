import { Link } from "@tanstack/react-router";
import { ArrowRight, Menu, X } from "lucide-react";
import { useState } from "react";
import ThemeToggle from "@/components/ui/theme-toggle";
import Logo from "@/components/brand/Logo";
import { useAuth } from "@/lib/AuthContext";

const links = [
  { href: "/#creation", label: "Créer" },
  { href: "/#fonctionnalites", label: "Fonctionnalités" },
  { href: "/#cartes", label: "Fonds de cartes" },
  { href: "/#interactions", label: "Interactions" },
  { href: "/#classe", label: "En classe" },
];

const pageLinks = [
  { to: "/guide", label: "Guide" },
  { to: "/a-propos", label: "À propos" },
  { to: "/contact", label: "Contact" },
];

export default function SiteHeader() {
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
      <div aria-hidden="true" className="brand-gradient h-[3px] w-full" />
      <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center gap-6 px-4 sm:px-6">
        <Link to="/" aria-label="VDCraft, accueil">
          <Logo size={28} />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-brand-blue-ink"
            >
              {l.label}
            </a>
          ))}
          <Link
            to="/a-propos"
            className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-brand-blue-ink"
          >
            À propos
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle className="h-8 w-8" />
          {isLoadingAuth ? (
            <span className="h-8 w-24 animate-pulse rounded-md bg-muted" />
          ) : isAuthenticated ? (
            <Link
              to="/dashboard"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              Mon espace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigateToLogin()}
                className="hidden h-8 items-center rounded-md px-3 text-[13px] font-medium text-foreground/75 transition-colors hover:bg-accent hover:text-brand-blue-ink sm:inline-flex"
              >
                Connexion
              </button>
              <Link
                to="/register"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                Créer un compte
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="animate-ui-fade border-t border-border bg-background px-4 py-2 md:hidden">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-md px-2 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-brand-blue-ink"
            >
              {l.label}
            </a>
          ))}
          {pageLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block rounded-md px-2 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-brand-blue-ink"
            >
              {l.label}
            </Link>
          ))}
          <Link to="/demo" className="block rounded-md px-2 py-2 text-sm font-semibold text-primary">
            Essayer sans compte
          </Link>
        </div>
      ) : null}
    </header>
  );
}