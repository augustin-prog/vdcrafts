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
  PanelLeft,
  PanelRight,
  PanelBottom,
  Save,
  Check,
  Loader2,
  Upload,
  ChevronDown,
  CircleAlert,
  Hand,
  GraduationCap,
  Sparkles,
  Maximize2,
  Minimize2,
  Frame,
  WandSparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/brand/Logo";
import ZoomControl from "./ZoomControl";

function IconButton({ icon: Icon, label, onClick, active, disabled, className, accent }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-35",
        active && !accent && "bg-muted text-foreground",
        active && accent && "bg-brand-cyan/15 text-brand-cyan-ink",
        className,
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={1.9} />
    </button>
  );
}

function PanelToggle({ icon: Icon, label, hint, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${label} — ${hint}`}
      aria-label={hint}
      aria-pressed={active}
      className={cn(
        "flex h-6 items-center gap-1 rounded px-1.5 text-[10.5px] font-semibold transition-colors",
        active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
      <span className="hidden 2xl:inline">{label}</span>
    </button>
  );
}

function SaveState({ state }) {
  if (state === "saving") {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" /> Enregistrement…
      </span>
    );
  }
  if (state === "saved") {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-[10.5px] font-semibold text-success">
        <Check className="h-3 w-3" strokeWidth={3} /> Enregistré
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-destructive/10 px-2 py-0.5 text-[10.5px] font-semibold text-destructive">
        <CircleAlert className="h-3 w-3" /> Non enregistré
      </span>
    );
  }
  return (
    <span className="hidden items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground sm:flex">
      <span className="h-1.5 w-1.5 rounded-full bg-warning" /> Modifications locales
    </span>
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
  onZoomTo,
  onZoomToSelection,
  onRecenter,
  tool,
  onToolChange,
  hasSelection,
  grid,
  snap,
  onToggleGrid,
  onToggleSnap,
  onPresent,
  onShare,
  onExport,
  onFormat,
  onAIFormat,
  onImportProject,
  leftOpen,
  rightOpen,
  bottomOpen,
  onToggleLeft,
  onToggleRight,
  onToggleBottom,
  focusMode = false,
  onToggleFocus,
  localMode,
  onSignup,
  level = "avance",
  onToggleLevel,
  backLabel = "Mes projets",
}) {
  const [exportOpen, setExportOpen] = useState(false);
  const fileRef = useRef(null);

  return (
    <header className="relative z-30 flex h-12 shrink-0 items-center gap-0.5 border-b border-border bg-card px-1.5 sm:gap-1 sm:px-2">
      <button
        type="button"
        onClick={onBack}
        className="flex h-8 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        title={backLabel}
        aria-label={backLabel}
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="hidden lg:inline">{backLabel}</span>
      </button>

      <span className="mx-0.5 hidden h-5 w-px bg-border lg:block" />
      <span className="hidden lg:block">
        <LogoMark size={24} />
      </span>

      <input
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        className="ml-1 min-w-0 max-w-[140px] flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[12.5px] font-semibold tracking-tight text-foreground outline-none transition-colors hover:border-border hover:bg-background focus:border-primary focus:bg-background sm:max-w-[200px] sm:px-2 sm:text-[13px] lg:max-w-[240px]"
        aria-label="Nom du projet"
      />

      <span className="hidden shrink-0 md:block">
        <SaveState state={saveState} />
      </span>

      {localMode ? (
        <>
          <span className="hidden rounded-full bg-warning/15 px-2 py-0.5 text-[10.5px] font-semibold text-warning sm:inline">
            Démo
          </span>
          {onSignup ? (
            <button
              type="button"
              onClick={onSignup}
              className="hidden rounded-md border border-primary/35 px-2 py-1 text-[10.5px] font-semibold text-primary transition-colors hover:bg-primary/10 sm:block"
            >
              Créer un compte
            </button>
          ) : null}
        </>
      ) : null}

      <span className="mx-1 hidden h-5 w-px bg-border sm:block" />

      {/* Outil main bien visible : déplacer la vue (ou barre espace). */}
      <span className="hidden shrink-0 sm:block">
        <IconButton
          icon={Hand}
          label={tool === "pan" ? "Revenir à la sélection" : "Main — déplacer la vue"}
          onClick={() => onToolChange?.(tool === "pan" ? "select" : "pan")}
          active={tool === "pan"}
          accent
          className="bg-brand-cyan/10"
        />
      </span>

      <div className="hidden shrink-0 items-center gap-0.5 md:flex">
        <IconButton icon={Undo2} label="Annuler (Ctrl+Z)" onClick={onUndo} disabled={!canUndo} />
        <IconButton icon={Redo2} label="Rétablir (Ctrl+Y)" onClick={onRedo} disabled={!canRedo} />
      </div>

      <span className="mx-1 hidden h-5 w-px bg-border 2xl:block" />

      <div className="hidden shrink-0 items-center gap-0.5 xl:flex">
        <ZoomControl
          zoom={zoom}
          hasSelection={hasSelection}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onFit={onFit}
          onZoomTo={onZoomTo}
          onZoomToSelection={onZoomToSelection}
          onRecenter={onRecenter}
        />
        <span className="mx-1 h-5 w-px bg-border" />
        <IconButton icon={Grid3x3} label="Afficher la grille" onClick={onToggleGrid} active={grid} accent />
        <IconButton icon={Magnet} label="Repères d'alignement" onClick={onToggleSnap} active={snap} accent />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        <span className="hidden lg:block">
          <IconButton
            icon={level === "avance" ? Sparkles : GraduationCap}
            label={
              level === "avance"
                ? "Mode avancé : passer au mode débutant"
                : "Mode débutant : passer au mode avancé"
            }
            onClick={onToggleLevel}
            active={level === "debutant"}
            className="h-7 w-7"
          />
        </span>
        <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-border p-0.5">
          <PanelToggle
            icon={PanelLeft}
            label="Outils"
            hint="Afficher ou réduire le panneau des outils et figurés"
            onClick={onToggleLeft}
            active={leftOpen}
          />
          <PanelToggle
            icon={PanelRight}
            label="Propriétés"
            hint="Afficher ou réduire le panneau des propriétés"
            onClick={onToggleRight}
            active={rightOpen}
          />
          <PanelToggle
            icon={PanelBottom}
            label="Animations"
            hint="Afficher ou réduire le panneau des pages, étapes et animations"
            onClick={onToggleBottom}
            active={bottomOpen}
          />
          <PanelToggle
            icon={focusMode ? Minimize2 : Maximize2}
            label="Plein écran"
            hint={focusMode ? "Quitter le mode plein écran" : "Masquer les panneaux et agrandir le support"}
            onClick={onToggleFocus}
            active={focusMode}
          />
        </div>

        <button
          type="button"
          onClick={onFormat}
          title="Format du support"
          aria-label="Format du support"
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-[12px] font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground sm:px-2"
        >
          <Frame className="h-4 w-4" />
          <span className="hidden xl:inline">Format</span>
        </button>
        {onAIFormat ? <button
          type="button"
          onClick={onAIFormat}
          title="Refaire toute la mise en forme avec l'IA"
          aria-label="Mise en forme complète par IA"
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary/10 px-2 text-[12px] font-bold text-primary transition-colors hover:bg-primary/15"
        >
          <WandSparkles className="h-4 w-4" />
          <span className="hidden sm:inline">IA Design</span>
        </button> : null}

        <div className="relative">
          <button
            type="button"
            onClick={() => setExportOpen((v) => !v)}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-[12px] font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground sm:px-2"
            title="Exporter"
            aria-label="Exporter le support"
          >
            <Download className="h-4 w-4" />
            <span className="hidden 2xl:inline">Exporter</span>
            <ChevronDown className="hidden h-3 w-3 opacity-60 2xl:inline" />
          </button>
          {exportOpen ? (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
              <div className="animate-ui-pop absolute right-0 top-full z-20 mt-1 w-64 rounded-lg border border-border bg-popover p-1 shadow-pop">
                {[
                  ["png", "Image PNG", "Idéal pour un ENT ou un diaporama"],
                  ["jpeg", "Image JPEG", "Fichier plus léger"],
                  ["pdf", "Document PDF", "Prêt à imprimer"],
                  ["svg", "Image vectorielle SVG", "Modifiable dans un logiciel graphique"],
                  ["json", "Projet VDCrafts", "Conserve tout : calques, interactions, étapes"],
                ].map(([value, label, hint]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      onExport(value);
                      setExportOpen(false);
                    }}
                    className="block w-full rounded px-2 py-1.5 text-left transition-colors hover:bg-muted"
                  >
                    <span className="block text-[11.5px] font-semibold text-foreground">{label}</span>
                    <span className="block text-[10.5px] text-muted-foreground">{hint}</span>
                  </button>
                ))}
                <p className="mt-1 border-t border-border px-2 py-1.5 text-[9.5px] leading-snug text-muted-foreground">
                  Les images et PDF sont statiques : les boutons et animations ne sont pas conservés. Le fichier
                  projet et le partage interactif les conservent.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    fileRef.current?.click();
                    setExportOpen(false);
                  }}
                  className="mt-0.5 flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left text-[11.5px] font-semibold text-foreground transition-colors hover:bg-muted"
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

        <span className="hidden shrink-0 sm:block">
          <IconButton icon={Save} label="Enregistrer maintenant" onClick={onSave} />
        </span>
        {!localMode && onShare ? (
          <span className="hidden shrink-0 sm:block">
            <IconButton icon={Share2} label="Partager" onClick={onShare} />
          </span>
        ) : null}

        <button
          type="button"
          onClick={onPresent}
          aria-label="Présenter le support"
          title="Présenter"
          className="ml-0.5 flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-2 text-[12px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 sm:ml-1 sm:px-3"
        >
          <Play className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Présenter</span>
        </button>
      </div>
    </header>
  );
}