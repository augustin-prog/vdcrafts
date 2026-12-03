import { useRef } from "react";
import { Plus, Scale, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { SERIES_COLORS, parseMatrix, parseNumber, percentShares, redistributePercent } from "@/lib/editor/dataModel";
import { readFileAsText } from "@/lib/editor/exporters";
import { SmallButton } from "../controls";

const cellClass =
  "h-6 w-full min-w-[52px] rounded-none border-0 bg-transparent px-1 text-[10.5px] outline-none focus:bg-primary/5";

/**
 * Grille de saisie du graphique. Chaque modification est calculée à partir de
 * l'état courant de l'élément (`onData`), jamais d'une copie figée : le support
 * et ce panneau affichent donc toujours les mêmes valeurs.
 */
export default function ChartDataGrid({ categories, series, onData, percentMode = false, L = (fr) => fr }) {
  const fileRef = useRef(null);

  const setCell = (si, ci, value) =>
    onData(({ categories: cats, series: list }) => {
      const next = list.map((s, i) =>
        i === si ? { ...s, values: cats.map((_, index) => (index === ci ? value : s.values[index] ?? "")) } : s,
      );
      // Mode pourcentages : la part saisie est conservée, les autres suivent.
      if (percentMode && si === 0) {
        next[si] = { ...next[si], values: redistributePercent(next[si].values, ci, value) };
      }
      return { categories: cats, series: next };
    });

  const setCategory = (ci, value) =>
    onData(({ categories: cats, series: list }) => ({
      categories: cats.map((c, i) => (i === ci ? value : c)),
      series: list,
    }));

  const setSeriesName = (si, value) =>
    onData(({ categories: cats, series: list }) => ({
      categories: cats,
      series: list.map((s, i) => (i === si ? { ...s, name: value } : s)),
    }));

  const setSeriesColor = (si, value) =>
    onData(({ categories: cats, series: list }) => ({
      categories: cats,
      series: list.map((s, i) => (i === si ? { ...s, color: value } : s)),
    }));

  const addCategory = () =>
    onData(({ categories: cats, series: list }) => ({
      categories: [...cats, `Catégorie ${cats.length + 1}`],
      series: list,
    }));

  const removeCategory = (ci) =>
    onData(({ categories: cats, series: list }) => ({
      categories: cats.filter((_, i) => i !== ci),
      series: list.map((s) => ({ ...s, values: s.values.filter((_, i) => i !== ci) })),
    }));

  const addSeries = () =>
    onData(({ categories: cats, series: list }) => ({
      categories: cats,
      series: [
        ...list,
        {
          id: `s${list.length}`,
          name: `Série ${list.length + 1}`,
          color: SERIES_COLORS[list.length % SERIES_COLORS.length],
          values: cats.map(() => ""),
        },
      ],
    }));

  const removeSeries = (si) =>
    onData(({ categories: cats, series: list }) => ({
      categories: cats,
      series: list.filter((_, i) => i !== si),
    }));

  const equalize = () =>
    onData(({ categories: cats, series: list }) => ({
      categories: cats,
      series: list.map((s, i) => (i === 0 ? { ...s, values: percentShares(cats.map(() => 1), 1) } : s)),
    }));

  const pasteAt = (startRow, startCol, text) => {
    const matrix = parseMatrix(text);
    if (!matrix.length) return;
    onData(({ categories: cats, series: list }) => {
      const nextCategories = [...cats];
      const nextSeries = list.map((s) => ({ ...s, values: [...s.values] }));
      matrix.forEach((row, r) => {
        const rowIndex = startRow + r;
        row.forEach((cell, c) => {
          const colIndex = startCol + c;
          if (colIndex < 0) return;
          if (rowIndex < 0) {
            while (nextCategories.length <= colIndex) nextCategories.push(`Catégorie ${nextCategories.length + 1}`);
            nextCategories[colIndex] = String(cell);
            return;
          }
          while (nextSeries.length <= rowIndex) {
            nextSeries.push({
              id: `s${nextSeries.length}`,
              name: `Série ${nextSeries.length + 1}`,
              color: SERIES_COLORS[nextSeries.length % SERIES_COLORS.length],
              values: [],
            });
          }
          while (nextCategories.length <= colIndex) nextCategories.push(`Catégorie ${nextCategories.length + 1}`);
          nextSeries[rowIndex].values[colIndex] = String(cell);
        });
      });
      return { categories: nextCategories, series: nextSeries };
    });
  };

  const onPaste = (event, row, col) => {
    const text = event.clipboardData?.getData("text/plain") || "";
    if (!text.includes("\t") && !text.includes("\n") && !text.includes(";") && !text.includes(",")) return;
    event.preventDefault();
    pasteAt(row, col, text);
  };

  const importFile = async (file) => {
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const matrix = parseMatrix(text);
      if (!matrix.length) throw new Error();
      pasteAt(-1, -1, text);
      toast.success(L("Données importées", "Data imported"));
    } catch {
      toast.error(L("Fichier CSV illisible", "Unreadable CSV file"));
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="thin-scrollbar overflow-x-auto rounded-md border border-border">
        <table className="border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 border-b border-r border-border bg-muted/70 px-1 py-1 text-left font-semibold text-muted-foreground">
                {L("Série / catégorie", "Series / category")}
              </th>
              {categories.map((category, ci) => (
                <th key={ci} className="border-b border-border bg-muted/50 p-0">
                  <div className="flex items-center">
                    <input
                      value={category}
                      onChange={(event) => setCategory(ci, event.target.value)}
                      onPaste={(event) => onPaste(event, -1, ci)}
                      className={`${cellClass} font-semibold`}
                      aria-label={L("Nom de la catégorie", "Category name")}
                    />
                    <button
                      type="button"
                      onClick={() => removeCategory(ci)}
                      className="px-0.5 text-muted-foreground hover:text-destructive"
                      aria-label={L("Supprimer la catégorie", "Delete category")}
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </th>
              ))}
              <th className="border-b border-l border-border bg-muted/50 p-0">
                <button
                  type="button"
                  onClick={addCategory}
                  className="px-1 py-1 text-muted-foreground hover:text-primary"
                  aria-label={L("Ajouter une catégorie", "Add category")}
                >
                  <Plus className="h-3 w-3" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {series.map((serie, si) => (
              <tr key={serie.id || si}>
                <td className="sticky left-0 z-10 border-b border-r border-border bg-card px-1 py-0.5">
                  <div className="flex items-center gap-1">
                    <input
                      type="color"
                      value={serie.color || SERIES_COLORS[si % SERIES_COLORS.length]}
                      onChange={(event) => setSeriesColor(si, event.target.value)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded border border-border bg-transparent"
                      aria-label={L("Couleur de la série", "Series color")}
                    />
                    <input
                      value={serie.name || ""}
                      onChange={(event) => setSeriesName(si, event.target.value)}
                      placeholder={L("Série", "Series")}
                      className={`${cellClass} w-16`}
                    />
                  </div>
                </td>
                {categories.map((_, ci) => {
                  const raw = serie.values[ci] ?? "";
                  const invalid = parseNumber(raw).error;
                  return (
                    <td key={ci} className="border-b border-border p-0">
                      <input
                        value={raw}
                        onChange={(event) => setCell(si, ci, event.target.value)}
                        onPaste={(event) => onPaste(event, si, ci)}
                        inputMode={percentMode ? "decimal" : "text"}
                        className={`${cellClass} text-right tabular-nums ${invalid ? "bg-destructive/10 text-destructive" : ""}`}
                        aria-label={`${serie.name || L("Série", "Series")} · ${categories[ci]}`}
                        title={invalid ? L("Valeur non numérique", "Not a number") : undefined}
                      />
                    </td>
                  );
                })}
                <td className="border-b border-l border-border p-0">
                  <button
                    type="button"
                    onClick={() => removeSeries(si)}
                    className="px-1 py-1 text-muted-foreground hover:text-destructive"
                    aria-label={L("Supprimer la série", "Delete series")}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-1">
        {percentMode ? (
          <SmallButton icon={Scale} variant="outline" className="flex-1" onClick={equalize}>
            {L("Répartir", "Distribute")}
          </SmallButton>
        ) : null}
        <SmallButton icon={Plus} variant="outline" className="flex-1" onClick={addSeries}>
          {L("Série", "Series")}
        </SmallButton>
        <SmallButton icon={Upload} variant="outline" className="flex-1" onClick={() => fileRef.current?.click()}>
          CSV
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
        {percentMode
          ? L(
              "Saisissez un pourcentage : les autres parts sont réparties proportionnellement pour rester à 100 %.",
              "Type a percentage: the other slices are shared proportionally to stay at 100%.",
            )
          : L(
              "Collez un bloc depuis un tableur, ou importez un CSV. Virgule ou point décimal acceptés.",
              "Paste a block from a spreadsheet, or import a CSV. Comma or dot decimals are accepted.",
            )}
      </p>
    </div>
  );
}