import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MoreHorizontal, Pencil, Copy, Trash2, Share2, ExternalLink, Layers } from "lucide-react";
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

const MENU_WIDTH = 176;
const MENU_HEIGHT = 208;

function ActionsMenu({ project, onRename, onDuplicate, onDelete, onShare }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);

  // Menu positionné en coordonnées écran et borné à la fenêtre : il reste
  // entièrement visible et cliquable même sur la dernière carte, en grille
  // comme en liste (le débordement de la carte ne le coupe plus).
  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const left = Math.min(Math.max(8, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
    const below = rect.bottom + 4;
    const top =
      below + MENU_HEIGHT > window.innerHeight - 8
        ? Math.max(8, rect.top - MENU_HEIGHT - 4)
        : below;
    setPos({ top, left });
    setOpen(true);
  };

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
      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
            className="animate-ui-pop fixed z-50 max-h-[70vh] overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-pop"
          >
            <Link
              to="/editor/$projectId"
              params={{ projectId: project.id }}
              className="flex items-center gap-2 rounded px-2 py-1.5 text-[11.5px] font-medium hover:bg-muted"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Ouvrir
            </Link>
            {[
              { icon: Pencil, label: "Renommer", onClick: () => onRename(project) },
              { icon: Copy, label: "Dupliquer", onClick: () => onDuplicate(project) },
              { icon: Share2, label: "Partager", onClick: () => onShare(project) },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11.5px] font-medium hover:bg-muted"
              >
                <item.icon className="h-3.5 w-3.5" /> {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onDelete(project);
              }}
              className="mt-0.5 flex w-full items-center gap-2 rounded border-t border-border px-2 py-1.5 pt-2 text-left text-[11.5px] font-medium text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Supprimer
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function ProjectCard({ project, layout = "grid", onRename, onDuplicate, onDelete, onShare }) {
  const pages = project.content?.pages?.length || project.page_count || 1;
  const meta = [project.level, project.chapter].filter(Boolean).join(" · ");
  const date = timeAgo(project.updated_date);

  if (layout === "list") {
    return (
      <article className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 transition-colors hover:border-brand-green/40 hover:bg-accent/40">
        <Link to="/editor/$projectId" params={{ projectId: project.id }} className="shrink-0">
          <div className="relative h-11 w-[68px] overflow-hidden rounded border border-border bg-muted/40">
            <ProjectPreview doc={project.content} className="h-full w-full" />
          </div>
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to="/editor/$projectId"
            params={{ projectId: project.id }}
            className="block truncate text-[13px] font-semibold text-foreground hover:text-primary"
          >
            {project.title || "Sans titre"}
          </Link>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {[project.subject || "Support", meta].filter(Boolean).join(" · ")}
          </p>
        </div>
        <span className="hidden shrink-0 items-center gap-1 text-[11px] text-muted-foreground sm:flex">
          <Layers className="h-3 w-3" /> {pages}
        </span>
        <span className="hidden w-24 shrink-0 text-right text-[11px] text-muted-foreground md:block">{date}</span>
        <ActionsMenu project={project} onRename={onRename} onDuplicate={onDuplicate} onDelete={onDelete} onShare={onShare} />
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-green/40 hover:shadow-pop">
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

      <div className="flex items-start gap-1 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <Link
            to="/editor/$projectId"
            params={{ projectId: project.id }}
            className="block truncate text-[13px] font-semibold tracking-tight text-foreground hover:text-primary"
          >
            {project.title || "Sans titre"}
          </Link>
          <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
            {[meta, date].filter(Boolean).join(" · ")}
          </p>
        </div>
        <ActionsMenu project={project} onRename={onRename} onDuplicate={onDuplicate} onDelete={onDelete} onShare={onShare} />
      </div>
    </article>
  );
}