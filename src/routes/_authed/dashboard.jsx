import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Plus,
  Folder,
  Layers,
  Clock,
  LayoutGrid,
  List,
  Trash2,
  Search,
  Sparkles,
  X,
  Command,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { createShareToken } from "@/lib/shareToken";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import ProjectCard from "@/components/dashboard/ProjectCard";
import NewProjectDialog from "@/components/dashboard/NewProjectDialog";

export const Route = createFileRoute("/_authed/dashboard")({
  // ?create=1 ouvre directement la fenêtre de création (bouton « Créer un support »).
  validateSearch: (search) => ({
    create: search.create === "1" || search.create === 1 ? "1" : undefined,
  }),
  head: () => ({ meta: [{ title: "Mes supports — VDCraft" }] }),
  component: Dashboard,
});

const navItem = (active) =>
  `flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] transition-colors ${
    active
      ? "bg-accent font-semibold text-accent-foreground"
      : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
  }`;

function Dashboard() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState({ type: "all", value: "" });
  const [view, setView] = useState("grid");
  const [newOpen, setNewOpen] = useState(search.create === "1");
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

  useEffect(() => {
    if (search.create === "1") setNewOpen(true);
  }, [search.create]);

  const closeNewDialog = () => {
    setNewOpen(false);
    if (search.create === "1") navigate({ to: "/dashboard", search: {}, replace: true });
  };

  const folders = useMemo(() => [...new Set(projects.map((p) => p.folder).filter(Boolean))], [projects]);
  const subjects = useMemo(() => [...new Set(projects.map((p) => p.subject).filter(Boolean))], [projects]);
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
      const token =
        project.share_token || createShareToken();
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
  const createLabel = loading
    ? "Créer un support"
    : projects.length
      ? "Créer un nouveau support"
      : "Créer mon premier support";
  const activeFilterLabel =
    filter.type === "folder" ? filter.value : filter.type === "subject" ? filter.value : "modifiés récemment";

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader query={query} onQueryChange={setQuery} />

      <div className="mx-auto flex w-full max-w-[1440px] gap-6 px-3 py-5 sm:px-5">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="thin-scrollbar sticky top-[4.5rem] max-h-[calc(100vh-6rem)] overflow-y-auto pr-1">
            <nav className="space-y-0.5">
              <button type="button" onClick={() => setFilter({ type: "all", value: "" })} className={navItem(filter.type === "all")}>
                <LayoutGrid className="h-3.5 w-3.5" /> Tous les supports
                <span className="ml-auto rounded bg-card px-1.5 text-[10px] font-semibold text-muted-foreground">
                  {projects.length}
                </span>
              </button>
              <button type="button" onClick={() => setFilter({ type: "recent", value: "" })} className={navItem(filter.type === "recent")}>
                <Clock className="h-3.5 w-3.5" /> Modifiés récemment
              </button>
            </nav>

            {folders.length ? (
              <div className="mt-5">
                <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Dossiers</p>
                <div className="thin-scrollbar max-h-52 space-y-0.5 overflow-y-auto pr-1">
                  {folders.map((folder) => (
                    <button
                      key={folder}
                      type="button"
                      onClick={() => setFilter({ type: "folder", value: folder })}
                      className={navItem(filter.type === "folder" && filter.value === folder)}
                    >
                      <Folder className="h-3.5 w-3.5" />
                      <span className="truncate">{folder}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {subjects.length ? (
              <div className="mt-5">
                <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Matières</p>
                <div className="thin-scrollbar max-h-52 space-y-0.5 overflow-y-auto pr-1">
                  {subjects.map((subject) => (
                    <button
                      key={subject}
                      type="button"
                      onClick={() => setFilter({ type: "subject", value: subject })}
                      className={navItem(filter.type === "subject" && filter.value === subject)}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan" />
                      <span className="truncate">{subject}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-6 rounded-lg border border-border bg-card p-3 shadow-card">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <Command className="h-3 w-3" /> Raccourcis
              </p>
              <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                <li className="flex justify-between"><span>Annuler</span><span className="font-mono text-[10px]">Ctrl Z</span></li>
                <li className="flex justify-between"><span>Dupliquer</span><span className="font-mono text-[10px]">Ctrl D</span></li>
                <li className="flex justify-between"><span>Déplacer la vue</span><span className="font-mono text-[10px]">Espace</span></li>
              </ul>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-[1.35rem] font-extrabold tracking-[-0.025em] text-foreground sm:text-[1.6rem]">
                Bonjour {firstName}
              </h1>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                Vos cartes, croquis et schémas interactifs, enregistrés automatiquement.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" /> {createLabel}
            </button>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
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
              <div key={stat.label} className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2.5 shadow-card">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-accent-foreground">
                  <stat.icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-extrabold leading-none text-foreground">{stat.value}</p>
                  <p className="mt-1 truncate text-[10.5px] text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {filter.type !== "all" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[10.5px] font-semibold text-foreground">
                Filtre : {activeFilterLabel}
                <button type="button" onClick={() => setFilter({ type: "all", value: "" })} aria-label="Retirer le filtre">
                  <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                </button>
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground">
                {loading ? "Chargement…" : `${projects.length} support${projects.length > 1 ? "s" : ""}`}
              </span>
            )}

            <div className="ml-auto flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5">
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="Vue en grille"
                className={`rounded p-1.5 transition-colors ${
                  view === "grid" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-label="Vue en liste"
                className={`rounded p-1.5 transition-colors ${
                  view === "list" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className={view === "grid" ? "mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "mt-4 space-y-2"}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className={`animate-pulse rounded-lg border border-border bg-card ${
                    view === "grid" ? "h-52" : "h-16"
                  }`}
                />
              ))}
            </div>
          ) : projects.length ? (
            <div
              className={
                view === "grid" ? "mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "mt-4 space-y-1.5"
              }
            >
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  layout={view}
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
            <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                {query ? <Search className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
              </span>
              <h2 className="mt-3 text-[14px] font-bold text-foreground">
                {query ? "Aucun support ne correspond" : "Votre premier support vous attend"}
              </h2>
              <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
                {query
                  ? "Essayez un autre mot-clé ou retirez les filtres."
                  : "Commencez par une page blanche ou par une carte du monde vectorielle, puis coloriez, annotez et présentez."}
              </p>
              <button
                type="button"
                onClick={() => setNewOpen(true)}
                className="mt-4 flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground"
              >
                <Plus className="h-4 w-4" /> {createLabel}
              </button>
            </div>
          )}
        </main>
      </div>

      <NewProjectDialog
        open={newOpen}
        onClose={closeNewDialog}
        onCreated={(project) => navigate({ to: "/editor/$projectId", params: { projectId: project.id } })}
      />

      {renameTarget ? (
        <div
          className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm"
          onClick={() => setRenameTarget(null)}
        >
          <div
            className="animate-ui-pop w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-[13px] font-bold text-foreground">Renommer le support</h2>
            <input
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmRename()}
              className="mt-3 h-9 w-full rounded-md border border-border bg-background px-2.5 text-[12px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="h-8 rounded-md border border-border px-3 text-[11.5px] font-semibold transition-colors hover:bg-muted"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmRename}
                className="h-8 rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div
          className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="animate-ui-pop w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-[13px] font-bold text-foreground">Supprimer « {deleteTarget.title} » ?</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
              Cette action est définitive. Le support et toutes ses pages seront supprimés.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-8 rounded-md border border-border px-3 text-[11.5px] font-semibold transition-colors hover:bg-muted"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex h-8 items-center gap-1.5 rounded-md bg-destructive px-3 text-[11.5px] font-semibold text-destructive-foreground"
              >
                <Trash2 className="h-3 w-3" /> Supprimer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}