import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search, LogOut, User, ChevronDown, Home, LayoutGrid, Settings, Plus, Tag, Sparkles } from "lucide-react";
import ThemeToggle from "@/components/ui/theme-toggle";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import { useAuth } from "@/lib/AuthContext";

const navClass =
  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";
const navActive = "bg-muted font-semibold text-foreground";

export default function DashboardHeader({ query, onQueryChange }) {
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);
  const initials = (user?.full_name || user?.email || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-xl sm:gap-3 sm:px-5">
      <Link to="/dashboard" aria-label="Mes supports" className="shrink-0">
        <Logo size={26} />
      </Link>

      <nav className="ml-1 hidden items-center gap-0.5 md:flex" aria-label="Navigation principale">
        <Link to="/" className={navClass}>
          <Home className="h-3.5 w-3.5" /> Accueil
        </Link>
        <Link to="/dashboard" className={navClass} activeProps={{ className: navActive }}>
          <LayoutGrid className="h-3.5 w-3.5" /> Mon espace
        </Link>
        <Link to="/visual-harmony" className={navClass} activeProps={{ className: navActive }}>
          <Sparkles className="h-3.5 w-3.5" /> Mise en forme IA
        </Link>
        <Link to="/dashboard" search={{ create: "1" }} className={navClass}>
          <Plus className="h-3.5 w-3.5" /> Créer
        </Link>
        <Link to="/tarifs" className={navClass} activeProps={{ className: navActive }}>
          <Tag className="h-3.5 w-3.5" /> Offres
        </Link>
      </nav>

      <div className="relative ml-auto w-full max-w-[240px]">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Rechercher un support…"
          aria-label="Rechercher un support"
          className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-8 text-[12px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-card px-1 text-[9px] font-semibold text-muted-foreground sm:block">
          /
        </kbd>
      </div>

      <LanguageSwitcher compact className="hidden sm:inline-flex" />
      <ThemeToggle className="h-8 w-8" />

      <Link
        to="/settings"
        aria-label="Paramètres"
        title="Paramètres"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border text-foreground/75 transition-colors hover:bg-muted hover:text-foreground"
      >
        <Settings className="h-4 w-4" />
      </Link>

      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setMenu((v) => !v)}
          aria-label="Mon compte"
          className="flex items-center gap-1.5 rounded-md border border-transparent py-0.5 pl-0.5 pr-1.5 transition-colors hover:border-border hover:bg-muted"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-brand-foreground">
            {initials}
          </span>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </button>
        {menu ? (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
            <div className="animate-ui-pop absolute right-0 top-full z-20 mt-1.5 w-56 rounded-lg border border-border bg-popover p-1 shadow-pop">
              <div className="border-b border-border px-2 py-1.5">
                <p className="truncate text-[11.5px] font-bold">{user?.full_name || "Mon compte"}</p>
                <p className="truncate text-[10px] text-muted-foreground">{user?.email}</p>
              </div>
              <Link
                to="/profile"
                onClick={() => setMenu(false)}
                className="mt-1 flex items-center gap-2 rounded px-2 py-1.5 text-[11.5px] font-medium hover:bg-muted"
              >
                <User className="h-3.5 w-3.5" /> Mon profil
              </Link>
              <Link
                to="/settings"
                onClick={() => setMenu(false)}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-[11.5px] font-medium hover:bg-muted"
              >
                <Settings className="h-3.5 w-3.5" /> Paramètres
              </Link>
              <Link
                to="/"
                onClick={() => setMenu(false)}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-[11.5px] font-medium hover:bg-muted"
              >
                <Home className="h-3.5 w-3.5" /> Accueil
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="mt-1 flex w-full items-center gap-2 rounded border-t border-border px-2 py-1.5 pt-2 text-left text-[11.5px] font-medium text-destructive hover:bg-destructive/10"
              >
                <LogOut className="h-3.5 w-3.5" /> Se déconnecter
              </button>
            </div>
          </>
        ) : null}
      </div>
    </header>
  );
}