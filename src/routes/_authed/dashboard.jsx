import InstallApp from "@/components/InstallApp";
import { useCallback, useEffect, useMemo, useState } from "react";
import AdSlot from "@/components/AdSlot";
import { useLang } from "@/lib/i18n/LanguageContext";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, Clock, LayoutGrid, List, Plus, Search, ShieldCheck, Sparkles, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { checkProjectQuota } from "@/lib/billing-fns";
import { createProject, listMyProjects, updateProjectMetadata, purgeProject } from "@/lib/project-fns";
import { createShareToken } from "@/lib/shareToken";
import { daysLeft, readTrashDays, isTrashed } from "@/lib/trash";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import ProjectCard from "@/components/dashboard/ProjectCard";
import ProjectDialogs from "@/components/dashboard/ProjectDialogs";
import NewProjectDialog from "@/components/dashboard/NewProjectDialog";
import PlanUsageCard from "@/components/dashboard/PlanUsageCard";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authed/dashboard")({
  // ?create=1 ouvre la création ; ?template=... présélectionne un modèle.
  validateSearch: (search) => ({
    create: search.create === "1" || search.create === 1 ? "1" : undefined,
    template: typeof search.template === "string" ? search.template : undefined,
  }),
  head: () => ({ meta: [{ title: "Mon espace — VDCrafts" }] }),
  component: Dashboard,
});

const list = (page) => (Array.isArray(page) ? page : page?.items || []);

function Dashboard() {
  const { user } = Route.useRouteContext();
  const { lang } = useLang();
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [trash, setTrash] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState({ type: "all", value: "" });
  const [sort, setSort] = useState("recent");
  const [view, setView] = useState("grid");
  const [mode, setMode] = useState("active");
  const [dialog, setDialog] = useState(null);
  const [newOpen, setNewOpen] = useState(search.create === "1");
  const [retentionDays, setRetentionDays] = useState(30);
  const [quotaRevision, setQuotaRevision] = useState(0);
  const [quotaNotice, setQuotaNotice] = useState(null);
  const checkQuota = useServerFn(checkProjectQuota);
  const createProjectFn = useServerFn(createProject);
  const listProjectsFn = useServerFn(listMyProjects);
  const updateProjectFn = useServerFn(updateProjectMetadata);
  const purgeProjectFn = useServerFn(purgeProject);
  const updateProject = (id, patch) => updateProjectFn({ data: { id, patch } });

  useEffect(() => setRetentionDays(readTrashDays()), []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // Les champs optionnels peuvent exister avec une valeur vide. On classe
      // les supports d'après leur date réelle et non la présence du champ.
      const all = [];
      const pageSize = 100;
      for (let skip = 0; ; skip += pageSize) {
        const page = list(await listProjectsFn({ data: { limit: pageSize, skip } }));
        if (!page.length) break;
        // Protection contre une pagination non prise en compte par le SDK.
        if (all.some(item => item.id === page[0].id)) throw new Error("Pagination indisponible");
        all.push(...page);
        if (page.length < pageSize) break;
      }
      setProjects(all.filter(project => !isTrashed(project)));
      setTrash(all.filter(isTrashed).sort((a,b) => Date.parse(b.deleted_at) - Date.parse(a.deleted_at)));
      setQuotaRevision(n => n + 1);
    } catch {
      toast.error("Impossible de charger vos supports. Réessayez en actualisant la page.");
    } finally {
      setLoading(false);
    }
  }, [user.id, listProjectsFn]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (search.create === "1") setNewOpen(true);
  }, [search.create]);

  // Purge automatique suspendue par précaution jusqu’à validation de la corbeille.

  const closeNewDialog = () => {
    setNewOpen(false);
    if (search.create === "1" || search.template) navigate({ to: "/dashboard", search: {}, replace: true });
  };

  const folders = useMemo(() => [...new Set(projects.map((p) => p.folder).filter(Boolean))].sort(), [projects]);
  const subjects = useMemo(() => [...new Set(projects.map((p) => p.subject).filter(Boolean))].sort(), [projects]);
  const tags = useMemo(() => [...new Set(projects.flatMap((p) => (Array.isArray(p.tags) ? p.tags : [])))].sort(), [projects]);
  const totalPages = useMemo(
    () => projects.reduce((sum, project) => sum + (project.content?.pages?.length || project.page_count || 1), 0),
    [projects],
  );

  const visible = useMemo(() => {
    let result = projects;
    if (query.trim()) result = result.filter(project => String(project.title || "").toLowerCase().includes(query.trim().toLowerCase()));
    if (filter.type === "favorites") result = result.filter((project) => project.favorite);
    if (filter.type === "folder") result = result.filter((project) => project.folder === filter.value);
    if (filter.type === "subject") result = result.filter((project) => project.subject === filter.value);
    if (filter.type === "tag") result = result.filter((project) => Array.isArray(project.tags) && project.tags.includes(filter.value));
    const sorted = [...result];
    if (sort === "name") sorted.sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "fr"));
    else if (sort === "type") sorted.sort((a, b) => String(a.subject || "").localeCompare(String(b.subject || ""), "fr"));
    else sorted.sort((a, b) => new Date(b.updated_date || 0) - new Date(a.updated_date || 0));
    return sorted;
  }, [projects, filter, sort, query]);

  const visibleTrash = useMemo(
    () => (query.trim() ? trash.filter((project) => String(project.title || "").toLowerCase().includes(query.trim().toLowerCase())) : trash),
    [trash, query],
  );

  const recent = useMemo(
    () => [...projects].sort((a, b) => new Date(b.updated_date || 0) - new Date(a.updated_date || 0)).slice(0, 4),
    [projects],
  );

  const showQuotaNotice = (quota) => {
    setQuotaNotice(quota);
    setQuotaRevision(n => n + 1);
  };

  const openNewProject = async () => {
    try {
      const quota = await checkQuota();
      if (quota?.allowed === false) { showQuotaNotice(quota); return; }
      if (quota?.allowed !== true) throw new Error("Quota indisponible");
      setNewOpen(true);
    } catch {
      toast.error("Impossible de vérifier le quota. Réessayez.");
    }
  };

  const duplicate = async (project) => {
    try {
      const quota = await checkQuota();
      if (quota?.allowed === false) { showQuotaNotice(quota); return; }
      if (quota?.allowed !== true) throw new Error("Impossible de vérifier le quota. Réessayez.");
      const copy = await createProjectFn({
        data: {
          title: `${project.title} (copie)`,
          description: project.description,
          subject: project.subject,
          level: project.level,
          chapter: project.chapter,
          folder: project.folder,
          tags: project.tags || [],
          content: JSON.parse(JSON.stringify(project.content || {})),
          page_count: project.content?.pages?.length || project.page_count || 1,
          cover_color: project.cover_color,
          allow_copy: true,
        },
      });
      toast.success("Support dupliqué");
      navigate({ to: "/editor/$projectId", params: { projectId: copy.id } });
    } catch (err) {
      toast.error(err?.message || "La duplication a échoué");
    }
  };

  const toggleFavorite = async (project) => {
    const next = !project.favorite;
    setProjects((prev) => prev.map((item) => (item.id === project.id ? { ...item, favorite: next } : item)));
    try {
      await updateProject(project.id, { favorite: next });
    } catch {
      setProjects((prev) => prev.map((item) => (item.id === project.id ? { ...item, favorite: !next } : item)));
      toast.error("Le favori n'a pas pu être enregistré");
    }
  };

  const confirmRename = async (title) => {
    const project = dialog?.project;
    if (!project) return;
    try {
      await updateProject(project.id, { title: title.trim() || project.title });
      setDialog(null);
      load();
    } catch {
      toast.error("Renommage impossible");
    }
  };

  const confirmDetails = async (data) => {
    const project = dialog?.project;
    if (!project) return;
    try {
      await updateProject(project.id, data);
      setDialog(null);
      load();
    } catch {
      toast.error("Enregistrement impossible");
    }
  };

  const confirmMove = async (folder) => {
    const project = dialog?.project;
    if (!project) return;
    try {
      await updateProject(project.id, { folder: folder.trim() });
      setDialog(null);
      toast.success(folder.trim() ? `Déplacé vers « ${folder.trim()} »` : "Dossier retiré");
      load();
    } catch {
      toast.error("Déplacement impossible");
    }
  };

  const moveToTrash = async () => {
    const project = dialog?.project;
    if (!project) return;
    try {
      await updateProject(project.id, {
        deleted_at: new Date().toISOString(),
        share_mode: "none",
      });
      setDialog(null);
      toast.success("Support déplacé dans la corbeille");
      load();
    } catch {
      toast.error("Suppression impossible");
    }
  };

  const restore = async (project) => {
    try {
      await updateProject(project.id, { deleted_at: "" });
      toast.success("Support restauré");
      load();
    } catch {
      toast.error("Restauration impossible");
    }
  };

  const purge = async () => {
    const project = dialog?.project;
    if (!project) return;
    try {
      await purgeProjectFn({ data: { id: project.id } });
      setDialog(null);
      toast.success("Support supprimé définitivement");
      load();
    } catch {
      toast.error("Suppression impossible");
    }
  };

  const emptyTrash = async () => {
    try {
      await Promise.all(trash.map(async project => {
        await purgeProjectFn({ data: { id: project.id } });
      }));
      setDialog(null);
      toast.success("Corbeille vidée");
      load();
    } catch {
      toast.error("Suppression impossible");
    }
  };

  // Partage en lecture seule : jeton révocable, copié dans le presse-papiers.
  const share = async (project) => {
    try {
      const token = project.share_token || createShareToken();
      await updateProject(project.id, { share_mode: "view", share_token: token });
      const link = `${window.location.origin}/p/${token}`;
      navigator.clipboard?.writeText(link);
      toast.success("Lien de lecture seule copié", { description: link });
      load();
    } catch {
      toast.error("Le partage a échoué");
    }
  };

  const firstName = (user?.full_name || "").split(" ")[0] || "vous";
  const createLabel = loading
    ? "Créer un support"
    : projects.length
      ? "Créer un nouveau support"
      : "Créer mon premier support";
  const activeFilterLabel =
    filter.type === "favorites" ? "Favoris" : filter.type === "folder" ? filter.value : filter.type === "subject" ? filter.value : filter.type === "tag" ? filter.value : filter.type === "recent" ? "modifiés récemment" : "";

  const filterOptions = [
    { value: "all:", label: "Tous les supports" },
    { value: "recent:", label: "Modifiés récemment" },
    { value: "favorites:", label: "Favoris" },
    ...folders.map((folder) => ({ value: `folder:${folder}`, label: `Dossier · ${folder}` })),
    ...subjects.map((subject) => ({ value: `subject:${subject}`, label: `Matière · ${subject}` })),
    ...tags.map((tag) => ({ value: `tag:${tag}`, label: `Tag · ${tag}` })),
  ];

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader query={query} onQueryChange={setQuery} />

      <div className="mx-auto flex w-full max-w-[1440px] gap-6 px-3 py-5 sm:px-5">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="thin-scrollbar sticky top-[4.5rem] max-h-[calc(100vh-6rem)] overflow-y-auto pr-1">
            <DashboardSidebar
              filter={filter}
              onFilter={(next) => {
                setMode("active");
                setFilter(next);
              }}
              mode={mode}
              onMode={setMode}
              counts={{ all: projects.length, favorites: projects.filter((p) => p.favorite).length, trash: trash.length }}
              folders={folders}
              subjects={subjects}
              tags={tags}
            />
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <InstallApp lang={lang} variant="promo" />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-[1.35rem] font-extrabold tracking-[-0.025em] text-foreground sm:text-[1.6rem]">
                {mode === "trash" ? "Corbeille" : `Bonjour ${firstName}`}
              </h1>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {mode === "trash"
                  ? `${trash.length} support(s) dans la corbeille · suppression automatique temporairement suspendue.`
                  : "Vos supports, enregistrés automatiquement et privés par défaut."}
              </p>
            </div>
            {mode === "trash" ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDialog({ type: "empty", count: trash.length })}
                  disabled={!trash.length}
                  className="flex h-9 items-center gap-1.5 rounded-md border border-destructive/40 px-3 text-[12.5px] font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:pointer-events-none disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" /> Vider la corbeille
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("active");
                    setFilter({ type: "all", value: "" });
                  }}
                  className="flex h-9 items-center gap-1.5 rounded-md border border-border px-3.5 text-[12.5px] font-semibold hover:bg-accent"
                >
                  <LayoutGrid className="h-4 w-4" /> Revenir aux supports
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode("trash");
                    setFilter({ type: "all", value: "" });
                  }}
                  aria-label={`Ouvrir la corbeille (${trash.length} support(s))`}
                  title="Corbeille"
                  className="flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Corbeille</span>
                  <span
                    className={`rounded-full px-1.5 text-[10px] font-bold ${
                      trash.length ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {trash.length}
                  </span>
                </button>
                <Link
                  to="/visual-harmony"
                  className="flex h-9 items-center gap-1.5 rounded-md border border-primary/25 bg-primary/5 px-3 text-[12.5px] font-semibold text-primary transition-colors hover:bg-primary/10"
                >
                  <Sparkles className="h-4 w-4" /> Visual Harmony
                </Link>
                {user?.role === "admin" ? (
                  <Link
                    to="/admin"
                    className="flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-accent"
                  >
                    <ShieldCheck className="h-4 w-4" /> Administration
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={openNewProject}
                  className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4" /> {createLabel}
                </button>
              </div>
            )}
          </div>

          {mode === "active" ? <PlanUsageCard key={user.id} revision={quotaRevision} /> : null}

          {mode === "active" ? (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {[
                { icon: LayoutGrid, label: "Supports", value: projects.length },
                { icon: Star, label: "Favoris", value: projects.filter((p) => p.favorite).length },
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
          ) : null}

          {mode === "active" && filter.type === "all" && !query ? <div className="mt-5 xl:flex xl:items-start xl:gap-4"><div className="min-w-0 flex-1">
          {recent.length ? (
            <section>
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Projets récents</h2>
                <span className="text-[10.5px] text-muted-foreground">{totalPages} pages au total</span>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {recent.map((project) => (
                  <ProjectCard
                    key={`recent-${project.id}`}
                    project={project}
                    layout="list"
                    onFavorite={toggleFavorite}
                    onRename={(p) => setDialog({ type: "rename", project: p })}
                    onDuplicate={duplicate}
                    onDelete={(p) => setDialog({ type: "delete", project: p })}
                    onShare={share}
                    onMove={(p) => setDialog({ type: "move", project: p })}
                    onDetails={(p) => setDialog({ type: "details", project: p })}
                  />
                ))}
              </div>
            </section>
          ) : null}

          </div>{!newOpen && <AdSlot placement="dashboard" lang={lang} />}</div> : null}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {mode === "active" ? (
              <label className="lg:hidden">
                <span className="sr-only">Filtrer les supports</span>
                <select
                  value={`${filter.type}:${filter.value}`}
                  onChange={(event) => {
                    const [type, ...rest] = event.target.value.split(":");
                    setFilter({ type, value: rest.join(":") });
                  }}
                  className="h-8 rounded-md border border-border bg-card px-2 text-[11.5px] font-medium"
                >
                  {filterOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {mode === "active" && filter.type !== "all" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[10.5px] font-semibold text-foreground">
                Filtre : {activeFilterLabel}
                <button type="button" onClick={() => setFilter({ type: "all", value: "" })} aria-label="Retirer le filtre">
                  <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                </button>
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground">
                {loading ? "Chargement…" : `${mode === "trash" ? visibleTrash.length : visible.length} support(s)`}
              </span>
            )}

            <div className="ml-auto flex items-center gap-1.5">
              <label>
                <span className="sr-only">Trier</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="h-8 rounded-md border border-border bg-card px-2 text-[11.5px] font-medium"
                >
                  <option value="recent">Trier : date</option>
                  <option value="name">Trier : nom</option>
                  <option value="type">Trier : matière</option>
                </select>
              </label>
              <div className="flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5">
                <button
                  type="button"
                  onClick={() => setView("grid")}
                  aria-label="Vue en grille"
                  className={`rounded p-1.5 transition-colors ${view === "grid" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setView("list")}
                  aria-label="Vue en liste"
                  className={`rounded p-1.5 transition-colors ${view === "list" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className={view === "grid" ? "mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "mt-4 space-y-2"}>
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div key={index} className={`animate-pulse rounded-lg border border-border bg-card ${view === "grid" ? "h-52" : "h-16"}`} />
              ))}
            </div>
          ) : mode === "trash" ? (
            visibleTrash.length ? (
              <div className={view === "grid" ? "mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "mt-4 space-y-1.5"}>
                {visibleTrash.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    layout={view}
                    trashMode
                    meta={`${daysLeft(project.deleted_at, retentionDays)} j avant le délai prévu · purge suspendue`}
                    onRestore={restore}
                    onPurge={(p) => setDialog({ type: "purge", project: p })}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Trash2 className="h-5 w-5" />
                </span>
                <h2 className="mt-3 text-[14px] font-bold text-foreground">La corbeille est vide</h2>
                <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
                  Les supports que vous mettez volontairement à la corbeille apparaissent ici et peuvent être restaurés.
                </p>
              </div>
            )
          ) : visible.length ? (
            <div className={view === "grid" ? "mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "mt-4 space-y-1.5"}>
              {visible.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  layout={view}
                  onFavorite={toggleFavorite}
                  onRename={(p) => setDialog({ type: "rename", project: p })}
                  onDuplicate={duplicate}
                  onDelete={(p) => setDialog({ type: "delete", project: p })}
                  onShare={share}
                  onMove={(p) => setDialog({ type: "move", project: p })}
                  onDetails={(p) => setDialog({ type: "details", project: p })}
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
                  : "Commencez par une page blanche ou par une carte vectorielle, puis composez, annotez et présentez."}
              </p>
              <button
                type="button"
                onClick={openNewProject}
                className="mt-4 flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground"
              >
                <Plus className="h-4 w-4" /> {createLabel}
              </button>
            </div>
          )}
        </main>
      </div>

      <NewProjectDialog
        projects={projects}
        folders={folders}
        open={newOpen}
        initialTemplate={search.template}
        onClose={closeNewDialog}
        onQuotaReached={() => setQuotaRevision(n => n + 1)}
        onCreated={(project) => navigate({ to: "/editor/$projectId", params: { projectId: project.id } })}
      />

      <Dialog open={quotaNotice !== null} onOpenChange={open => { if (!open) setQuotaNotice(null); }}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-xl">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 shrink-0 text-destructive" />
            <DialogTitle>Limite de supports atteinte</DialogTitle>
          </div>
          <DialogDescription className="text-sm leading-relaxed">
            {quotaNotice ? `Vous utilisez ${quotaNotice.used} / ${quotaNotice.limit} supports en ligne.` : ""}
            {" "}Placez un support dans la corbeille pour libérer une place, ou consultez les offres. Vos supports existants restent accessibles, modifiables et exportables.
          </DialogDescription>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => { setQuotaNotice(null); setMode("active"); setFilter({type:"all",value:""}); }} className="rounded-md border border-border px-3 py-2 text-sm font-semibold">Gérer mes supports</button>
            <Link to="/tarifs" onClick={() => setQuotaNotice(null)} className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Voir les offres</Link>
          </div>
        </DialogContent>
      </Dialog>

      <ProjectDialogs
        dialog={dialog}
        folders={folders}
        onClose={() => setDialog(null)}
        onRename={confirmRename}
        onDetails={confirmDetails}
        onMove={confirmMove}
        onTrash={moveToTrash}
        onPurge={purge}
        onEmpty={emptyTrash}
      />
    </div>
  );
}