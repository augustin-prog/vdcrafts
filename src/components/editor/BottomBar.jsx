import { useState } from "react";
import { Plus, Copy, Trash2, BookmarkPlus, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { Segmented, SmallButton } from "./controls";
import AnimationsPanel from "./AnimationsPanel";
import ProjectPreview from "@/components/dashboard/ProjectPreview";
import { PAGE_TRANSITIONS } from "@/lib/editor/constants";
import { cn } from "@/lib/utils";

export default function BottomBar({ editor, onPreview, height = 186, onClose }) {
  const [tab, setTab] = useState("pages");
  const [open, setOpen] = useState(true);
  const { doc, page, pageIndex, setPageIndex, addPage, duplicatePage, deletePage, renamePage, movePage, updatePageSettings, captureStep, applyStep, deleteStep, stepIndex } = editor;

  if (!open) {
    return (
      <div className="flex h-8 items-center justify-between border-t border-border bg-card px-3">
        <span className="text-[10px] text-muted-foreground">
          {page.name} · {doc.pages.length} page(s) · {(page.steps || []).length} étape(s)
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1 text-[10px] font-semibold text-primary hover:underline"
        >
          <ChevronUp className="h-3 w-3" /> Ouvrir le panneau
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col border-t border-border bg-card" style={{ height }}>
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border px-2">
        <Segmented
          className="min-w-0 flex-1 sm:w-[300px] sm:flex-none"
          value={tab}
          onChange={setTab}
          options={[
            { value: "pages", label: `Pages (${doc.pages.length})` },
            { value: "steps", label: `Étapes (${(page.steps || []).length})` },
            { value: "animations", label: "Animations" },
          ]}
        />
        <span className="hidden truncate text-[10px] text-muted-foreground lg:block">
          {tab === "pages"
            ? "Chaque page est un support indépendant."
            : tab === "steps"
              ? "Une étape mémorise l'état de la page."
              : "Sélectionnez un élément pour animer son apparition."}
        </span>
        <button
          type="button"
          onClick={() => (onClose ? onClose() : setOpen(false))}
          title="Réduire le panneau des pages et animations"
          className="ml-auto flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ChevronDown className="h-3 w-3" /> <span className="hidden sm:inline">Réduire</span>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === "pages" ? (
          <div className="flex h-full min-h-0">
            <div className="thin-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-2 py-2">
              {doc.pages.map((p, i) => (
                <div
                  key={p.id}
                  className={cn(
                    "group relative flex h-full w-[168px] shrink-0 flex-col overflow-hidden rounded-lg border bg-background transition-colors",
                    i === pageIndex ? "border-primary ring-1 ring-primary/25" : "border-border hover:border-primary/35",
                  )}
                >
                  <button type="button" onClick={() => setPageIndex(i)} className="flex-1 p-1.5 text-left">
                    <div className="relative flex h-[88px] items-center justify-center overflow-hidden rounded border border-border bg-white">
                      <ProjectPreview doc={{ pages: [p], settings: doc.settings }} className="h-full w-full" />
                      {p.notes ? (
                        <span className="absolute bottom-0.5 left-0.5 rounded bg-foreground/70 px-1 text-[7.5px] font-bold uppercase text-background">
                          notes
                        </span>
                      ) : null}
                    </div>
                  </button>
                  <div className="flex items-center gap-0.5 border-t border-border px-1 py-0.5">
                    <span className="ml-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded bg-muted text-[8px] font-bold text-muted-foreground">
                      {i + 1}
                    </span>
                    <input
                      value={p.name}
                      onChange={(e) => renamePage(i, e.target.value)}
                      aria-label={`Nom de la diapositive ${i + 1}`}
                      className="min-w-0 flex-1 bg-transparent px-1 text-[10px] font-semibold text-foreground outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => movePage(i, "prev")}
                      disabled={i === 0}
                      title="Déplacer avant"
                      className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-25"
                    >
                      <ChevronLeft className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePage(i, "next")}
                      disabled={i === doc.pages.length - 1}
                      title="Déplacer après"
                      className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-25"
                    >
                      <ChevronRight className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicatePage(i)}
                      title="Dupliquer la diapositive"
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Copy className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePage(i)}
                      title="Supprimer la diapositive"
                      disabled={doc.pages.length <= 1}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addPage}
                className="flex h-full w-[116px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-[10px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary"
              >
                <Plus className="h-4 w-4" />
                Nouvelle diapositive
              </button>
            </div>

            <div className="hidden w-[212px] shrink-0 space-y-1.5 border-l border-border px-2 py-2 sm:block">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Diapositive {pageIndex + 1}
              </p>
              <textarea
                value={page.notes || ""}
                onChange={(e) => updatePageSettings(pageIndex, { notes: e.target.value })}
                rows={2}
                placeholder="Notes du présentateur"
                aria-label="Notes du présentateur"
                className="w-full resize-none rounded border border-border bg-background px-1.5 py-1 text-[10px] leading-snug outline-none focus:border-primary"
              />
              <div className="flex items-center gap-1">
                <span className="w-[54px] shrink-0 text-[9.5px] font-semibold text-muted-foreground">Transition</span>
                <select
                  value={page.transition || "none"}
                  onChange={(e) => updatePageSettings(pageIndex, { transition: e.target.value })}
                  aria-label="Transition de la diapositive"
                  className="h-6 min-w-0 flex-1 rounded border border-border bg-background px-1 text-[10px] outline-none focus:border-primary"
                >
                  {PAGE_TRANSITIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-[54px] shrink-0 text-[9.5px] font-semibold text-muted-foreground">Auto (s)</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={page.advance ?? 0}
                  onChange={(e) => updatePageSettings(pageIndex, { advance: Math.max(0, Number(e.target.value) || 0) })}
                  aria-label="Défilement automatique en secondes"
                  className="h-6 w-14 rounded border border-border bg-background px-1 text-[10px] outline-none focus:border-primary"
                />
                <span className="text-[9px] text-muted-foreground">0 = manuel</span>
              </div>
            </div>
          </div>
        ) : null}

        {tab === "steps" ? (
          <div className="thin-scrollbar flex h-full flex-col gap-2 overflow-y-auto p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <SmallButton icon={BookmarkPlus} variant="primary" onClick={() => captureStep()}>
                Capturer l'état actuel
              </SmallButton>
              <SmallButton
                variant="outline"
                onClick={() => {
                  if ((page.steps || []).length) applyStep(0);
                }}
              >
                Revenir à l'étape 1
              </SmallButton>
              <span className="text-[10px] text-muted-foreground">
                Une étape mémorise la visibilité, la position, la couleur, la taille et les textes de chaque élément.
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(page.steps || []).map((step, i) => (
                <div
                  key={step.id}
                  className={cn(
                    "flex items-center gap-1 rounded-md border px-2 py-1",
                    stepIndex === i ? "border-primary bg-accent" : "border-border bg-background",
                  )}
                >
                  <button type="button" onClick={() => applyStep(i)} className="flex items-center gap-1.5 text-[10.5px] font-semibold">
                    <span
                      className={cn(
                        "flex h-4 w-4 items-center justify-center rounded text-[8.5px]",
                        stepIndex === i ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {i + 1}
                    </span>
                    {step.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteStep(i)}
                    className="rounded p-0.5 text-muted-foreground transition-colors hover:text-destructive"
                    title="Supprimer l'étape"
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                </div>
              ))}
              {!(page.steps || []).length ? (
                <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <Layers className="h-3 w-3" />
                  Aucune étape : masquez des éléments puis cliquez sur « Capturer l'état actuel ».
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {tab === "animations" ? <AnimationsPanel editor={editor} onPreview={onPreview} /> : null}
      </div>
    </div>
  );
}