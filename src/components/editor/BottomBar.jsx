import { useState } from "react";
import { Plus, Copy, Trash2, Play, BookmarkPlus, ChevronDown, ChevronUp } from "lucide-react";
import { Segmented, SmallButton, PanelSection } from "./controls";
import AnimationsPanel from "./AnimationsPanel";
import { cn } from "@/lib/utils";

export default function BottomBar({ editor, onPreview }) {
  const [tab, setTab] = useState("pages");
  const [open, setOpen] = useState(true);
  const { doc, page, pageIndex, setPageIndex, addPage, duplicatePage, deletePage, renamePage, captureStep, applyStep, deleteStep, stepIndex } = editor;

  if (!open) {
    return (
      <div className="flex h-8 items-center justify-between border-t border-border bg-card px-3">
        <span className="text-[10px] text-muted-foreground">
          {page.name} · {doc.pages.length} page(s) · {(page.steps || []).length} étape(s)
        </span>
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1 text-[10px] font-semibold text-primary">
          <ChevronUp className="h-3 w-3" /> Ouvrir le panneau
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-[196px] flex-col border-t border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-2 py-1.5">
        <Segmented
          className="w-[260px]"
          value={tab}
          onChange={setTab}
          options={[
            { value: "pages", label: `Pages (${doc.pages.length})` },
            { value: "steps", label: `Étapes (${(page.steps || []).length})` },
            { value: "animations", label: "Animations" },
          ]}
        />
        <span className="hidden text-[10px] text-muted-foreground sm:block">
          {tab === "pages" ? "Chaque page est un support indépendant." : tab === "steps" ? "Une étape mémorise l'état de la page." : "Sélectionnez un élément pour animer ses apparitions."}
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="ml-auto flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground hover:bg-muted"
        >
          <ChevronDown className="h-3 w-3" /> Réduire
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === "pages" ? (
          <div className="flex h-full items-center gap-2 overflow-x-auto px-3 py-2">
            {doc.pages.map((p, i) => (
              <div
                key={p.id}
                className={cn(
                  "group relative flex h-full w-[168px] shrink-0 flex-col overflow-hidden rounded-lg border transition-colors",
                  i === pageIndex ? "border-primary bg-primary/5" : "border-border bg-background hover:border-primary/30",
                )}
              >
                <button type="button" onClick={() => setPageIndex(i)} className="flex-1 p-2 text-left">
                  <span className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                    Page {i + 1}
                  </span>
                  <div className="relative flex h-[86px] items-center justify-center overflow-hidden rounded border border-border bg-white">
                    <span className="text-[9px] text-muted-foreground">
                      {p.elements.length} élément{p.elements.length > 1 ? "s" : ""}
                    </span>
                  </div>
                </button>
                <div className="flex items-center gap-0.5 border-t border-border px-1 py-0.5">
                  <input
                    value={p.name}
                    onChange={(e) => renamePage(i, e.target.value)}
                    className="min-w-0 flex-1 bg-transparent px-1 text-[10px] font-semibold outline-none"
                  />
                  <button type="button" onClick={() => duplicatePage(i)} title="Dupliquer la page" className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                    <Copy className="h-2.5 w-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePage(i)}
                    title="Supprimer la page"
                    disabled={doc.pages.length <= 1}
                    className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addPage}
              className="flex h-full w-[120px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-[10px] font-semibold text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
            >
              <Plus className="h-4 w-4" />
              Nouvelle page
            </button>
          </div>
        ) : null}

        {tab === "steps" ? (
          <div className="flex h-full flex-col gap-2 overflow-y-auto p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <SmallButton
                icon={BookmarkPlus}
                variant="primary"
                onClick={() => captureStep()}
              >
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
                    "flex items-center gap-1 rounded-lg border px-2 py-1",
                    stepIndex === i ? "border-primary bg-primary/5" : "border-border bg-background",
                  )}
                >
                  <button type="button" onClick={() => applyStep(i)} className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span className={cn("flex h-4 w-4 items-center justify-center rounded text-[9px]", stepIndex === i ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                      {i + 1}
                    </span>
                    {step.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteStep(i)}
                    className="rounded p-0.5 text-muted-foreground hover:text-destructive"
                    title="Supprimer l'étape"
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                </div>
              ))}
              {!(page.steps || []).length ? (
                <p className="text-[10px] text-muted-foreground">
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