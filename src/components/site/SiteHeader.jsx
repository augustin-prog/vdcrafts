import { Link } from "@tanstack/react-router";
import { Compass } from "lucide-react";
import ThemeToggle from "@/components/ui/theme-toggle";
import { useAuth } from "@/lib/AuthContext";

export default function SiteHeader() {
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center gap-6 px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <span className="text-[17px] font-extrabold tracking-tight">
            Edu<span className="text-primary">Croquis</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
          <a href="#fonctionnalites" className="transition-colors hover:text-foreground">
            Fonctionnalités
          </a>
          <a href="#cartes" className="transition-colors hover:text-foreground">
            Fonds de cartes
          </a>
          <a href="#classe" className="transition-colors hover:text-foreground">
            En classe
          </a>
          <a href="#etat" className="transition-colors hover:text-foreground">
            État du projet
          </a>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/demo"
            className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-foreground/80 transition-colors hover:bg-muted hover:text-foreground sm:block"
          >
            Essayer sans compte
          </Link>
          {isLoadingAuth ? (
            <span className="h-9 w-24 animate-pulse rounded-full bg-muted" />
          ) : isAuthenticated ? (
            <Link
              to="/dashboard"
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
            >
              Mon espace
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigateToLogin()}
                className="rounded-full px-3.5 py-2 text-sm font-semibold text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
              >
                Connexion
              </button>
              <Link
                to="/register"
                className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
              >
                Créer un compte
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}