import { Clock, Folder, LayoutGrid, Star, Tag, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const itemClass = (active) =>
  cn(
    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] transition-colors",
    active ? "bg-accent font-semibold text-accent-foreground" : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
  );

function Section({ title, children }) {
  return (
    <div className="mt-5">
      <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{title}</p>
      <div className="thin-scrollbar max-h-44 space-y-0.5 overflow-y-auto pr-1">{children}</div>
    </div>
  );
}

export default function DashboardSidebar({
  filter,
  onFilter,
  mode,
  onMode,
  counts,
  folders,
  subjects,
  tags,
}) {
  const isFilter = (type, value = "") => mode === "active" && filter.type === type && filter.value === value;

  return (
    <nav className="space-y-0.5">
      <button type="button" onClick={() => onFilter({ type: "all", value: "" })} className={itemClass(isFilter("all"))}>
        <LayoutGrid className="h-3.5 w-3.5" /> Tous les supports
        <span className="ml-auto rounded bg-card px-1.5 text-[10px] font-semibold text-muted-foreground">{counts.all}</span>
      </button>
      <button type="button" onClick={() => onFilter({ type: "recent", value: "" })} className={itemClass(isFilter("recent"))}>
        <Clock className="h-3.5 w-3.5" /> Modifiés récemment
      </button>
      <button type="button" onClick={() => onFilter({ type: "favorites", value: "" })} className={itemClass(isFilter("favorites"))}>
        <Star className="h-3.5 w-3.5" /> Favoris
        <span className="ml-auto rounded bg-card px-1.5 text-[10px] font-semibold text-muted-foreground">{counts.favorites}</span>
      </button>

      {folders.length ? (
        <Section title="Dossiers">
          {folders.map((folder) => (
            <button key={folder} type="button" onClick={() => onFilter({ type: "folder", value: folder })} className={itemClass(isFilter("folder", folder))}>
              <Folder className="h-3.5 w-3.5" />
              <span className="truncate">{folder}</span>
            </button>
          ))}
        </Section>
      ) : null}

      {subjects.length ? (
        <Section title="Matières">
          {subjects.map((subject) => (
            <button key={subject} type="button" onClick={() => onFilter({ type: "subject", value: subject })} className={itemClass(isFilter("subject", subject))}>
              <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan" />
              <span className="truncate">{subject}</span>
            </button>
          ))}
        </Section>
      ) : null}

      {tags.length ? (
        <Section title="Tags">
          {tags.map((tag) => (
            <button key={tag} type="button" onClick={() => onFilter({ type: "tag", value: tag })} className={itemClass(isFilter("tag", tag))}>
              <Tag className="h-3.5 w-3.5" />
              <span className="truncate">{tag}</span>
            </button>
          ))}
        </Section>
      ) : null}

      <div className="mt-5 border-t border-border pt-2">
        <button type="button" onClick={() => onMode("trash")} className={itemClass(mode === "trash")}>
          <Trash2 className="h-3.5 w-3.5" /> Corbeille
          <span className="ml-auto rounded bg-card px-1.5 text-[10px] font-semibold text-muted-foreground">{counts.trash}</span>
        </button>
      </div>
    </nav>
  );
}