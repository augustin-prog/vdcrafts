import { useEffect, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";

function Modal({ children, onClose }) {
  return (
    <div
      className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="animate-ui-pop w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-pop" onClick={(event) => event.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

const field = "h-9 w-full rounded-md border border-border bg-background px-2.5 text-[12px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const primary = "h-8 rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground";
const secondary = "h-8 rounded-md border border-border px-3 text-[11.5px] font-semibold transition-colors hover:bg-muted";

/** Renommer, déplacer, éditer dossier/matière/tags, corbeille et suppression définitive. */
export default function ProjectDialogs({ dialog, folders = [], onClose, onRename, onDetails, onMove, onTrash, onPurge, onEmpty }) {
  const [name, setName] = useState("");
  const [folder, setFolder] = useState("");
  const [subject, setSubject] = useState("");
  const [tags, setTags] = useState("");

  useEffect(() => {
    if (!dialog) return;
    setName(dialog.project?.title || "");
    setFolder(dialog.project?.folder || "");
    setSubject(dialog.project?.subject || "");
    setTags(Array.isArray(dialog.project?.tags) ? dialog.project.tags.join(", ") : "");
  }, [dialog]);

  if (!dialog) return null;
  const { type, project } = dialog;

  if (type === "rename") {
    return (
      <Modal onClose={onClose}>
        <h2 className="text-[13px] font-bold text-foreground">Renommer le support</h2>
        <input
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && onRename(name)}
          className={`mt-3 ${field}`}
        />
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondary}>Annuler</button>
          <button type="button" onClick={() => onRename(name)} className={primary}>Enregistrer</button>
        </div>
      </Modal>
    );
  }

  if (type === "details" || type === "move") {
    const moveOnly = type === "move";
    return (
      <Modal onClose={onClose}>
        <h2 className="text-[13px] font-bold text-foreground">
          {moveOnly ? "Déplacer vers un dossier" : "Dossier, matière et tags"}
        </h2>
        <p className="mt-1 text-[11px] text-muted-foreground">{project?.title}</p>

        <label htmlFor="project-folder" className="mt-3 block text-[11px] font-medium text-muted-foreground">Dossier</label>
        <input id="project-folder" value={folder} onChange={(event) => setFolder(event.target.value)} list="vdcraft-folders" className={`mt-1 ${field}`} placeholder="Ex. Chapitre 3" />
        <datalist id="vdcraft-folders">
          {folders.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>

        {moveOnly ? null : (
          <>
            <label htmlFor="project-subject" className="mt-2.5 block text-[11px] font-medium text-muted-foreground">Matière</label>
            <input id="project-subject" value={subject} onChange={(event) => setSubject(event.target.value)} className={`mt-1 ${field}`} placeholder="Ex. Géographie" />
            <label htmlFor="project-tags" className="mt-2.5 block text-[11px] font-medium text-muted-foreground">Tags (séparés par des virgules)</label>
            <input id="project-tags" value={tags} onChange={(event) => setTags(event.target.value)} className={`mt-1 ${field}`} placeholder="révision, carte, projet" />
          </>
        )}

        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondary}>Annuler</button>
          <button
            type="button"
            onClick={() =>
              moveOnly
                ? onMove(folder)
                : onDetails({ folder: folder.trim(), subject: subject.trim(), tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 8) })
            }
            className={primary}
          >
            Enregistrer
          </button>
        </div>
      </Modal>
    );
  }

  if (type === "delete") {
    return (
      <Modal onClose={onClose}>
        <h2 className="text-[13px] font-bold text-foreground">Mettre « {project?.title} » à la corbeille ?</h2>
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
          Le support pourra être restauré depuis la corbeille. La suppression automatique est temporairement suspendue. Son lien de partage est désactivé.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onClose} className={secondary}>Annuler</button>
          <button type="button" onClick={onTrash} className="flex h-8 items-center gap-1.5 rounded-md bg-destructive px-3 text-[11.5px] font-semibold text-destructive-foreground">
            <Trash2 className="h-3 w-3" /> Mettre à la corbeille
          </button>
        </div>
      </Modal>
    );
  }

  if (type === "empty") {
    return (
      <Modal onClose={onClose}>
        <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
          <AlertTriangle className="h-4 w-4 text-destructive" /> Vider la corbeille ?
        </h2>
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
          Les {dialog.count ?? 0} support(s) de la corbeille et toutes leurs pages seront effacés
          définitivement. Cette action ne peut pas être annulée.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onClose} className={secondary}>Annuler</button>
          <button type="button" onClick={onEmpty} className="flex h-8 items-center gap-1.5 rounded-md bg-destructive px-3 text-[11.5px] font-semibold text-destructive-foreground">
            <Trash2 className="h-3 w-3" /> Vider la corbeille
          </button>
        </div>
      </Modal>
    );
  }

  if (type === "purge") {
    return (
      <Modal onClose={onClose}>
        <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
          <AlertTriangle className="h-4 w-4 text-destructive" /> Supprimer définitivement ?
        </h2>
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
          « {project?.title} » et toutes ses pages seront effacés. Cette action ne peut pas être annulée.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onClose} className={secondary}>Annuler</button>
          <button type="button" onClick={onPurge} className="flex h-8 items-center gap-1.5 rounded-md bg-destructive px-3 text-[11.5px] font-semibold text-destructive-foreground">
            <Trash2 className="h-3 w-3" /> Supprimer définitivement
          </button>
        </div>
      </Modal>
    );
  }

  return null;
}