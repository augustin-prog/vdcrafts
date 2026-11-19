import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Compass, Search, LogOut, User, ChevronDown, Folder } from "lucide-react";
import ThemeToggle from "@/components/ui/theme-toggle";
import { useAuth } from "@/lib/AuthContext";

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
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6">
      <Link to="/dashboard" className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Compass className="h-4 w-4" />
        </span>
        <span className="text-sm font-extrabold tracking-tight">
          Edu<span className="text-primary">Croquis</span>
        </span>
      </Link>

      <nav className="ml-4 hidden items-center gap-1 md:flex">
        <Link to="/dashboard" className="rounded-md bg-muted px-2.5 py-1.5 text-[11px] font-semibold">
          Mes supports
        </Link>
        <Link to="/demo" className="rounded-md px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground">
          Démo
        </Link>
      </nav>

      <div className="relative ml-auto w-full max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Rechercher un support…"
          className="w-full rounded-lg border border-border bg-card py-1.5 pl-8 pr-2.5 text-xs outline-none transition-colors focus:border-primary"
        />
      </div>

      <ThemeToggle />

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenu((v) => !v)}
          className="flex items-center gap-1.5 rounded-full border border-border py-0.5 pl-0.5 pr-2 hover:bg-muted"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
            {initials}
          </span>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </button>
        {menu ? (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
            <div className="absolute right-0 top-full z-20 mt-1 w-56 rounded-lg border border-border bg-popover p-1.5 shadow-xl">
              <div className="border-b border-border px-2 py-1.5">
                <p className="truncate text-[11px] font-bold">{user?.full_name || "Mon compte"}</p>
                <p className="truncate text-[10px] text-muted-foreground">{user?.email}</p>
              </div>
              <Link
                to="/profile"
                onClick={() => setMenu(false)}
                className="mt-1 flex items-center gap-2 rounded px-2 py-1.5 text-[11px] font-medium hover:bg-muted"
              >
                <User className="h-3.5 w-3.5" /> Mon profil
              </Link>
              <Link
                to="/"
                onClick={() => setMenu(false)}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-[11px] font-medium hover:bg-muted"
              >
                <Folder className="h-3.5 w-3.5" /> Page d'accueil
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11px] font-medium text-destructive hover:bg-destructive/10"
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