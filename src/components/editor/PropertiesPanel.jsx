import { Copy, Lock, Trash2, Unlock, Eye, EyeOff, Group, Ungroup, ArrowUp, ArrowDown, Bookmark, MousePointer2 } from "lucide-react";
import { toast } from "sonner";
import { PanelSection, SmallButton, SelectField, TextField } from "./controls";
import CommonProps from "./properties/CommonProps";
import ScaleSection from "./properties/ScaleSection";
import CheckSection from "./properties/CheckSection";
import LearnSection from "./properties/LearnSection";
import TypeProps from "./properties/TypeProps";
import { createElement, elementLabel } from "@/lib/editor/model";
import { chartDataFromTable } from "@/lib/editor/dataModel";

const ALIGNMENTS = [
  ["left", "Gauche"],
  ["center", "Centrer H"],
  ["right", "Droite"],
  ["top", "Haut"],
  ["middle", "Centrer V"],
  ["bottom", "Bas"],
  ["page-center", "Centre page"],
  ["page-middle", "Milieu page"],
];

export default function PropertiesPanel({ editor, territoryMode = "paint", onTerritoryModeChange }) {
  const { selectedElements, page, updateElements, deleteElements, duplicateElements, reorder, align, distribute, groupSelection, ungroupSelection, toggleLock, saveStyle, moveElementToLayer } = editor;
  const el = selectedElements.length === 1 ? selectedElements[0] : null;

  if (!selectedElements.length) {
    return (
      <div>
      <ScaleSection editor={editor} />
      <CheckSection editor={editor} />
      <LearnSection editor={editor} />
      <div className="px-4 py-8 text-center">
        <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <MousePointer2 className="h-4 w-4" />
        </span>
        <p className="mt-3 text-[12px] font-semibold text-foreground">Aucun élément sélectionné</p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          Cliquez sur un élément du support pour modifier ses couleurs, sa taille, ses interactions et ses animations.
          Vous pouvez aussi dessiner avec les outils de gauche.
        </p>
      </div>
      </div>
    );
  }

  const ids = selectedElements.map((e) => e.id);
  const patch = (p) => updateElements(ids, p);

  // Un graphique lié relit les données du tableau à chaque rendu.
  const createLinkedChart = (table) => {
    const source = selectedElements[0];
    if (!source) return;
    const data = chartDataFromTable(table);
    const layerId = source.layerId || page.layers[page.layers.length - 1]?.id;
    editor.addElement(
      createElement("chart", {
        layerId,
        x: source.x + source.w + 32,
        y: source.y,
        w: Math.max(420, source.w),
        h: Math.max(300, source.h),
        chart: {
          title: source.name || "Graphique",
          categories: data.categories,
          series: data.series,
          sourceTableId: source.id,
        },
      }),
    );
    toast.success("Graphique lié au tableau");
  };

  return (
    <div>
      <ScaleSection editor={editor} element={el} />
      <CheckSection editor={editor} />
      <LearnSection editor={editor} />
      {el ? (
        <>
          <PanelSection title="Élément">
            <TextField value={el.name} onChange={(v) => patch({ name: v })} />
            <SelectField
              label="Calque"
              value={el.layerId}
              options={page.layers.map((l) => ({ value: l.id, label: l.name }))}
              onChange={(v) => moveElementToLayer(el.id, v)}
            />
            <div className="flex flex-wrap gap-1">
              <SmallButton icon={Copy} variant="outline" onClick={() => duplicateElements([el.id])}>
                Dupliquer
              </SmallButton>
              <SmallButton icon={el.locked ? Unlock : Lock} variant="outline" onClick={() => toggleLock([el.id])}>
                {el.locked ? "Déverrouiller" : "Verrouiller"}
              </SmallButton>
              <SmallButton icon={el.visible === false ? Eye : EyeOff} variant="outline" onClick={() => patch({ visible: el.visible === false })}>
                {el.visible === false ? "Afficher" : "Masquer"}
              </SmallButton>
              <SmallButton icon={Trash2} variant="outline" onClick={() => deleteElements([el.id])}>
                Supprimer
              </SmallButton>
            </div>
          </PanelSection>
          <PanelSection title="Ordre de superposition">
            <div className="grid grid-cols-2 gap-1">
              <SmallButton icon={ArrowUp} variant="outline" onClick={() => reorder([el.id], "forward")}>
                Avancer
              </SmallButton>
              <SmallButton icon={ArrowDown} variant="outline" onClick={() => reorder([el.id], "backward")}>
                Reculer
              </SmallButton>
              <SmallButton variant="outline" onClick={() => reorder([el.id], "front")}>
                Premier plan
              </SmallButton>
              <SmallButton variant="outline" onClick={() => reorder([el.id], "back")}>
                Arrière-plan
              </SmallButton>
            </div>
          </PanelSection>
          {/* Données et paramètres du type d'abord, puis dimensions, position et apparence. */}
          <TypeProps
            el={el}
            pages={editor.doc.pages}
            onChange={patch}
            onStyle={(s) => patch({ style: { ...el.style, ...s } })}
            territoryMode={territoryMode}
            onTerritoryModeChange={onTerritoryModeChange}
            onCreateChart={createLinkedChart}
          />
          <CommonProps el={el} onChange={patch} onStyle={(s) => patch({ style: { ...el.style, ...s } })} />
          <PanelSection title="Réutiliser">
            <SmallButton
              icon={Bookmark}
              variant="outline"
              className="w-full"
              onClick={() => {
                saveStyle(el);
                toast.success("Style enregistré pour ce projet");
              }}
            >
              Enregistrer ce style
            </SmallButton>
          </PanelSection>
        </>
      ) : (
        <PanelSection title={`${selectedElements.length} éléments sélectionnés`}>
          <p className="text-[11px] text-muted-foreground">Aligner la sélection :</p>
          <div className="grid grid-cols-2 gap-1">
            {ALIGNMENTS.map(([mode, label]) => (
              <SmallButton key={mode} variant="outline" onClick={() => align(ids, mode)}>
                {label}
              </SmallButton>
            ))}
          </div>
          <p className="pt-2 text-[11px] text-muted-foreground">Répartir équitablement :</p>
          <div className="grid grid-cols-2 gap-1">
            <SmallButton variant="outline" onClick={() => distribute(ids, "x")}>
              Espacement horizontal
            </SmallButton>
            <SmallButton variant="outline" onClick={() => distribute(ids, "y")}>
              Espacement vertical
            </SmallButton>
          </div>
          <div className="grid grid-cols-2 gap-1 pt-1">
            <SmallButton icon={Group} variant="outline" onClick={groupSelection}>
              Grouper
            </SmallButton>
            <SmallButton icon={Ungroup} variant="outline" onClick={ungroupSelection}>
              Dissocier
            </SmallButton>
            <SmallButton icon={Copy} variant="outline" onClick={() => duplicateElements(ids)}>
              Dupliquer
            </SmallButton>
            <SmallButton icon={Lock} variant="outline" onClick={() => toggleLock(ids)}>
              Verrouiller
            </SmallButton>
            <SmallButton icon={Trash2} variant="outline" className="col-span-2" onClick={() => deleteElements(ids)}>
              Supprimer la sélection
            </SmallButton>
          </div>
          <p className="pt-2 text-[10px] text-muted-foreground">
            {selectedElements.map((e) => elementLabel(e)).join(" · ")}
          </p>
        </PanelSection>
      )}
    </div>
  );
}