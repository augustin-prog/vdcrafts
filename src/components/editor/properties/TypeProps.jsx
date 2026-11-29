import { Trash2, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import {
  ColorField,
  NumberField,
  PanelSection,
  Row,
  Segmented,
  SelectField,
  SliderField,
  TextField,
  ToggleRow,
  SmallButton,
} from "../controls";
import { FONTS, ICON_SHAPES, MAPS, POINT_FIGURES } from "@/lib/editor/constants";
import { uid } from "@/lib/editor/model";

export default function TypeProps({ el, onChange, onStyle, territoryMode = "paint", onTerritoryModeChange }) {
  const s = el.style;

  if (el.type === "text") {
    return (
      <>
        <PanelSection title="Texte">
          <TextField value={el.text} rows={4} onChange={(v) => onChange({ text: v })} />
          <SelectField
            label="Police"
            value={s.fontFamily}
            options={FONTS.map((f) => ({ value: f.value, label: f.label }))}
            onChange={(v) => onStyle({ fontFamily: v })}
          />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Taille" value={s.fontSize} min={6} onChange={(v) => onStyle({ fontSize: v })} />
            <SelectField
              label="Graisse"
              value={s.fontWeight}
              options={[
                { value: "400", label: "Normal" },
                { value: "600", label: "Semi-gras" },
                { value: "700", label: "Gras" },
                { value: "800", label: "Très gras" },
              ]}
              onChange={(v) => onStyle({ fontWeight: v })}
            />
          </div>
          <ColorField label="Couleur du texte" value={s.textColor} onChange={(v) => onStyle({ textColor: v })} />
          <Segmented
            value={s.align}
            onChange={(v) => onStyle({ align: v })}
            options={[
              { value: "left", label: "Gauche" },
              { value: "center", label: "Centre" },
              { value: "right", label: "Droite" },
            ]}
          />
          <ToggleRow label="Italique" checked={s.italic} onChange={(v) => onStyle({ italic: v })} />
        </PanelSection>
        <PanelSection title="Fenêtre explicative (clic)">
          <TextField
            label="Titre"
            value={el.popup?.title || ""}
            placeholder="Ex. Paris"
            onChange={(v) => onChange({ popup: { ...(el.popup || {}), title: v } })}
          />
          <TextField
            label="Texte"
            rows={3}
            value={el.popup?.text || ""}
            onChange={(v) => onChange({ popup: { ...(el.popup || {}), text: v } })}
          />
          <TextField
            label="Image (URL)"
            value={el.popup?.image || ""}
            onChange={(v) => onChange({ popup: { ...(el.popup || {}), image: v } })}
          />
        </PanelSection>
      </>
    );
  }

  if (el.type === "shape") {
    return (
      <PanelSection title="Figuré">
        <SelectField
          label="Type de figuré"
          value={el.shape}
          options={POINT_FIGURES.map((f) => ({ value: f.kind, label: f.label }))}
          onChange={(v) => onChange({ shape: v })}
        />
        <ColorField label="Couleur du symbole intérieur" value={s.textColor} onChange={(v) => onStyle({ textColor: v })} />
        <PanelSection title="Fenêtre explicative (clic)">
          <TextField
            label="Titre"
            value={el.popup?.title || ""}
            onChange={(v) => onChange({ popup: { ...(el.popup || {}), title: v } })}
          />
          <TextField
            label="Texte"
            rows={3}
            value={el.popup?.text || ""}
            onChange={(v) => onChange({ popup: { ...(el.popup || {}), text: v } })}
          />
        </PanelSection>
      </PanelSection>
    );
  }

  if (el.type === "icon") {
    return (
      <PanelSection title="Icône">
        <SelectField
          label="Symbole"
          value={el.icon}
          options={ICON_SHAPES}
          onChange={(v) => onChange({ icon: v })}
        />
      </PanelSection>
    );
  }

  if (el.type === "line") {
    return (
      <PanelSection title="Ligne et flèches">
        <ToggleRow label="Flèche au départ" checked={el.arrowStart} onChange={(v) => onChange({ arrowStart: v })} />
        <ToggleRow label="Flèche à l'arrivée" checked={el.arrowEnd} onChange={(v) => onChange({ arrowEnd: v })} />
        <SliderField label="Courbure" value={el.curve || 0} min={0} max={1} step={0.05} onChange={(v) => onChange({ curve: v })} />
        <ToggleRow label="Ligne brisée" checked={el.zigzag} onChange={(v) => onChange({ zigzag: v })} />
      </PanelSection>
    );
  }

  if (el.type === "map") {
    const map = el.map || {};
    const hidden = map.hidden || [];
    return (
      <PanelSection title="Fond de carte">
        {el.geoSource ? (
          <div className="mb-2 rounded-md border border-border bg-muted/40 p-2">
            <p className="text-[10.5px] font-semibold text-foreground">Fond historique de la bibliothèque</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
              {el.geoSource.name
                ? `Filtré sur « ${Array.isArray(el.geoSource.name) ? el.geoSource.name.join(", ") : el.geoSource.name} ». `
                : ""}
              Frontières issues de la bibliothèque historique (GPL-3.0).
            </p>
            <SmallButton
              variant="outline"
              className="mt-1.5 w-full"
              onClick={() => onChange({ geoSource: null, map: { ...map, id: "world" } })}
            >
              Revenir au fond standard
            </SmallButton>
          </div>
        ) : (
          <SelectField
            label="Fond de carte"
            value={map.id}
            options={MAPS.map((m) => ({ value: m.id, label: m.label }))}
            onChange={(v) => onChange({ map: { ...map, id: v } })}
          />
        )}
        <ToggleRow label="Afficher les frontières" checked={map.showBorders !== false} onChange={(v) => onChange({ map: { ...map, showBorders: v } })} />
        <ToggleRow label="Afficher les noms" checked={map.showNames} onChange={(v) => onChange({ map: { ...map, showNames: v } })} />
        <ColorField label="Couleur de coloriage (clic sur un territoire)" value={s.fill} onChange={(v) => onStyle({ fill: v })} />
        <ColorField label="Couleur des territoires" value={map.baseColor || "#dbe6f2"} onChange={(v) => onChange({ map: { ...map, baseColor: v } })} />
        <ColorField label="Couleur des frontières" value={map.borderColor || "#7f95b3"} onChange={(v) => onChange({ map: { ...map, borderColor: v } })} />
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Clic sur un territoire
          </p>
          <Segmented
            value={territoryMode}
            options={[
              { value: "paint", label: "Colorier" },
              { value: "hide", label: "Supprimer" },
            ]}
            onChange={(v) => onTerritoryModeChange?.(v)}
          />
        </div>
        <div className="rounded-md bg-primary/5 p-2 text-[10px] leading-relaxed text-primary">
          {territoryMode === "hide"
            ? "Cliquez sur un pays pour le retirer du fond de carte : seul ce territoire disparaît. « Tout réafficher » le remet."
            : "Cliquez sur un territoire pour le colorier avec la couleur de remplissage. Alt+clic retire la couleur."}
        </div>
        <SmallButton
          variant="outline"
          onClick={() => onChange({ map: { ...map, fills: {}, hidden: [] } })}
          className="w-full"
        >
          Effacer toutes les couleurs
        </SmallButton>
        <p className="text-[10px] text-muted-foreground">
          {Object.keys(map.fills || {}).length} territoire(s) colorié(s)
        </p>
        {hidden.length ? (
          <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-2 py-1.5">
            <span className="text-[10.5px] text-muted-foreground">{hidden.length} territoire(s) supprimé(s)</span>
            <SmallButton variant="outline" onClick={() => onChange({ map: { ...map, hidden: [] } })}>
              Tout réafficher
            </SmallButton>
          </div>
        ) : null}
      </PanelSection>
    );
  }

  if (el.type === "image") {
    return (
      <PanelSection title="Image">
        <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border py-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted">
          <Upload className="h-3.5 w-3.5" />
          Remplacer l'image
          <input
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              try {
                const res = await base44.integrations.Core.UploadPrivateFile({ file });
                onChange({ fileUri: res.file_uri, src: "" });
                toast.success("Image importée");
              } catch {
                toast.error("Import impossible");
              }
            }}
          />
        </label>
        <SelectField
          label="Cadrage"
          value={el.fit || "cover"}
          options={[
            { value: "cover", label: "Remplir le cadre" },
            { value: "contain", label: "Contenir l'image" },
          ]}
          onChange={(v) => onChange({ fit: v })}
        />
      </PanelSection>
    );
  }

  if (el.type === "chart") {
    const chart = el.chart;
    return (
      <PanelSection title="Graphique">
        <SelectField
          label="Type"
          value={chart.kind}
          options={[
            { value: "bar", label: "Barres" },
            { value: "line", label: "Courbes" },
            { value: "pie", label: "Secteurs" },
            { value: "scatter", label: "Nuage de points" },
          ]}
          onChange={(v) => onChange({ chart: { ...chart, kind: v } })}
        />
        <TextField label="Titre" value={chart.title} onChange={(v) => onChange({ chart: { ...chart, title: v } })} />
        <div className="grid grid-cols-2 gap-2">
          <TextField label="Axe X" value={chart.xLabel} onChange={(v) => onChange({ chart: { ...chart, xLabel: v } })} />
          <TextField label="Axe Y" value={chart.yLabel} onChange={(v) => onChange({ chart: { ...chart, yLabel: v } })} />
        </div>
        <ColorField label="Couleur" value={chart.color} onChange={(v) => onChange({ chart: { ...chart, color: v } })} />
        <Row label="Données">
          <div className="space-y-1">
            {chart.data.map((d, i) => (
              <div key={i} className="flex items-center gap-1">
                <input
                  value={d.label}
                  onChange={(e) => {
                    const data = chart.data.map((item, idx) => (idx === i ? { ...item, label: e.target.value } : item));
                    onChange({ chart: { ...chart, data } });
                  }}
                  className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-1 text-[11px]"
                  placeholder="Étiquette"
                />
                <input
                  type="number"
                  value={d.value}
                  onChange={(e) => {
                    const data = chart.data.map((item, idx) => (idx === i ? { ...item, value: Number(e.target.value) } : item));
                    onChange({ chart: { ...chart, data } });
                  }}
                  className="w-16 rounded border border-border bg-background px-1.5 py-1 text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => onChange({ chart: { ...chart, data: chart.data.filter((_, idx) => idx !== i) } })}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            <SmallButton
              icon={Plus}
              variant="outline"
              onClick={() => onChange({ chart: { ...chart, data: [...chart.data, { label: "Nouveau", value: 10 }] } })}
              className="w-full"
            >
              Ajouter une valeur
            </SmallButton>
          </div>
        </Row>
      </PanelSection>
    );
  }

  if (el.type === "legend") {
    const legend = el.legend;
    return (
      <PanelSection title="Légende">
        <TextField label="Titre" value={legend.title} onChange={(v) => onChange({ legend: { ...legend, title: v } })} />
        <Row label="Éléments">
          <div className="space-y-1">
            {legend.items.map((item, i) => (
              <div key={item.id} className="flex items-center gap-1">
                <input
                  type="color"
                  value={item.color}
                  onChange={(e) => {
                    const items = legend.items.map((it, idx) => (idx === i ? { ...it, color: e.target.value } : it));
                    onChange({ legend: { ...legend, items } });
                  }}
                  className="h-6 w-6 shrink-0 cursor-pointer rounded border border-border bg-transparent"
                />
                <input
                  value={item.label}
                  onChange={(e) => {
                    const items = legend.items.map((it, idx) => (idx === i ? { ...it, label: e.target.value } : it));
                    onChange({ legend: { ...legend, items } });
                  }}
                  className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-1 text-[11px]"
                />
                <select
                  value={item.shape}
                  onChange={(e) => {
                    const items = legend.items.map((it, idx) => (idx === i ? { ...it, shape: e.target.value } : it));
                    onChange({ legend: { ...legend, items } });
                  }}
                  className="w-14 rounded border border-border bg-background px-1 py-1 text-[10px]"
                >
                  <option value="square">Carré</option>
                  <option value="circle">Cercle</option>
                  <option value="ring">Cercle vide</option>
                  <option value="triangle">Triangle</option>
                  <option value="line">Ligne</option>
                  <option value="dash">Tirets</option>
                  <option value="arrow">Flèche</option>
                  <option value="hatch">Hachures</option>
                </select>
                <button
                  type="button"
                  onClick={() => onChange({ legend: { ...legend, items: legend.items.filter((_, idx) => idx !== i) } })}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            <SmallButton
              icon={Plus}
              variant="outline"
              onClick={() =>
                onChange({
                  legend: {
                    ...legend,
                    items: [...legend.items, { id: uid(), label: "Nouvel élément", shape: "square", color: "#1d4ed8" }],
                  },
                })
              }
              className="w-full"
            >
              Ajouter
            </SmallButton>
          </div>
        </Row>
      </PanelSection>
    );
  }

  if (el.type === "table") {
    const table = el.table;
    const cols = Math.max(1, ...table.rows.map((r) => r.length));
    return (
      <PanelSection title="Tableau">
        <ToggleRow label="Première ligne d'en-tête" checked={table.header} onChange={(v) => onChange({ table: { ...table, header: v } })} />
        <div className="space-y-1 overflow-x-auto">
          {table.rows.map((row, ri) => (
            <div key={ri} className="flex items-center gap-1">
              {Array.from({ length: cols }).map((_, ci) => (
                <input
                  key={ci}
                  value={row[ci] ?? ""}
                  onChange={(e) => {
                    const rows = table.rows.map((r, idx) => {
                      if (idx !== ri) return r;
                      const copy = [...r];
                      copy[ci] = e.target.value;
                      return copy;
                    });
                    onChange({ table: { ...table, rows } });
                  }}
                  className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-1 text-[11px]"
                />
              ))}
              <button
                type="button"
                onClick={() => onChange({ table: { ...table, rows: table.rows.filter((_, idx) => idx !== ri) } })}
                className="rounded p-1 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-1">
          <SmallButton
            icon={Plus}
            variant="outline"
            className="flex-1"
            onClick={() => onChange({ table: { ...table, rows: [...table.rows, Array.from({ length: cols }, () => "")] } })}
          >
            Ligne
          </SmallButton>
          <SmallButton
            icon={Plus}
            variant="outline"
            className="flex-1"
            onClick={() => onChange({ table: { ...table, rows: table.rows.map((r) => [...r, ""]) } })}
          >
            Colonne
          </SmallButton>
        </div>
      </PanelSection>
    );
  }

  if (el.type === "timeline") {
    const timeline = el.timeline;
    return (
      <PanelSection title="Frise chronologique">
        <TextField label="Titre" value={timeline.title} onChange={(v) => onChange({ timeline: { ...timeline, title: v } })} />
        <div className="space-y-1">
          {timeline.events.map((ev, i) => (
            <div key={ev.id} className="flex items-center gap-1">
              <input
                value={ev.year}
                onChange={(e) => {
                  const events = timeline.events.map((it, idx) => (idx === i ? { ...it, year: e.target.value } : it));
                  onChange({ timeline: { ...timeline, events } });
                }}
                className="w-14 rounded border border-border bg-background px-1.5 py-1 text-[11px] font-semibold"
              />
              <input
                value={ev.label}
                onChange={(e) => {
                  const events = timeline.events.map((it, idx) => (idx === i ? { ...it, label: e.target.value } : it));
                  onChange({ timeline: { ...timeline, events } });
                }}
                className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-1 text-[11px]"
              />
              <button
                type="button"
                onClick={() => onChange({ timeline: { ...timeline, events: timeline.events.filter((_, idx) => idx !== i) } })}
                className="rounded p-1 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
          <SmallButton
            icon={Plus}
            variant="outline"
            className="w-full"
            onClick={() =>
              onChange({
                timeline: { ...timeline, events: [...timeline.events, { id: uid(), year: "2024", label: "Nouvel événement" }] },
              })
            }
          >
            Ajouter un repère
          </SmallButton>
        </div>
      </PanelSection>
    );
  }

  if (el.type === "button") {
    return (
      <PanelSection title="Bouton">
        <TextField label="Texte" value={el.text} onChange={(v) => onChange({ text: v })} />
        <SelectField
          label="Forme"
          value={el.shape || "rect"}
          options={[
            { value: "rect", label: "Rectangle arrondi" },
            { value: "pill", label: "Pilule" },
          ]}
          onChange={(v) => onChange({ shape: v })}
        />
        <ColorField label="Couleur du texte" value={s.textColor} onChange={(v) => onStyle({ textColor: v })} />
        <NumberField label="Taille du texte" value={s.fontSize} min={8} onChange={(v) => onStyle({ fontSize: v })} />
      </PanelSection>
    );
  }

  return null;
}