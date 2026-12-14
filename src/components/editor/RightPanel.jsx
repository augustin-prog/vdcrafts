import { useState } from "react";
import { SlidersHorizontal, Layers, Zap, Sparkles, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import PropertiesPanel from "./PropertiesPanel";
import ConnectSection from "./properties/ConnectSection";
import { PanelSection } from "./controls";
import { useLang } from "@/lib/i18n/LanguageContext";
import LayersPanel from "./LayersPanel";
import InteractionsPanel from "./InteractionsPanel";
import AnimationsPanel from "./AnimationsPanel";

const TABS = [
  { value: "props", label: "Propriétés", icon: SlidersHorizontal },
  { value: "layers", label: "Calques", icon: Layers },
  { value: "inter", label: "Interactions", icon: Zap },
  { value: "anim", label: "Animations", icon: Sparkles },
];

export default function RightPanel({
  editor,
  projectId,
  tab,
  onTabChange,
  onPreview,
  territoryMode = "paint",
  onTerritoryModeChange,
  onClose,
}) {
  const {lang}=useLang();
  const L=(fr,en)=>lang==="en"?en:fr;
  const [localTab, setLocalTab] = useState("props");
  const active = tab ?? localTab;
  const setTab = onTabChange ?? setLocalTab;
  const current = TABS.find((t) => t.value === active) || TABS[0];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-stretch border-b border-border">
        {TABS.map((t) => {
          const isActive = active === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              title={t.label}
              aria-selected={isActive}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-1 overflow-hidden px-1 text-[10px] font-semibold transition-colors",
                isActive ? "text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              <t.icon className={cn("h-3.5 w-3.5", isActive && "text-primary")} strokeWidth={1.9} />
              <span className="truncate">{t.label}</span>
              {isActive ? <span className="absolute inset-x-1.5 bottom-0 h-[2px] rounded-t bg-primary" /> : null}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onClose}
          title="Réduire le panneau"
          aria-label="Réduire le panneau des propriétés"
          className="flex w-7 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
        {active === "props" ? (
          <>
            {projectId && editor.selectedElements.length===1 && editor.selectedElements[0].type==="text" ? <ConnectSection key={editor.page.id+":"+editor.selectedElements[0].id} editor={editor} projectId={projectId} element={editor.selectedElements[0]}/> : <PanelSection title="Connect" defaultOpen={true}><p className="text-xs leading-relaxed text-muted-foreground">{!projectId ? L("Connect nécessite un support enregistré dans Mon espace. Connectez-vous et ouvrez un support enregistré pour l’utiliser.","Connect requires a saved project in your workspace. Sign in and open a saved project to use it.") : L("Sélectionnez un seul objet texte pour le relier à un texte d’un autre support enregistré. Les autres types d’objets ne sont pas encore pris en charge.","Select a single text object to link it to text in another saved project. Other object types are not supported yet.")}</p></PanelSection>}
            <PropertiesPanel editor={editor} territoryMode={territoryMode} onTerritoryModeChange={onTerritoryModeChange}/>
          </>
        ) : null}
        {active === "layers" ? <LayersPanel editor={editor} /> : null}
        {active === "inter" ? <InteractionsPanel editor={editor} /> : null}
        {active === "anim" ? <AnimationsPanel editor={editor} onPreview={onPreview} /> : null}
      </div>

      <div className="flex h-7 shrink-0 items-center justify-between border-t border-border px-2.5 text-[9.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <current.icon className="h-2.5 w-2.5" />
          {editor.selection.length} sélectionné(s)
        </span>
        <span>Rotation {Math.round(editor.selectedElements[0]?.rotation || 0)}°</span>
      </div>
    </div>
  );
}