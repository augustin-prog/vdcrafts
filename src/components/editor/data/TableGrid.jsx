import { useId, useRef, useState } from "react";
import { ArrowDownAZ, ArrowUpAZ, Columns3, Merge, Rows3, Split, Trash2, Upload, Minus, Plus, PaintBucket, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { parseMatrix } from "@/lib/editor/dataModel";
import { readFileAsText } from "@/lib/editor/exporters";
import {
  addColumn,
  addRow,
  cellKey,
  cellFontSize,
  setCellFontSize,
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

export default function TableGrid({ table: raw, onChange, defaultFontSize = 14, L = (fr) => fr }) {
  const table = ensureTable(raw);
  const cols = tableCols(table);
  const [selection, setSelected] = useState({ r: 0, c: 0 });
  const fileRef = useRef(null);
  const sizeId = useId();
  const { origin, covered } = mergeMap(table);
  const position = {r:Math.max(0,Math.min(table.rows.length-1,selection.r)),c:Math.max(0,Math.min(cols-1,selection.c))};
  const merged = covered.get(cellKey(position.r,position.c));
  const selected = merged ? {r:merged.r,c:merged.c} : position;
  const selectedKey = cellKey(selected.r,selected.c);
  const size = cellFontSize(table,selected.r,selected.c,defaultFontSize);
  const fill = table.cellFills[selectedKey];
  const setFill = value => {
    const next = {...table.cellFills};
    if(value===null) delete next[selectedKey]; else next[selectedKey]=value;
    onChange({...table,cellFills:next});
  };
  const setSize = value => onChange(setCellFontSize(table,selected.r,selected.c,value));
  const quickColors = ["#ffffff","#dbeafe","#dcfce7","#fef3c7","#fee2e2","#f3e8ff","#cffafe","#e5e7eb"];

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
    <div className="space-y-3">
      <p className="text-[11px] leading-relaxed text-muted-foreground">{L("Cliquez sur une case ci-dessous. Les réglages de couleur et de taille s’appliquent uniquement à cette case.","Click a cell below. Color and size settings apply only to that cell.")}</p>
      <div className="rounded-lg border border-primary/40 bg-primary/5 p-2.5 space-y-3">
        <p className="text-[11px] font-bold text-primary" aria-live="polite">{L("Cellule sélectionnée","Selected cell")} · {L("Ligne","Row")} {selected.r+1}, {L("colonne","column")} {selected.c+1}</p>
        <div>
          <div className="flex items-center justify-between gap-2"><label htmlFor={sizeId} className="text-xs font-semibold">{L("Taille du texte","Font size")}</label><button type="button" onClick={()=>setSize(null)} className="text-[10px] text-primary hover:underline">{L("Par défaut","Default")}</button></div>
          <div className="mt-1 flex items-center gap-1">
            <button type="button" aria-label={L("Diminuer la taille","Decrease size")} onClick={()=>setSize(size-1)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border bg-background"><Minus className="h-4 w-4"/></button>
            <input id={sizeId} key={selectedKey+":"+size} type="number" min={6} max={72} step={1} defaultValue={Math.round(size*10)/10} onBlur={event=>{const value=event.target.value.trim();if(value&&Number.isFinite(Number(value))&&Number(value)!==size)setSize(Number(value));else event.target.value=String(Math.round(size*10)/10);}} onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();event.currentTarget.blur();}}} className="h-8 min-w-0 flex-1 rounded border border-border bg-background px-2 text-sm tabular-nums"/>
            <button type="button" aria-label={L("Augmenter la taille","Increase size")} onClick={()=>setSize(size+1)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border bg-background"><Plus className="h-4 w-4"/></button>
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between gap-1"><span className="flex items-center gap-1 text-xs font-semibold"><PaintBucket className="h-3.5 w-3.5"/>{L("Couleur de la case","Cell color")}</span><button type="button" onClick={()=>setFill(null)} className="flex items-center gap-1 text-[10px] text-primary hover:underline"><RotateCcw className="h-3 w-3"/>{L("Par défaut","Default")}</button></div>
          <div className="mt-2 grid grid-cols-8 gap-1">
            {quickColors.map(color=><button type="button" key={color} title={color} aria-label={L("Appliquer","Apply")+" "+color} aria-pressed={fill===color} onClick={()=>setFill(color)} style={{background:color}} className={cn("h-6 rounded border border-slate-400/50",fill===color&&"ring-2 ring-primary ring-offset-1")}/>)}
          </div>
          <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-md border border-border bg-background p-1.5 text-[11px] font-medium">
            <input type="color" aria-label={L("Choisir une couleur personnalisée pour la cellule","Choose custom cell color")} value={/^#[0-9a-f]{6}$/i.test(fill||"")?fill:"#ffffff"} onChange={event=>setFill(event.target.value)} className="h-8 w-9 shrink-0 cursor-pointer rounded border border-border bg-transparent"/>
            <span>{L("Choisir une autre couleur","Choose another color")}</span>
          </label>
        </div>
      </div>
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
                  const previewSize = Math.max(10,Math.min(24,cellFontSize(table,ri,ci,defaultFontSize)));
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
                        onClick={() => setSelected({ r: ri, c: ci })}
                        style={{fontSize:previewSize,height:Math.max(28,previewSize*1.6),color:table.cellFills[key]&&/^#[0-9a-f]{6}$/i.test(table.cellFills[key])?((parseInt(table.cellFills[key].slice(1,3),16)*299+parseInt(table.cellFills[key].slice(3,5),16)*587+parseInt(table.cellFills[key].slice(5,7),16)*114)/1000<135?"#ffffff":"#111827"):undefined}}
                        onChange={(event) => onChange(setCell(table, ri, ci, event.target.value))}
                        onPaste={(event) => onPaste(event, ri, ci)}
                        className={cn(
                          "w-full min-w-[64px] border-0 bg-transparent px-1 outline-none focus:ring-1 focus:ring-inset focus:ring-primary",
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
          "La cellule sélectionnée sert aussi de point de départ pour les fusions et le tri.",
          "The selected cell is also the starting point for merging and sorting.",
        )}
      </p>
    </div>
  );
}