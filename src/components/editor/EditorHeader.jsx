import { useRef, useState } from "react";
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Download,
  Share2,
  Play,
  Grid3x3,
  Magnet,
  ZoomIn,
  ZoomOut,
  Maximize2,
  PanelLeft,
  PanelRight,
  PanelBottom,
  Save,
  Check,
  Loader2,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";

function IconButton({ icon: Icon, label, onClick, active, disabled, className }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md text-foreground/70 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30",
        active && "bg-primary/10 text-primary",
        className,
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

export default function EditorHeader({
  title,
  onTitleChange,
  saveState,
  onSave,
  onBack,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  zoom,
  onZoomIn,
  onZoomOut,
  onFit,
  grid,
  snap,
  onToggleGrid,
  onToggleSnap,
  onPresent,
  onShare,
  onExport,
  onImportProject,
  leftOpen,
  rightOpen,
  bottomOpen,
  onToggleLeft,
  onToggleRight,
  onToggleBottom,
  localMode,
  onSignup,
  backLabel = "Mes projets",
}) {
  const [exportOpen, setExportOpen] = useState(false);
  const fileRef = useRef(null);

  return (
    <header className="relative z-30 flex h-12 shrink-0 items-center gap-1.5 border-b border-border bg-card px-2">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        title={backLabel}
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="hidden sm:inline">{backLabel}</span>
      </button>

      <input
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        className="min-w-0 max-w-[220px] flex-shrink rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-bold tracking-tight outline-none transition-colors hover:border-border focus:border-primary focus:bg-background"
        aria-label="Nom du projet"
      />

      <span className="hidden items-center gap-1 text-[10px] text-muted-foreground sm:flex">
        {saveState === "saving" ? (
          <>
            <Loader2 className="h-3 w-3 animate-spin" /> Enregistrement…
          </>
        ) : saveState === "saved" ? (
          <>
            <Check className="h-3 w-3 text-emerald-600" /> Enregistré
          </>
        ) : saveState === "error" ? (
          <span className="text-destructive">Non enregistré</span>
        ) : (
          <>Modifications locales</>
        )}
      </span>

      {localMode ? (
        <>
          <span className="hidden rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400 sm:inline">
            Mode démo
          </span>
          {onSignup ? (
            <button
              type="button"
              onClick={onSignup}
              className="rounded-full border border-primary/40 px-2.5 py-1 text-[10px] font-bold text-primary hover:bg-primary/10"
            >
              Créer un compte
            </button>
          ) : null}
        </>
      ) : null}

      <div className="mx-1 h-5 w-px bg-border" />

      <IconButton icon={Undo2} label="Annuler (Ctrl+Z)" onClick={onUndo} disabled={!canUndo} />
      <IconButton icon={Redo2} label="Rétablir (Ctrl+Y)" onClick={onRedo} disabled={!canRedo} />

      <div className="mx-1 h-5 w-px bg-border" />

      <IconButton icon={ZoomOut} label="Dézoomer" onClick={onZoomOut} />
      <span className="w-10 text-center text-[10px] font-semibold text-muted-foreground">{Math.round(zoom)} %</span>
      <IconButton icon={ZoomIn} label="Zoomer" onClick={onZoomIn} />
      <IconButton icon={Maximize2} label="Ajuster à l'écran" onClick={onFit} />
      <IconButton icon={Grid3x3} label="Afficher la grille" onClick={onToggleGrid} active={grid} />
      <IconButton icon={Magnet} label="Repères d'alignement" onClick={onToggleSnap} active={snap} />

      <div className="ml-auto flex items-center gap-1">
        <IconButton icon={PanelLeft} label="Afficher/masquer les outils" onClick={onToggleLeft} active={leftOpen} />
        <IconButton icon={PanelRight} label="Afficher/masquer les propriétés" onClick={onToggleRight} active={rightOpen} />
        <IconButton icon={PanelBottom} label="Afficher/masquer les pages" onClick={onToggleBottom} active={bottomOpen} />

        <div className="relative">
          <button
            type="button"
            onClick={() => setExportOpen((v) => !v)}
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold text-foreground/75 hover:bg-muted hover:text-foreground"
            title="Exporter"
          >
            <Download className="h-4 w-4" />
            <span className="hidden md:inline">Exporter</span>
          </button>
          {exportOpen ? (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
              <div className="absolute right-0 top-full z-20 mt-1 w-64 rounded-lg border border-border bg-popover p-1.5 shadow-xl">
                {[
                  ["png", "Image PNG", "Idéal pour un ENT ou un diaporama"],
                  ["jpeg", "Image JPEG", "Fichier plus léger"],
                  ["pdf", "Document PDF", "Prêt à imprimer"],
                  ["svg", "Image vectorielle SVG", "Modifiable dans un logiciel graphique"],
                  ["json", "Projet EduCroquis", "Conserve tout : calques, interactions, étapes"],
                ].map(([value, label, hint]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      onExport(value);
                      setExportOpen(false);
                    }}
                    className="block w-full rounded px-2 py-1.5 text-left hover:bg-muted"
                  >
                    <span className="block text-[11px] font-semibold text-foreground">{label}</span>
                    <span className="block text-[10px] text-muted-foreground">{hint}</span>
                  </button>
                ))}
                <p className="mt-1 border-t border-border px-2 py-1.5 text-[9px] leading-snug text-muted-foreground">
                  Les images et PDF sont statiques : les boutons et animations ne sont pas conservés. Le fichier
                  projet et le partage interactif les conservent.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    fileRef.current?.click();
                    setExportOpen(false);
                  }}
                  className="mt-0.5 flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left text-[11px] font-semibold text-foreground hover:bg-muted"
                >
                  <Upload className="h-3.5 w-3.5" /> Importer un projet
                </button>
              </div>
            </>
          ) : null}
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) onImportProject(file);
              e.target.value = "";
            }}
          />
        </div>

        <IconButton icon={Save} label="Enregistrer maintenant" onClick={onSave} />
        {!localMode ? <IconButton icon={Share2} label="Partager" onClick={onShare} /> : null}

        <button
          type="button"
          onClick={onPresent}
          className="ml-1 flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
        >
          <Play className="h-3.5 w-3.5" />
          Présenter
        </button>
      </div>
    </header>
  );
}