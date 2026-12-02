import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, LogOut, Mail, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import ThemeToggle from "@/components/ui/theme-toggle";
import Logo from "@/components/brand/Logo";
import AssistantPreferences from "@/components/assistant/AssistantPreferences";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/profile")({
  head: () => ({ meta: [{ title: "Mon profil — VDCrafts" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, logout, refresh } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.full_name || "");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await base44.auth.updateMe({ full_name: name });
      await refresh?.();
      toast.success("Profil mis à jour");
    } catch {
      toast.error("Mise à jour impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="flex h-14 items-center gap-3 border-b border-border bg-card px-3 sm:px-5">
        <button
          type="button"
          onClick={() => navigate({ to: "/dashboard" })}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Mes supports
        </button>
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <span className="hidden sm:block">
          <Logo size={24} />
        </span>
        <span className="ml-auto" />
        <ThemeToggle className="h-8 w-8" />
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        <h1 className="text-[1.5rem] font-extrabold tracking-[-0.025em] text-foreground">Mon profil</h1>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Vos supports sont privés par défaut : seul votre compte peut les ouvrir.
        </p>

        <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-foreground">
              {(user?.full_name || user?.email || "?").slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{user?.full_name || "Sans nom"}</p>
              <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                <Mail className="h-3 w-3" /> {user?.email}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <UserIcon className="h-3 w-3" /> Nom affiché
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Prénom Nom"
                className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground disabled:opacity-60"
            >
              Enregistrer
            </button>
          </div>
        </section>

        <AssistantPreferences />

        <section className="mt-4 flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-card">
          <div>
            <p className="text-xs font-bold">Se déconnecter</p>
            <p className="text-[10px] text-muted-foreground">Vous devrez vous reconnecter pour retrouver vos supports.</p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="flex items-center gap-1.5 rounded-lg border border-destructive/30 px-3 py-1.5 text-[11px] font-bold text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-3.5 w-3.5" /> Déconnexion
          </button>
        </section>
      </main>
    </div>
  );
}