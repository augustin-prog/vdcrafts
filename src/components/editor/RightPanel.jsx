import { useState } from "react";
import { SlidersHorizontal, Layers, Zap } from "lucide-react";
import { Segmented } from "./controls";
import PropertiesPanel from "./PropertiesPanel";
import LayersPanel from "./LayersPanel";
import InteractionsPanel from "./InteractionsPanel";

export default function RightPanel({ editor }) {
  const [tab, setTab] = useState("props");

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-border p-2">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "props", label: "Propriétés" },
            { value: "layers", label: "Calques" },
            { value: "inter", label: "Interactions" },
          ]}
        />
      </div>
      <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
        {tab === "props" ? <PropertiesPanel editor={editor} /> : null}
        {tab === "layers" ? <LayersPanel editor={editor} /> : null}
        {tab === "inter" ? <InteractionsPanel editor={editor} /> : null}
      </div>
      <div className="flex items-center justify-between border-t border-border px-2 py-1.5 text-[9px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          {tab === "props" ? <SlidersHorizontal className="h-2.5 w-2.5" /> : tab === "layers" ? <Layers className="h-2.5 w-2.5" /> : <Zap className="h-2.5 w-2.5" />}
          {editor.selection.length} sélectionné(s)
        </span>
        <span>Rotation {Math.round(editor.selectedElements[0]?.rotation || 0)}°</span>
      </div>
    </div>
  );
}