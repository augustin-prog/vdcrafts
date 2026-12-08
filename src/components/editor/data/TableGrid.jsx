import { useRef, useState } from "react";
import { ArrowDownAZ, ArrowUpAZ, Columns3, Merge, Rows3, Split, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { parseMatrix } from "@/lib/editor/dataModel";
import { readFileAsText } from "@/lib/editor/exporters";
import {
  addColumn,
  addRow,
  cellKey,
  ensureTable,
  mergeDown,
  mergeMap,
  mergeRight,
  removeColumn,
  removeRow,
  setCell,
  sortRows,
  tableCols,
  unmerge,
} from "@/lib/editor/tableModel";
import { SmallButton } from "../controls";
import { cn } from "@/lib/utils";

export default function TableGrid({ table: raw, onChange, L = (fr) => fr }) {
  const table = ensureTable(raw);
  const cols = tableCols(table);
  const [selected, setSelected] = useState({ r: 0, c: 0 });
  const fileRef = useRef(null);
  const { origin, covered } = mergeMap(table);

  const pasteAt = (row, col, text) => {
    const matrix = parseMatrix(text);
    if (!matrix.length) return;
    let next = { ...table, rows: table.rows.map((r) => [...r]) };
    matrix.forEach((line, r) => {
      line.forEach((cell, c) => {
        next = setCell(next, row + r, col + c, String(cell));
      });
    });
    onChange(next);
  };

  const onPaste = (event, row, col) => {
    const text = event.clipboardData?.getData("text/plain") || "";
    if (!text.includes("\t") && !text.includes("\n") && !text.includes(";")) return;
    event.preventDefault();
    pasteAt(row, col, text);
  };

  const importFile = async (file) => {
    if (!file) return;
    try {
      const matrix = parseMatrix(await readFileAsText(file));
      if (!matrix.length) throw new Error();
      onChange({ ...table, rows: matrix });
      toast.success(L("Tableau importé", "Table imported"));
    } catch {
      toast.error(L("Fichier CSV illisible", "Unreadable CSV file"));
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="thin-scrollbar overflow-x-auto rounded-md border border-border">
        <table className="border-collapse text-[10.5px]">
          <tbody>
            {table.rows.map((row, ri) => (
              <tr key={ri}>
                <td className="sticky left-0 z-10 w-6 border-b border-r border-border bg-muted/60 px-1 text-center text-[9px] text-muted-foreground">
                  {ri + 1}
                </td>
                {Array.from({ length: cols }).map((_, ci) => {
                  const key = cellKey(ri, ci);
                  if (covered.has(key)) return null;
                  const merge = origin.get(key);
                  const isHeader = table.header && ri === 0;
                  const active = selected.r === ri && selected.c === ci;
                  return (
                    <td
                      key={ci}
                      style={{background:table.cellFills[key] || (isHeader ? table.headerFill : undefined)}}
                      colSpan={merge?.cs || 1}
                      rowSpan={merge?.rs || 1}
                      className={cn(
                        "border-b border-border p-0",
                        active && "outline outline-2 -outline-offset-2 outline-primary",
                      )}
                    >
                      <input
                        value={row[ci] ?? ""}
                        onFocus={() => setSelected({ r: ri, c: ci })}
                        onChange={(event) => onChange(setCell(table, ri, ci, event.target.value))}
                        onPaste={(event) => onPaste(event, ri, ci)}
                        className={cn(
                          "h-6 w-full min-w-[64px] border-0 bg-transparent px-1 text-[10.5px] outline-none focus:bg-primary/5",
                          isHeader && "font-semibold",
                        )}
                        aria-label={`${L("Ligne", "Row")} ${ri + 1} · ${L("colonne", "column")} ${ci + 1}`}
                      />
                    </td>
                  );
                })}
                <td className="border-b border-l border-border p-0">
                  <button
                    type="button"
                    onClick={() => onChange(removeRow(table, ri))}
                    className="px-1 text-muted-foreground hover:text-destructive"
                    aria-label={L("Supprimer la ligne", "Delete row")}
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[9.5px] font-medium text-muted-foreground">{L("Fond de la cellule", "Cell fill")} {selected.r+1}, {selected.c+1}</span>
        <input
          type="color"
          value={table.cellFills[cellKey(selected.r, selected.c)] || "#ffffff"}
          onChange={(event) =>
            onChange({
              ...table,
              cellFills: { ...table.cellFills, [cellKey(selected.r, selected.c)]: event.target.value },
            })
          }
          className="h-6 w-6 cursor-pointer rounded border border-border bg-transparent"
          aria-label={L("Couleur de fond de la cellule", "Cell background color")}
        />
        <button
          type="button"
          onClick={() => {
            const next = { ...table.cellFills };
            delete next[cellKey(selected.r, selected.c)];
            onChange({ ...table, cellFills: next });
          }}
          className="rounded border border-border px-1.5 py-0.5 text-[9.5px] text-muted-foreground hover:bg-muted"
        >
          {L("Effacer", "Clear")}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1">
        <SmallButton icon={Rows3} variant="outline" onClick={() => onChange(addRow(table))}>
          {L("Ligne", "Row")}
        </SmallButton>
        <SmallButton icon={Columns3} variant="outline" onClick={() => onChange(addColumn(table))}>
          {L("Colonne", "Column")}
        </SmallButton>
        <SmallButton icon={Merge} variant="outline" onClick={() => onChange(mergeRight(table, selected.r, selected.c))}>
          {L("Fusionner →", "Merge →")}
        </SmallButton>
        <SmallButton icon={Merge} variant="outline" onClick={() => onChange(mergeDown(table, selected.r, selected.c))}>
          {L("Fusionner ↓", "Merge ↓")}
        </SmallButton>
        <SmallButton icon={Split} variant="outline" onClick={() => onChange(unmerge(table, selected.r, selected.c))}>
          {L("Séparer", "Split")}
        </SmallButton>
        <SmallButton
          variant="outline"
          onClick={() => onChange(removeColumn(table, selected.c))}
        >
          {L("Ôter colonne", "Remove column")}
        </SmallButton>
        <SmallButton icon={ArrowUpAZ} variant="outline" onClick={() => onChange(sortRows(table, selected.c, "asc"))}>
          {L("Trier A→Z", "Sort A→Z")}
        </SmallButton>
        <SmallButton icon={ArrowDownAZ} variant="outline" onClick={() => onChange(sortRows(table, selected.c, "desc"))}>
          {L("Trier Z→A", "Sort Z→A")}
        </SmallButton>
        <SmallButton icon={Upload} variant="outline" className="col-span-2" onClick={() => fileRef.current?.click()}>
          {L("Importer un CSV", "Import a CSV")}
        </SmallButton>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv,text/plain"
          className="hidden"
          onChange={(event) => {
            importFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      <p className="text-[9.5px] leading-snug text-muted-foreground">
        {L(
          "Cellule sélectionnée : ligne et colonne servent aux fusions, au tri et aux formats.",
          "Selected cell: row and column are used for merging, sorting and formats.",
        )}
      </p>
    </div>
  );
}