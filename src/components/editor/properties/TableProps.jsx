import { useLang } from "@/lib/i18n/LanguageContext";
import { ChartColumn } from "lucide-react";
import {
  CELL_FORMATS,
  FOOTER_OPS,
  ensureTable,
  footerRows,
  tableCols,
} from "@/lib/editor/tableModel";
import {
  ColorField,
  SelectField,
  NumberField,
  PanelSection,
  SmallButton,
  ToggleRow,
} from "../controls";
import TableGrid from "../data/TableGrid";

const ALIGNMENTS = [
  { value: "left", fr: "Gauche", en: "Left" },
  { value: "center", fr: "Centre", en: "Center" },
  { value: "right", fr: "Droite", en: "Right" },
];

export default function TableProps({ el, onChange, onCreateChart }) {
  const { tx } = useLang();
  const L = (fr, en) => tx({ fr, en });
  const table = ensureTable(el.table);
  const patch = (next) => onChange({ table: { ...table, ...next } });
  const cols = tableCols(table);
  const defaultFontSize = table.fontSize || Math.max(8, Math.min(16, (el.h || 100) / Math.max(1, table.rows.length + footerRows(table).length) * 0.4));

  const setArrayValue = (key, index, value) => {
    const list = [...(table[key] || [])];
    while (list.length < cols) list.push(key === "widths" ? 1 : key === "aligns" ? "left" : "text");
    list[index] = value;
    patch({ [key]: list });
  };

  const toggleFooter = (op) => {
    const has = table.footer.includes(op);
    patch({ footer: has ? table.footer.filter((item) => item !== op) : [...table.footer, op] });
  };

  return (
    <>
      <PanelSection title={L("Modifier les cellules", "Edit cells")}>
        <TableGrid key={el.id} table={table} onChange={(next) => onChange({ table: next })} L={L}
          defaultFontSize={defaultFontSize}/>
      </PanelSection>
      <PanelSection title={L("Style général du tableau", "Overall table style")}>
        <ToggleRow
          label={L("Première ligne d'en-tête", "Header row")}
          checked={table.header}
          onChange={(value) => patch({ header: value })}
        />
        <ToggleRow label={L("Bordures", "Borders")} checked={table.borders} onChange={(value) => patch({ borders: value })} />
        <ToggleRow
          label={L("Lignes alternées", "Striped rows")}
          checked={table.stripe}
          onChange={(value) => patch({ stripe: value })}
        />
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label={L("Taille par défaut", "Default font size")}
            value={defaultFontSize}
            min={6}
            max={48}
            onChange={(value) => patch({ fontSize: value })}
          />
          <NumberField
            label={L("Décimales", "Decimals")}
            value={table.decimals ?? 1}
            min={0}
            max={6}
            onChange={(value) => patch({ decimals: value })}
          />
        </div>
        <SelectField
          label={L("Police générale","Default font")}
          value={table.fontFamily||""}
          options={[{value:"",label:L("Par défaut","Default")},...["Arial","Georgia","Verdana","Times New Roman","Courier New","Trebuchet MS"].map(value=>({value,label:value}))]}
          onChange={value=>patch({fontFamily:value})}
        />
        <ColorField
          label={L("Fond d'en-tête", "Header fill")}
          value={table.headerFill || "#eaf2fe"}
          onChange={(value) => patch({ headerFill: value })}
        />
        <ColorField
          label={L("Couleur des bordures", "Border color")}
          value={table.borderColor || "#dbe3ee"}
          onChange={(value) => patch({ borderColor: value })}
        />
      </PanelSection>

      <PanelSection title={L("Colonnes", "Columns")}>
        <div className="space-y-1.5">
          {Array.from({ length: cols }).map((_, index) => (
            <div key={index} className="rounded-md border border-border p-1.5">
              <p className="mb-1 text-[10px] font-semibold text-muted-foreground">
                {L("Colonne", "Column")} {index + 1}
              </p>
              <div className="grid grid-cols-2 gap-1">
                <select
                  value={table.aligns[index] || "left"}
                  onChange={(event) => setArrayValue("aligns", index, event.target.value)}
                  className="h-6 rounded border border-border bg-background px-1 text-[10.5px]"
                  aria-label={L("Alignement", "Alignment")}
                >
                  {ALIGNMENTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {L(option.fr, option.en)}
                    </option>
                  ))}
                </select>
                <select
                  value={table.formats[index] || "text"}
                  onChange={(event) => setArrayValue("formats", index, event.target.value)}
                  className="h-6 rounded border border-border bg-background px-1 text-[10.5px]"
                  aria-label={L("Format", "Format")}
                >
                  {CELL_FORMATS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {L(option.fr, option.en)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-[9.5px] text-muted-foreground">{L("Largeur", "Width")}</span>
                <input
                  type="range"
                  min={0.4}
                  max={4}
                  step={0.1}
                  value={table.widths[index] || 1}
                  onChange={(event) => setArrayValue("widths", index, Number(event.target.value))}
                  className="h-1 flex-1 cursor-pointer accent-[hsl(var(--primary))]"
                  aria-label={L("Largeur de la colonne", "Column width")}
                />
              </div>
            </div>
          ))}
        </div>
      </PanelSection>

      <PanelSection title={L("Calculs", "Calculations")}>
        <div className="flex flex-wrap gap-1">
          {FOOTER_OPS.map((op) => {
            const active = table.footer.includes(op.value);
            return (
              <button
                key={op.value}
                type="button"
                onClick={() => toggleFooter(op.value)}
                aria-pressed={active}
                className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                {L(op.fr, op.en)}
              </button>
            );
          })}
        </div>
        <p className="text-[9.5px] leading-snug text-muted-foreground">
          {L(
            "Les calculs portent sur les valeurs numériques de chaque colonne.",
            "Calculations use the numeric values of each column.",
          )}
        </p>
        {onCreateChart ? (
          <SmallButton
            icon={ChartColumn}
            variant="outline"
            className="w-full"
            onClick={() => onCreateChart(table)}
          >
            {L("Créer un graphique lié", "Create a linked chart")}
          </SmallButton>
        ) : null}
      </PanelSection>


    </>
  );
}