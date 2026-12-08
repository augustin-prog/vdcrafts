import { useState } from "react";
import { ArrowDown, ArrowRight, ChevronRight, Plus, Trash2, Wand2 } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";
import {
  EDGE_STYLES,
  addChild,
  arrangeChildren,
  depthOf,
  descendantsOf,
  graphBounds,
  graphNodes,
  layoutGraph,
  removeSubtree,
  setNode,
  toggleCollapsed,
} from "@/lib/editor/graphModel";
import {
  ColorField,
  NumberField,
  PanelSection,
  Segmented,
  SelectField,
  SmallButton,
  TextField,
  ToggleRow,
} from "../controls";

export default function GraphProps({ el, onChange }) {
  const { tx } = useLang();
  const L = (fr, en) => tx({ fr, en });
  const graph = el.graph || { nodes: [] };
  const nodes = graphNodes(graph);
  const [selectedId, setSelectedId] = useState(nodes[0]?.id || null);
  const node = nodes.find((item) => item.id === selectedId) || nodes[0] || null;

  const patch = (next) => onChange({ graph: { ...graph, ...next } });
  const updateNode = (next) => {
    if (!node) return;
    onChange({ graph: setNode(graph, node.id, next) });
  };

  const applyStructural = (next) => {
    const bounds = graphBounds(next);
    onChange({
      graph: next,
      w: Math.max(240, Math.round(bounds.x + bounds.w + 24)),
      h: Math.max(160, Math.round(bounds.y + bounds.h + 24)),
    });
  };

  const runLayout = () => applyStructural(layoutGraph(graph, { width: el.w, height: el.h }));

  return (
    <>
      <PanelSection title={L("Structure", "Structure")}>
        <Segmented
          value={graph.kind || "org"}
          onChange={(value) => patch({ kind: value })}
          options={[
            { value: "org", label: L("Organigramme", "Org chart") },
            { value: "mind", label: L("Carte mentale", "Mind map") },
          ]}
        />
        {(graph.kind || "org") === "org" ? (
          <Segmented
            value={graph.direction || "vertical"}
            onChange={(value) => patch({ direction: value })}
            options={[
              { value: "vertical", label: L("Vertical", "Vertical") },
              { value: "horizontal", label: L("Horizontal", "Horizontal") },
            ]}
          />
        ) : null}
        <SelectField
          label={L("Connecteurs", "Connectors")}
          value={graph.edgeStyle || "orthogonal"}
          options={EDGE_STYLES.map((style) => ({ value: style.value, label: L(style.fr, style.en) }))}
          onChange={(value) => patch({ edgeStyle: value })}
        />
        <ToggleRow
          label={L("Flèches", "Arrows")}
          checked={graph.arrow !== false}
          onChange={(value) => patch({ arrow: value })}
        />
        <ColorField
          label={L("Couleur des liens", "Link color")}
          value={graph.edgeColor || "#7f95b3"}
          onChange={(value) => patch({ edgeColor: value })}
        />
        <NumberField
          label={L("Épaisseur des liens", "Link width")}
          value={graph.edgeWidth || 1.8}
          min={0.5}
          max={8}
          step={0.2}
          onChange={(value) => patch({ edgeWidth: value })}
        />
        {graph.kind === "mind" ? (
          <ToggleRow
            label={L("Couleurs par niveau", "Colors by level")}
            checked={graph.showLevelColors !== false}
            onChange={(value) => patch({ showLevelColors: value })}
          />
        ) : null}
        <SmallButton icon={Wand2} variant="outline" className="w-full" onClick={runLayout}>
          {L("Organiser automatiquement", "Auto arrange")}
        </SmallButton>
      </PanelSection>

      <PanelSection title={L("Blocs", "Blocks")}>
        <div className="space-y-0.5">
          {nodes.map((item) => {
            const depth = depthOf(graph, item);
            const active = node?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-left text-[10.5px] transition-colors ${
                  active ? "bg-primary/10 font-semibold text-primary" : "text-foreground/75 hover:bg-muted"
                }`}
                style={{ paddingLeft: 6 + depth * 10 }}
              >
                <ChevronRight className={`h-2.5 w-2.5 shrink-0 ${active ? "opacity-100" : "opacity-40"}`} />
                <span className="truncate">{item.text || L("Bloc", "Block")}</span>
                {item.collapsed ? <span className="ml-auto text-[9px]">+</span> : null}
              </button>
            );
          })}
        </div>
        <SmallButton
          icon={Plus}
          variant="outline"
          className="w-full"
          onClick={() => {
            if (!node) return;
            const next = addChild(graph, node.id);
            const created = next.nodes[next.nodes.length - 1];
            applyStructural(next);
            setSelectedId(created.id);
          }}
        >
          {L("Ajouter un sous-bloc", "Add a sub-block")}
        </SmallButton>
        <div className="grid grid-cols-2 gap-1">
          <SmallButton
            icon={ArrowRight}
            variant="outline"
            onClick={() => node && applyStructural(arrangeChildren(graph, node.id, "x"))}
          >
            {L("Aligner", "Align")}
          </SmallButton>
          <SmallButton
            icon={ArrowDown}
            variant="outline"
            onClick={() => node && applyStructural(arrangeChildren(graph, node.id, "y"))}
          >
            {L("Répartir", "Distribute")}
          </SmallButton>
        </div>
        {node ? (
          <SmallButton
            icon={Trash2}
            variant="outline"
            className="w-full"
            onClick={() => {
              const next = removeSubtree(graph, node.id);
              applyStructural(next);
              setSelectedId(next.nodes[0]?.id || null);
            }}
          >
            {L("Supprimer ce bloc et ses sous-blocs", "Delete this block and its children")}
          </SmallButton>
        ) : null}
      </PanelSection>

      {node ? (
        <PanelSection title={L("Bloc sélectionné", "Selected block")}>
          <TextField
            label={L("Texte", "Text")}
            rows={2}
            value={node.text || ""}
            onChange={(value) => updateNode({ text: value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label={L("Largeur du bloc","Block width")} value={node.w} min={30} max={2000} onChange={v=>applyStructural(setNode(graph,node.id,{w:Math.max(30,Math.min(2000,v))}))}/>
            <NumberField label={L("Hauteur du bloc","Block height")} value={node.h} min={24} max={2000} onChange={v=>applyStructural(setNode(graph,node.id,{h:Math.max(24,Math.min(2000,v))}))}/>
          </div>
          <NumberField label={L("Taille du texte","Font size")} value={node.fontSize || Math.max(9,Math.min(18,node.h*0.3))} min={6} max={72} onChange={v=>updateNode({fontSize:Math.max(6,Math.min(72,v))})}/>
          <SelectField label={L("Police du bloc","Block font")} value={node.fontFamily||""} options={[{value:"",label:L("Par défaut","Default")},...["Arial","Georgia","Verdana","Times New Roman","Courier New"].map(value=>({value,label:value}))]} onChange={v=>updateNode({fontFamily:v})}/>
          <TextField
            label={L("Étiquette du lien", "Link label")}
            value={node.edgeLabel || ""}
            placeholder={L("Oui, non, sinon…", "Yes, no, otherwise…")}
            onChange={(value) => updateNode({ edgeLabel: value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <ColorField label={L("Fond", "Fill")} value={node.fill || "#ffffff"} onChange={(value) => updateNode({ fill: value })} />
            <ColorField
              label={L("Texte", "Text")}
              value={node.textColor || "#0b1b33"}
              onChange={(value) => updateNode({ textColor: value })}
            />
          </div>
          <SelectField
            label={L("Forme", "Shape")}
            value={node.shape || "rect"}
            options={[
              { value: "rect", label: L("Rectangle", "Rectangle") },
              { value: "pill", label: L("Pilule", "Pill") },
              { value: "ellipse", label: "Ellipse" },
            ]}
            onChange={(value) => updateNode({ shape: value })}
          />
          <p className="text-[10px] text-muted-foreground">{L("Options facultatives : enrichir un bloc avec une image, une adresse ou une note. La note apparaît au survol.","Optional: enrich a block with an image, address or note. The note appears on hover.")}</p>
          <TextField
            label={L("Lien (URL)", "Link (URL)")}
            value={node.link || ""}
            placeholder="https://…"
            onChange={(value) => updateNode({ link: value })}
          />
          <TextField
            label={L("Image (URL)", "Image (URL)")}
            value={node.image || ""}
            placeholder="https://…"
            onChange={(value) => updateNode({ image: value })}
          />
          <TextField
            label={L("Note", "Note")}
            rows={2}
            value={node.note || ""}
            onChange={(value) => updateNode({ note: value })}
          />
          {descendantsOf(graph, node.id).length ? (
            <ToggleRow
              label={L("Replier la branche", "Collapse branch")}
              checked={Boolean(node.collapsed)}
              onChange={() => onChange({ graph: toggleCollapsed(graph, node.id) })}
            />
          ) : null}
        </PanelSection>
      ) : null}
    </>
  );
}