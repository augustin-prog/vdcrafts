import { useState } from "react";
import { SlidersHorizontal, Layers, Zap, Sparkles, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import PropertiesPanel from "./PropertiesPanel";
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
  tab,
  onTabChange,
  onPreview,
  territoryMode = "paint",
  onTerritoryModeChange,
  onClose,
}) {
  const [localTab, setLocalTab] = useState("props");
  const active = tab ?? localTab;
  const setTab = onTabChange ?? setLocalTab;
  const current = TABS.find((t) => t.value === active) || TABS[0];
  const activeIndex = TABS.indexOf(current);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-stretch border-b border-border">
        <div role="group" aria-label="Panneaux de l’éditeur" className="relative flex min-w-0 flex-1 items-stretch">
        <span aria-hidden="true" className="editor-tab-indicator pointer-events-none absolute inset-y-0.5 left-0 w-1/4 px-0.5" style={{transform: `translateX(${activeIndex * 100}%)`}}><span className="block h-full rounded-md border-b-[3px] border-primary bg-primary/15" /></span>
        {TABS.map((t) => {
          const isActive = current.value === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              title={t.label}
              aria-pressed={isActive}
              className={cn(
                "ui-press relative z-10 flex min-w-0 flex-1 basis-0 items-center justify-center gap-1 overflow-hidden px-1 text-[10px] font-semibold transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              <t.icon className={cn("h-3.5 w-3.5", isActive && "text-primary")} strokeWidth={1.9} />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
        </div>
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
          <PropertiesPanel editor={editor} territoryMode={territoryMode} onTerritoryModeChange={onTerritoryModeChange}/>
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