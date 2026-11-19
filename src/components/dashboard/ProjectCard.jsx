import { useState } from "react";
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

export default function ProjectCard({ project, onRename, onDuplicate, onDelete, onShare }) {
  const [menu, setMenu] = useState(false);
  const pages = project.content?.pages?.length || project.page_count || 1;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_18px_40px_-28px_rgba(15,35,70,0.5)]">
      <Link to="/editor/$projectId" params={{ projectId: project.id }} className="block">
        <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-muted/40">
          <ProjectPreview doc={project.content} className="h-full w-full" />
          <span
            className="absolute left-2 top-2 rounded-md px-1.5 py-0.5 text-[9px] font-bold text-white"
            style={{ background: project.cover_color || "#1d4ed8" }}
          >
            {project.subject || "Support"}
          </span>
          <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold text-white">
            <Layers className="h-2.5 w-2.5" /> {pages}
          </span>
          <div className="absolute inset-0 flex items-center justify-center bg-primary/0 opacity-0 transition-all group-hover:bg-primary/5 group-hover:opacity-100">
            <span className="rounded-full bg-primary px-3 py-1.5 text-[10px] font-bold text-primary-foreground shadow">
              Ouvrir le support
            </span>
          </div>
        </div>
      </Link>

      <div className="flex items-start gap-1 p-3">
        <div className="min-w-0 flex-1">
          <Link
            to="/editor/$projectId"
            params={{ projectId: project.id }}
            className="block truncate text-sm font-bold tracking-tight hover:text-primary"
          >
            {project.title || "Sans titre"}
          </Link>
          <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
            {[project.level, project.chapter, timeAgo(project.updated_date)].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Actions du projet"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menu ? (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
              <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border border-border bg-popover p-1 shadow-xl">
                {[
                  { icon: ExternalLink, label: "Ouvrir", to: true },
                  { icon: Pencil, label: "Renommer", onClick: () => onRename(project) },
                  { icon: Copy, label: "Dupliquer", onClick: () => onDuplicate(project) },
                  { icon: Share2, label: "Partager", onClick: () => onShare(project) },
                  { icon: Trash2, label: "Supprimer", onClick: () => onDelete(project), danger: true },
                ].map((item) =>
                  item.to ? (
                    <Link
                      key={item.label}
                      to="/editor/$projectId"
                      params={{ projectId: project.id }}
                      className="flex items-center gap-2 rounded px-2 py-1.5 text-[11px] font-medium hover:bg-muted"
                    >
                      <item.icon className="h-3.5 w-3.5" /> {item.label}
                    </Link>
                  ) : (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setMenu(false);
                        item.onClick();
                      }}
                      className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11px] font-medium hover:bg-muted ${
                        item.danger ? "text-destructive" : ""
                      }`}
                    >
                      <item.icon className="h-3.5 w-3.5" /> {item.label}
                    </button>
                  ),
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}