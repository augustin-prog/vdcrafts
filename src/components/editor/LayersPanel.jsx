import { useState } from "react";
import { Copy, Eye, EyeOff, Lock, Plus, Trash2, Unlock, ChevronUp, ChevronDown } from "lucide-react";
import { PanelSection, SmallButton, SliderField } from "./controls";
import { elementLabel } from "@/lib/editor/model";
import { cn } from "@/lib/utils";

export default function LayersPanel({ editor }) {
  const { page, addLayer, updateLayer, deleteLayer, duplicateLayer, moveLayer, setSelection, selection, updateElements, moveElementToLayer } = editor;
  const [renaming, setRenaming] = useState(null);
  const layers = [...page.layers].reverse();

  return (
    <div>
      <PanelSection
        title={`Calques (${page.layers.length})`}
        action={
          <SmallButton icon={Plus} onClick={() => addLayer()}>
            Ajouter
          </SmallButton>
        }
      >
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Le calque du haut est affiché devant. Chaque calque peut être masqué, verrouillé et rendu transparent.
        </p>
      </PanelSection>

      <div className="divide-y divide-border">
        {layers.map((layer, indexFromTop) => {
          const index = page.layers.length - 1 - indexFromTop;
          const elements = page.elements.filter((el) => el.layerId === layer.id);
          return (
            <div key={layer.id} className="px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateLayer(layer.id, { visible: layer.visible === false })}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  title={layer.visible === false ? "Afficher le calque" : "Masquer le calque"}
                >
                  {layer.visible === false ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => updateLayer(layer.id, { locked: !layer.locked })}
                  className={cn("rounded p-1 hover:bg-muted", layer.locked ? "text-primary" : "text-muted-foreground")}
                  title={layer.locked ? "Déverrouiller" : "Verrouiller"}
                >
                  {layer.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                </button>
                {renaming === layer.id ? (
                  <input
                    autoFocus
                    defaultValue={layer.name}
                    onBlur={(e) => {
                      updateLayer(layer.id, { name: e.target.value || layer.name });
                      setRenaming(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                    className="min-w-0 flex-1 rounded border border-primary bg-background px-1.5 py-1 text-[11px] font-semibold outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onDoubleClick={() => setRenaming(layer.id)}
                    onClick={() => setRenaming(layer.id)}
                    className="min-w-0 flex-1 truncate text-left text-[11px] font-semibold text-foreground"
                    title="Cliquez pour renommer"
                  >
                    {layer.name}
                    <span className="ml-1 font-normal text-muted-foreground">({elements.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => moveLayer(layer.id, "up")}
                  className="rounded p-0.5 text-muted-foreground hover:bg-muted"
                  title="Monter"
                  disabled={index === page.layers.length - 1}
                >
                  <ChevronUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => moveLayer(layer.id, "down")}
                  className="rounded p-0.5 text-muted-foreground hover:bg-muted"
                  title="Descendre"
                  disabled={index === 0}
                >
                  <ChevronDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicateLayer(layer.id)}
                  className="rounded p-0.5 text-muted-foreground hover:bg-muted"
                  title="Dupliquer"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteLayer(layer.id)}
                  className="rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  title="Supprimer"
                  disabled={page.layers.length <= 1}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              <div className="mt-1.5 pl-1">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={layer.opacity ?? 1}
                  onChange={(e) => updateLayer(layer.id, { opacity: Number(e.target.value) }, { history: false })}
                  className="h-1 w-full accent-[hsl(var(--primary))]"
                  title="Transparence du calque"
                />
              </div>

              {elements.length ? (
                <ul className="mt-1 space-y-0.5">
                  {elements.map((el) => (
                    <li
                      key={el.id}
                      className={cn(
                        "flex items-center gap-1 rounded px-1 py-0.5 text-[10px]",
                        selection.includes(el.id) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setSelection([el.id])}
                        className="min-w-0 flex-1 truncate text-left"
                        title={elementLabel(el)}
                      >
                        {elementLabel(el)}
                      </button>
                      <select
                        value={el.layerId}
                        onChange={(e) => moveElementToLayer(el.id, e.target.value)}
                        className="w-3 appearance-none bg-transparent text-transparent"
                        title="Déplacer vers un calque"
                      >
                        {page.layers.map((l) => (
                          <option key={l.id} value={l.id} className="text-foreground">
                            {l.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => updateElements([el.id], { visible: el.visible === false })}
                        className="rounded p-0.5 hover:text-foreground"
                      >
                        {el.visible === false ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}