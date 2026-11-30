import { useLang } from "@/lib/i18n/LanguageContext";
import { CHART_KINDS, SERIES_COLORS, normalizeChart } from "@/lib/editor/dataModel";
import { FONTS } from "@/lib/editor/constants";
import {
  ColorField,
  NumberField,
  PanelSection,
  SelectField,
  SmallButton,
  TextField,
  ToggleRow,
} from "../controls";
import ChartDataGrid from "../data/ChartDataGrid";

export default function ChartProps({ el, onChange }) {
  const { tx } = useLang();
  const L = (fr, en) => tx({ fr, en });
  const chart = el.chart || {};
  const patch = (next) => onChange({ chart: { ...chart, ...next } });
  const { categories, series } = normalizeChart(chart);
  const kind = chart.kind || "bar";

  return (
    <>
      <PanelSection title={L("Graphique", "Chart")}>
        <SelectField
          label={L("Type de graphique", "Chart type")}
          value={kind}
          options={CHART_KINDS.map((k) => ({ value: k.value, label: L(k.fr, k.en) }))}
          onChange={(value) => patch({ kind: value })}
          hint={L(
            "Changer de type conserve les données saisies.",
            "Switching type keeps the data you entered.",
          )}
        />
        <TextField label={L("Titre", "Title")} value={chart.title || ""} onChange={(value) => patch({ title: value })} />
        <TextField
          label={L("Sous-titre", "Subtitle")}
          value={chart.subtitle || ""}
          onChange={(value) => patch({ subtitle: value })}
        />
        <div className="grid grid-cols-2 gap-2">
          <TextField label={L("Axe X", "X axis")} value={chart.xLabel || ""} onChange={(value) => patch({ xLabel: value })} />
          <TextField label={L("Axe Y", "Y axis")} value={chart.yLabel || ""} onChange={(value) => patch({ yLabel: value })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <TextField
            label={L("Unité", "Unit")}
            value={chart.unit || ""}
            placeholder="% · € · hab."
            onChange={(value) => patch({ unit: value })}
          />
          <NumberField
            label={L("Décimales", "Decimals")}
            value={chart.decimals ?? 1}
            min={0}
            max={6}
            onChange={(value) => patch({ decimals: value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <TextField
            label={L("Minimum", "Minimum")}
            value={chart.min ?? ""}
            placeholder={L("auto", "auto")}
            onChange={(value) => patch({ min: value })}
          />
          <TextField
            label={L("Maximum", "Maximum")}
            value={chart.max ?? ""}
            placeholder={L("auto", "auto")}
            onChange={(value) => patch({ max: value })}
          />
        </div>
        <NumberField
          label={L("Graduations", "Tick marks")}
          value={chart.ticks ?? 5}
          min={2}
          max={10}
          onChange={(value) => patch({ ticks: value })}
        />
        <SelectField
          label={L("Police", "Font")}
          value={chart.fontFamily || FONTS[0].value}
          options={FONTS.map((f) => ({ value: f.value, label: f.label }))}
          onChange={(value) => patch({ fontFamily: value })}
        />
        <ToggleRow
          label={L("Légende", "Legend")}
          checked={chart.legend !== false}
          onChange={(value) => patch({ legend: value })}
        />
        <ToggleRow
          label={L("Grille", "Grid")}
          checked={chart.grid !== false}
          onChange={(value) => patch({ grid: value })}
        />
        <ToggleRow
          label={L("Afficher les valeurs", "Show values")}
          checked={Boolean(chart.showValues)}
          onChange={(value) => patch({ showValues: value })}
        />
        <ToggleRow
          label={L("Partir de zéro", "Start at zero")}
          checked={chart.zero !== false}
          onChange={(value) => patch({ zero: value })}
        />
        <ToggleRow
          label={L("Apparition progressive des séries", "Series reveal")}
          checked={Boolean(chart.animate)}
          onChange={(value) => patch({ animate: value })}
        />
        {kind === "histogram" ? (
          <NumberField
            label={L("Intervalles", "Bins")}
            value={chart.bins ?? 8}
            min={2}
            max={20}
            onChange={(value) => patch({ bins: value })}
          />
        ) : null}
        {kind === "donut" ? (
          <>
            <NumberField
              label={L("Épaisseur de l'anneau", "Ring thickness")}
              value={Math.round((1 - (chart.innerRadius ?? 0.58)) * 100)}
              min={10}
              max={80}
              suffix="%"
              onChange={(value) => patch({ innerRadius: 1 - value / 100 })}
            />
            <TextField
              label={L("Texte au centre", "Center label")}
              value={chart.centerLabel || ""}
              onChange={(value) => patch({ centerLabel: value })}
            />
          </>
        ) : null}
      </PanelSection>

      <PanelSection title={L("Données", "Data")}>
        {chart.sourceTableId ? (
          <div className="rounded-md border border-brand-cyan/30 bg-brand-cyan/10 p-2">
            <p className="text-[10.5px] font-semibold text-foreground">
              {L("Lié à un tableau", "Linked to a table")}
            </p>
            <p className="mt-0.5 text-[9.5px] leading-snug text-muted-foreground">
              {L(
                "Les données suivent le tableau : toute modification s'affiche ici.",
                "Data follows the table: any change appears here.",
              )}
            </p>
            <SmallButton variant="outline" className="mt-1.5 w-full" onClick={() => patch({ sourceTableId: null })}>
              {L("Délier", "Unlink")}
            </SmallButton>
          </div>
        ) : (
          <ChartDataGrid categories={categories} series={series} onChange={patch} L={L} />
        )}
        {!chart.sourceTableId ? (
          <div className="space-y-1 pt-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {L("Couleurs des séries", "Series colors")}
            </p>
            {series.map((serie, index) => (
              <div key={serie.id || index} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[10.5px] text-foreground">
                  {serie.name || L("Série", "Series")} {index + 1}
                </span>
                <ColorField
                  compact
                  value={serie.color || SERIES_COLORS[index % SERIES_COLORS.length]}
                  onChange={(color) =>
                    patch({
                      series: series.map((item, i) => (i === index ? { ...item, color } : item)),
                    })
                  }
                />
              </div>
            ))}
          </div>
        ) : null}
      </PanelSection>
    </>
  );
}