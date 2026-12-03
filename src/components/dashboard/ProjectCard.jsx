import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import {
  MoreHorizontal,
  Pencil,
  Copy,
  Trash2,
  Share2,
  ExternalLink,
  Layers,
  Star,
  FolderInput,
  Info,
  RotateCcw,
} from "lucide-react";
import ProjectPreview from "./ProjectPreview";

function timeAgo(date) {
  if (!date) return "";
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `il y a ${days} j`;
  return new Date(date).toLocaleDateString("fr-FR");
}

const MENU_WIDTH = 190;
const MENU_HEIGHT = 320;

function ActionsMenu({ project, trashMode, onRename, onDuplicate, onDelete, onShare, onMove, onDetails, onRestore, onPurge }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);

  // Menu positionné en coordonnées écran et borné à la fenêtre : il reste
  // entièrement visible et cliquable même près des bords, en grille comme en liste.
  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const left = Math.min(Math.max(8, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
    const below = rect.bottom + 4;
    const top = below + MENU_HEIGHT > window.innerHeight - 8 ? Math.max(8, rect.top - MENU_HEIGHT - 4) : below;
    setPos({ top, left });
    setOpen(true);
  };

  const items = trashMode
    ? [
        { icon: RotateCcw, label: "Restaurer", onClick: () => onRestore(project) },
        { icon: Trash2, label: "Supprimer définitivement", onClick: () => onPurge(project), danger: true },
      ]
    : [
        { icon: Pencil, label: "Renommer", onClick: () => onRename(project) },
        { icon: FolderInput, label: "Déplacer vers un dossier", onClick: () => onMove(project) },
        { icon: Info, label: "Dossier, matière et tags", onClick: () => onDetails(project) },
        { icon: Copy, label: "Dupliquer", onClick: () => onDuplicate(project) },
        { icon: Share2, label: "Partager", onClick: () => onShare(project) },
        { icon: Trash2, label: "Mettre à la corbeille", onClick: () => onDelete(project), danger: true },
      ];

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Actions du support"
        aria-expanded={open}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && typeof document !== "undefined"
        ? createPortal(
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
            className="animate-ui-pop fixed z-50 max-h-[70vh] overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-pop"
          >
            {!trashMode ? (
              <Link
                to="/editor/$projectId"
                params={{ projectId: project.id }}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-[11.5px] font-medium hover:bg-muted"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Ouvrir
              </Link>
            ) : null}
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11.5px] font-medium hover:bg-muted ${
                  item.danger ? "text-destructive hover:bg-destructive/10" : ""
                }`}
              >
                <item.icon className="h-3.5 w-3.5" /> {item.label}
              </button>
            ))}
          </div>
        </>,
        document.body,
      )
        : null}
    </div>
  );
}

function Tags({ tags }) {
  if (!Array.isArray(tags) || !tags.length) return null;
  const shown = tags.slice(0, 2);
  return (
    <span className="flex flex-wrap items-center gap-1">
      {shown.map((tag) => (
        <span key={tag} className="rounded bg-muted px-1.5 py-0.5 text-[9.5px] font-semibold text-muted-foreground">
          {tag}
        </span>
      ))}
      {tags.length > shown.length ? (
        <span className="text-[9.5px] text-muted-foreground">+{tags.length - shown.length}</span>
      ) : null}
    </span>
  );
}

export default function ProjectCard({
  project,
  layout = "grid",
  trashMode = false,
  meta,
  onRename,
  onDuplicate,
  onDelete,
  onShare,
  onMove,
  onDetails,
  onFavorite,
  onRestore,
  onPurge,
}) {
  const pages = project.content?.pages?.length || project.page_count || 1;
  const info = [project.level, project.chapter].filter(Boolean).join(" · ");
  const date = timeAgo(project.updated_date);
  const deletedLabel = project.deleted_at
    ? `Supprimé le ${new Date(project.deleted_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}`
    : "";
  const favorite = Boolean(project.favorite);
  const favoriteButton = onFavorite ? (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onFavorite(project);
      }}
      aria-label={favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
      aria-pressed={favorite}
      className={`rounded-md p-1 transition-colors ${
        favorite ? "text-brand-yellow-ink" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Star className={`h-3.5 w-3.5 ${favorite ? "fill-current" : ""}`} />
    </button>
  ) : null;

  if (layout === "list") {
    return (
      <article className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 transition-colors hover:border-brand-green/40 hover:bg-accent/40">
        {trashMode ? (
          <div className="relative h-11 w-[68px] shrink-0 overflow-hidden rounded border border-border bg-muted/40">
            <ProjectPreview doc={project.content} className="h-full w-full" />
          </div>
        ) : (
          <Link to="/editor/$projectId" params={{ projectId: project.id }} className="shrink-0">
            <div className="relative h-11 w-[68px] overflow-hidden rounded border border-border bg-muted/40">
              <ProjectPreview doc={project.content} className="h-full w-full" />
            </div>
          </Link>
        )}
        <div className="min-w-0 flex-1">
          {trashMode ? (
            <p className="truncate text-[13px] font-semibold text-foreground">{project.title || "Sans titre"}</p>
          ) : (
            <Link
              to="/editor/$projectId"
              params={{ projectId: project.id }}
              className="block truncate text-[13px] font-semibold text-foreground hover:text-primary"
            >
              {project.title || "Sans titre"}
            </Link>
          )}
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-muted-foreground">
            {[project.subject || "Support", info].filter(Boolean).join(" · ")}
            <Tags tags={project.tags} />
          </p>
        </div>
        {trashMode ? (
          <div className="hidden shrink-0 text-right sm:block">
            <p className="text-[11px] font-semibold text-warning-foreground dark:text-brand-yellow">{meta}</p>
            {deletedLabel ? <p className="text-[10px] text-muted-foreground">{deletedLabel}</p> : null}
          </div>
        ) : (
          <>
            <span className="hidden shrink-0 items-center gap-1 text-[11px] text-muted-foreground sm:flex">
              <Layers className="h-3 w-3" /> {pages}
            </span>
            <span className="hidden w-24 shrink-0 text-right text-[11px] text-muted-foreground md:block">{date}</span>
            {favoriteButton}
          </>
        )}
        <ActionsMenu
          project={project}
          trashMode={trashMode}
          onRename={onRename}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onShare={onShare}
          onMove={onMove}
          onDetails={onDetails}
          onRestore={onRestore}
          onPurge={onPurge}
        />
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-green/40 hover:shadow-pop">
      {trashMode ? (
        <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-muted/30">
          <ProjectPreview doc={project.content} className="h-full w-full opacity-70" />
          <span className="absolute bottom-2 right-2 rounded bg-warning/90 px-1.5 py-0.5 text-[9px] font-bold text-warning-foreground">
            {meta}
          </span>
        </div>
      ) : (
        <Link to="/editor/$projectId" params={{ projectId: project.id }} className="block">
          <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-muted/30">
            <ProjectPreview doc={project.content} className="h-full w-full" />
            <span className="absolute left-2 top-2 rounded bg-card/95 px-1.5 py-0.5 text-[9px] font-bold text-foreground shadow-sm">
              {project.subject || "Support"}
            </span>
            <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-foreground/70 px-1.5 py-0.5 text-[9px] font-semibold text-background backdrop-blur">
              <Layers className="h-2.5 w-2.5" /> {pages}
            </span>
            <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
              <span className="rounded-md bg-primary px-2.5 py-1.5 text-[10px] font-bold text-primary-foreground shadow-pop">
                Ouvrir le support
              </span>
            </div>
          </div>
        </Link>
      )}

      <div className="flex items-start gap-1 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          {trashMode ? (
            <p className="block truncate text-[13px] font-semibold tracking-tight text-foreground">{project.title || "Sans titre"}</p>
          ) : (
            <Link
              to="/editor/$projectId"
              params={{ projectId: project.id }}
              className="block truncate text-[13px] font-semibold tracking-tight text-foreground hover:text-primary"
            >
              {project.title || "Sans titre"}
            </Link>
          )}
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground">
            {trashMode ? [deletedLabel, meta].filter(Boolean).join(" · ") : [info, date].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-1">
            <Tags tags={project.tags} />
          </div>
        </div>
        {favoriteButton}
        <ActionsMenu
          project={project}
          trashMode={trashMode}
          onRename={onRename}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onShare={onShare}
          onMove={onMove}
          onDetails={onDetails}
          onRestore={onRestore}
          onPurge={onPurge}
        />
      </div>
    </article>
  );
}