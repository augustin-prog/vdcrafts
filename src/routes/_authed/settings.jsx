import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTheme } from "next-themes";
import { ArrowLeft, Download, Mail, Moon, Monitor, Palette, Save, Sun, Trash2, User as UserIcon, Languages } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/ui/theme-toggle";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import AssistantPreferences from "@/components/assistant/AssistantPreferences";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { DEFAULT_TRASH_DAYS, readTrashDays, writeTrashDays } from "@/lib/trash";
import { MESSAGES_KEY, MEMORY_KEY, PREFS_KEY } from "@/lib/assistant/preferences";

export const Route = createFileRoute("/_authed/settings")({
  head: () => ({ meta: [{ title: "Paramètres — VDCrafts" }] }),
  component: SettingsPage,
});

function Section({ title, text, children }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-card">
      <h2 className="text-[13.5px] font-bold text-foreground">{title}</h2>
      {text ? <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{text}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SettingsPage() {
  const { user, refresh, logout } = useAuth();
  const { lang } = useLang();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState(user?.full_name || "");
  const [savingName, setSavingName] = useState(false);
  const [days, setDays] = useState(DEFAULT_TRASH_DAYS);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const L = (fr, en) => (lang === "en" ? en : fr);

  useEffect(() => setMounted(true), []);
  useEffect(() => setDays(readTrashDays()), []);
  useEffect(() => setName(user?.full_name || ""), [user?.full_name]);

  const saveName = async () => {
    setSavingName(true);
    try {
      await base44.auth.updateMe({ full_name: name });
      await refresh?.();
      toast.success(L("Profil mis à jour", "Profile updated"));
    } catch {
      toast.error(L("Mise à jour impossible", "Update failed"));
    } finally {
      setSavingName(false);
    }
  };

  const saveDays = () => {
    const value = writeTrashDays(days);
    setDays(value);
    toast.success(L(`Conservation fixée à ${value} jours`, `Retention set to ${value} days`));
  };

  const downloadData = async () => {
    try {
      const page = await base44.entities.Project.list({ sort: "-updated_date", limit: 500 });
      const projects = Array.isArray(page) ? page : page?.items || [];
      const payload = {
        exported_at: new Date().toISOString(),
        profile: { full_name: user?.full_name || "", email: user?.email || "", role: user?.role || "" },
        projects: projects.map((project) => ({
          id: project.id,
          title: project.title,
          subject: project.subject,
          folder: project.folder,
          tags: project.tags || [],
          created_date: project.created_date,
          updated_date: project.updated_date,
          content: project.content,
        })),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `vdcraft-donnees-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(L("Vos données ont été téléchargées", "Your data has been downloaded"));
    } catch {
      toast.error(L("Téléchargement impossible", "Download failed"));
    }
  };

  const deleteData = async () => {
    setBusy(true);
    try {
      await base44.entities.Project.deleteMany({ created_by_id: user?.id });
      try {
        window.localStorage.removeItem(PREFS_KEY);
        window.localStorage.removeItem(MESSAGES_KEY);
        window.localStorage.removeItem(MEMORY_KEY);
      } catch {
        /* stockage indisponible */
      }
      setConfirmDelete(false);
      toast.success(L("Supports et préférences supprimés", "Files and preferences deleted"));
      navigate({ to: "/dashboard" });
    } catch {
      toast.error(L("Suppression impossible", "Deletion failed"));
    } finally {
      setBusy(false);
    }
  };

  const themes = [
    { id: "light", icon: Sun, label: L("Clair", "Light") },
    { id: "dark", icon: Moon, label: L("Sombre", "Dark") },
    { id: "system", icon: Monitor, label: L("Système", "System") },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="flex h-14 items-center gap-3 border-b border-border bg-card px-3 sm:px-5">
        <button
          type="button"
          onClick={() => navigate({ to: "/dashboard" })}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {L("Mon espace", "My space")}
        </button>
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <span className="hidden sm:block">
          <Logo size={24} />
        </span>
        <span className="ml-auto" />
        <LanguageSwitcher compact className="hidden sm:inline-flex" />
        <ThemeToggle className="h-8 w-8" />
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <h1 className="text-[1.5rem] font-extrabold tracking-[-0.025em] text-foreground">{L("Paramètres", "Settings")}</h1>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {L("Profil, apparence, assistant, corbeille et données personnelles. Les préférences existantes sont conservées.", "Profile, appearance, assistant, trash and personal data. Existing preferences are preserved.")}
        </p>

        <div className="mt-6 space-y-4">
          <Section title={L("Profil", "Profile")} text={L("Le nom affiché apparaît dans votre espace et vos partages.", "The display name appears in your space and in shares.")}>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-foreground">
                {(user?.full_name || user?.email || "?").slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate text-[12px] font-semibold text-foreground">
                  <Mail className="h-3 w-3" /> {user?.email}
                </p>
                <p className="text-[10.5px] text-muted-foreground">{L("Adresse du compte", "Account address")}</p>
              </div>
            </div>
            <label className="mt-3 block text-[11px] font-medium text-muted-foreground">
              <span className="mb-1 flex items-center gap-1"><UserIcon className="h-3 w-3" /> {L("Nom affiché", "Display name")}</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={L("Prénom Nom", "First Last")}
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-[12px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <button
              type="button"
              onClick={saveName}
              disabled={savingName}
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground disabled:opacity-50"
            >
              <Save className="h-3 w-3" /> {L("Enregistrer", "Save")}
            </button>
          </Section>

          <Section title={L("Apparence et langue", "Appearance and language")} text={L("Le thème de l'interface ne modifie jamais les couleurs de vos créations.", "The interface theme never changes the colours of your files.")}>
            <div className="flex flex-wrap items-center gap-2">
              {themes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id)}
                  aria-pressed={mounted && theme === item.id}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[11.5px] font-semibold transition-colors ${
                    mounted && theme === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-3.5 w-3.5" /> {item.label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <Languages className="h-3.5 w-3.5" /> {L("Langue de l'interface", "Interface language")}
              </span>
              <LanguageSwitcher />
            </div>
            <p className="mt-2 text-[10.5px] text-muted-foreground">
              {L("Vos créations personnelles ne sont jamais traduites automatiquement.", "Your personal files are never translated automatically.")}
            </p>
          </Section>

          <div className="[&>section]:mt-0">
            <AssistantPreferences />
          </div>

          <Section title={L("Corbeille", "Trash")} text={L("Durée avant suppression définitive des supports mis à la corbeille.", "Time before files in the trash are permanently deleted.")}>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min="1"
                max="365"
                value={days}
                onChange={(event) => setDays(event.target.value)}
                className="h-8 w-20 rounded-md border border-border bg-background px-2 text-[12px]"
              />
              <span className="text-[11.5px] text-muted-foreground">{L("jours (1 à 365)", "days (1 to 365)")}</span>
              <button type="button" onClick={saveDays} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted">
                <Save className="h-3 w-3" /> {L("Appliquer", "Apply")}
              </button>
            </div>
          </Section>

          <Section title={L("Données personnelles", "Personal data")} text={L("Téléchargez une copie de vos données, ou supprimez vos supports et préférences. La suppression du compte se demande depuis la page Contact.", "Download a copy of your data, or delete your files and preferences. Account deletion is requested from the Contact page.")}>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={downloadData} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted">
                <Download className="h-3 w-3" /> {L("Télécharger mes données", "Download my data")}
              </button>
              <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-destructive/40 px-3 text-[11.5px] font-semibold text-destructive hover:bg-destructive/10">
                <Trash2 className="h-3 w-3" /> {L("Supprimer mes données", "Delete my data")}
              </button>
              <Link to="/contact" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted">
                <Mail className="h-3 w-3" /> {L("Demander la suppression du compte", "Request account deletion")}
              </Link>
            </div>
            <p className="mt-2 flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <Palette className="h-3 w-3" /> {L("Vos supports restent privés par défaut et vos créations vous appartiennent.", "Your files stay private by default and your creations belong to you.")}
            </p>
          </Section>

          <div className="flex justify-end">
            <button type="button" onClick={() => logout()} className="text-[11.5px] font-semibold text-destructive hover:underline">
              {L("Se déconnecter", "Sign out")}
            </button>
          </div>
        </div>
      </main>

      {confirmDelete ? (
        <div className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm" onClick={() => setConfirmDelete(false)}>
          <div className="animate-ui-pop w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-pop" onClick={(event) => event.stopPropagation()}>
            <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
              <Trash2 className="h-4 w-4 text-destructive" /> {L("Supprimer tous vos supports ?", "Delete all your files?")}
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
              {L("Tous vos supports seront supprimés définitivement, ainsi que les préférences de l'assistant conservées dans ce navigateur. Cette action ne peut pas être annulée.", "All your files will be permanently deleted, along with the assistant preferences stored in this browser. This action cannot be undone.")}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(false)} className="h-8 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted">
                {L("Annuler", "Cancel")}
              </button>
              <button type="button" onClick={deleteData} disabled={busy} className="h-8 rounded-md bg-destructive px-3 text-[11.5px] font-semibold text-destructive-foreground disabled:opacity-50">
                {L("Supprimer", "Delete")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}