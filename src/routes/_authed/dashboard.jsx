import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, Folder, Layers, Clock, Loader2, LayoutGrid, Trash2, Copy, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import ProjectCard from "@/components/dashboard/ProjectCard";
import NewProjectDialog from "@/components/dashboard/NewProjectDialog";
import ThemeToggle from "@/components/ui/theme-toggle";

export const Route = createFileRoute("/_authed/dashboard")({
  head: () => ({ meta: [{ title: "Mes supports — EduCroquis" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState({ type: "all", value: "" });
  const [newOpen, setNewOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const where = {};
      if (query.trim()) where.title = { $regex: query.trim(), $options: "i" };
      if (filter.type === "folder") where.folder = filter.value;
      if (filter.type === "subject") where.subject = filter.value;
      const page = await base44.entities.Project.filter(where, { sort: "-updated_date", limit: 60 });
      setProjects(Array.isArray(page) ? page : page?.items || []);
    } catch {
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [query, filter]);

  useEffect(() => {
    const timer = setTimeout(load, query ? 320 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  const folders = useMemo(
    () => [...new Set(projects.map((p) => p.folder).filter(Boolean))],
    [projects],
  );
  const subjects = useMemo(
    () => [...new Set(projects.map((p) => p.subject).filter(Boolean))],
    [projects],
  );
  const totalPages = useMemo(
    () => projects.reduce((sum, p) => sum + (p.content?.pages?.length || p.page_count || 1), 0),
    [projects],
  );

  const duplicate = async (project) => {
    try {
      const copy = await base44.entities.Project.create({
        title: `${project.title} (copie)`,
        description: project.description,
        subject: project.subject,
        level: project.level,
        chapter: project.chapter,
        folder: project.folder,
        content: JSON.parse(JSON.stringify(project.content || {})),
        page_count: project.content?.pages?.length || project.page_count || 1,
        cover_color: project.cover_color,
        share_mode: "none",
        allow_copy: true,
      });
      toast.success("Support dupliqué");
      navigate({ to: "/editor/$projectId", params: { projectId: copy.id } });
    } catch {
      toast.error("La duplication a échoué");
    }
  };

  const confirmRename = async () => {
    if (!renameTarget) return;
    try {
      await base44.entities.Project.update(renameTarget.id, { title: renameValue.trim() || renameTarget.title });
      setRenameTarget(null);
      load();
    } catch {
      toast.error("Renommage impossible");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await base44.entities.Project.delete(deleteTarget.id);
      toast.success("Support supprimé");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Suppression impossible");
    }
  };

  const openShare = async (project) => {
    try {
      const token = project.share_token || (globalThis.crypto?.randomUUID?.() || `${Date.now()}`).replace(/-/g, "");
      await base44.entities.Project.update(project.id, {
        share_mode: project.share_mode && project.share_mode !== "none" ? project.share_mode : "present",
        share_token: token,
      });
      const link = `${window.location.origin}/p/${token}`;
      navigator.clipboard?.writeText(link);
      toast.success("Lien de présentation copié", { description: link });
      load();
    } catch {
      toast.error("Le partage a échoué");
    }
  };

  const firstName = (user?.full_name || "").split(" ")[0] || "enseignant";

  return (
    <div className="min-h-screen bg-muted/30">
      <DashboardHeader query={query} onQueryChange={setQuery} />

      <div className="mx-auto flex w-full max-w-[1400px] gap-6 px-4 py-6 sm:px-6">
        <aside className="hidden w-52 shrink-0 lg:block">
          <nav className="space-y-0.5">
            <button
              type="button"
              onClick={() => setFilter({ type: "all", value: "" })}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-semibold transition-colors ${
                filter.type === "all" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-card/60"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Tous les supports
              <span className="ml-auto text-[10px] text-muted-foreground">{projects.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter({ type: "recent", value: "" })}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-semibold transition-colors ${
                filter.type === "recent" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-card/60"
              }`}
            >
              <Clock className="h-3.5 w-3.5" /> Modifiés récemment
            </button>
          </nav>

          {folders.length ? (
            <div className="mt-5">
              <p className="px-2 pb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Dossiers</p>
              {folders.map((folder) => (
                <button
                  key={folder}
                  type="button"
                  onClick={() => setFilter({ type: "folder", value: folder })}
                  className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                    filter.type === "folder" && filter.value === folder
                      ? "bg-card font-semibold text-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-card/60"
                  }`}
                >
                  <Folder className="h-3.5 w-3.5" />
                  <span className="truncate">{folder}</span>
                </button>
              ))}
            </div>
          ) : null}

          {subjects.length ? (
            <div className="mt-5">
              <p className="px-2 pb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Matières</p>
              {subjects.map((subject) => (
                <button
                  key={subject}
                  type="button"
                  onClick={() => setFilter({ type: "subject", value: subject })}
                  className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                    filter.type === "subject" && filter.value === subject
                      ? "bg-card font-semibold text-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-card/60"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  <span className="truncate">{subject}</span>
                </button>
              ))}
            </div>
          ) : null}

          <div className="mt-6 rounded-xl border border-border bg-card p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Aide-mémoire</p>
            <ul className="mt-1.5 space-y-1 text-[10px] leading-relaxed text-muted-foreground">
              <li>Ctrl+Z / Ctrl+Y : annuler</li>
              <li>Ctrl+D : dupliquer</li>
              <li>Espace : déplacer la vue</li>
            </ul>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Bonjour {firstName}</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Vos cartes, croquis et schémas interactifs, enregistrés automatiquement.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm hover:opacity-90"
            >
              <Plus className="h-4 w-4" /> Nouveau support
            </button>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { icon: LayoutGrid, label: "Supports", value: projects.length },
              { icon: Layers, label: "Pages créées", value: totalPages },
              {
                icon: Clock,
                label: "Dernière modification",
                value: projects[0]?.updated_date
                  ? new Date(projects[0].updated_date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })
                  : "—",
              },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <stat.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-base font-extrabold leading-none">{stat.value}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>

          {filter.type !== "all" ? (
            <div className="mt-4 flex items-center gap-2">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                Filtre : {filter.value || "modifiés récemment"}
              </span>
              <button type="button" onClick={() => setFilter({ type: "all", value: "" })} className="text-[10px] text-muted-foreground underline">
                Retirer
              </button>
            </div>
          ) : null}

          {loading ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-56 animate-pulse rounded-xl border border-border bg-card" />
              ))}
            </div>
          ) : projects.length ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onRename={(p) => {
                    setRenameTarget(p);
                    setRenameValue(p.title || "");
                  }}
                  onDuplicate={duplicate}
                  onDelete={setDeleteTarget}
                  onShare={openShare}
                />
              ))}
            </div>
          ) : (
            <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                {query ? <Search className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
              </span>
              <h2 className="mt-4 text-base font-bold">
                {query ? "Aucun support ne correspond" : "Votre premier support vous attend"}
              </h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
                {query
                  ? "Essayez un autre mot-clé ou retirez les filtres."
                  : "Commencez par une page blanche ou par une carte du monde vectorielle, puis coloriez, annotez et présentez."}
              </p>
              <button
                type="button"
                onClick={() => setNewOpen(true)}
                className="mt-5 flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground"
              >
                <Plus className="h-4 w-4" /> Créer un support
              </button>
            </div>
          )}
        </main>
      </div>

      <NewProjectDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreated={(project) => navigate({ to: "/editor/$projectId", params: { projectId: project.id } })}
      />

      {renameTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setRenameTarget(null)}>
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-extrabold">Renommer le support</h2>
            <input
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmRename()}
              className="mt-3 w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setRenameTarget(null)} className="rounded-md border border-border px-3 py-1.5 text-[11px] font-semibold">
                Annuler
              </button>
              <button type="button" onClick={confirmRename} className="rounded-md bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground">
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setDeleteTarget(null)}>
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-extrabold">Supprimer « {deleteTarget.title} » ?</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">Cette action est définitive. Le support et toutes ses pages seront supprimés.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="rounded-md border border-border px-3 py-1.5 text-[11px] font-semibold">
                Annuler
              </button>
              <button type="button" onClick={confirmDelete} className="flex items-center gap-1.5 rounded-md bg-destructive px-3 py-1.5 text-[11px] font-bold text-destructive-foreground">
                <Trash2 className="h-3 w-3" /> Supprimer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}