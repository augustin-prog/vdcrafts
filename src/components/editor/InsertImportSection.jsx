import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { useImageUpload } from "@/lib/editor/useImageUpload";
import { useLang } from "@/lib/i18n/LanguageContext";
import { createElement } from "@/lib/editor/model";
import { chartFromMatrix, parseMatrix } from "@/lib/editor/dataModel";
import { readFileAsText } from "@/lib/editor/exporters";
import { checkImportSize, readImportedJSON } from "@/lib/editor/import-security";
import { IMAGE_ACCEPT, SVG_ACCEPT, prepareImageImport } from "@/lib/editor/image-import";
import { buildMapData } from "@/lib/editor/maps";

const KINDS = [
  { id: "image", fr: "Image PNG / JPEG / WebP", en: "PNG / JPEG / WebP image", accept: IMAGE_ACCEPT },
  { id: "svg", fr: "Fichier SVG", en: "SVG file", accept: SVG_ACCEPT },
  { id: "geojson", fr: "Fond de carte GeoJSON", en: "GeoJSON base map", accept: ".geojson,.json,application/json" },
  { id: "csv", fr: "Données CSV (graphique)", en: "CSV data (chart)", accept: ".csv,text/csv" },
  { id: "project", fr: "Projet VDCrafts (.json)", en: "VDCrafts project (.json)", accept: ".json,application/json" },
];

/** Importation d'images, de fonds vectoriels et de données, stockés avec le support. */
export default function InsertImportSection({ onInsert, onImportProject, localMode = false, previewMode = false }) {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);
  const upload = useImageUpload();
  const rasterEnabled=!previewMode||!!upload;
  const [kind, setKind] = useState(rasterEnabled ? "image" : "svg");
  const fileRef = useRef(null);
  const importing = useRef(false);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file) => {
    if (!file || importing.current || (!rasterEnabled && kind === "image")) return;
    importing.current = true;
    setBusy(true);
    try {
      checkImportSize(file, kind, lang);
      if (kind === "image" || kind === "svg") {
        const data = await prepareImageImport(file, {
          svg: kind === "svg", lang, local: localMode,
          upload,
        });
        onInsert([createElement("image", { ...data, name: file.name, fit: "contain", lockRatio: true })]);
        toast.success(L("Image importée", "Image imported"));
      } else if (kind === "geojson") {
        const geojson = readImportedJSON(await readFileAsText(file), "geojson");
        if (!Array.isArray(geojson.features) || !geojson.features.length) {
          throw new Error(L("Ce fichier ne contient aucun territoire", "This file contains no territory"));
        }
        // Validate geometry before it reaches the rendering component.
        const preview = buildMapData(geojson);
        if (!preview.features.length) throw new Error(L("Aucun polygone GeoJSON valide.", "No valid GeoJSON polygon."));
        const element = createElement("map", {
          mapId: "custom",
          w: 640,
          h: 400,
          name: `Carte — ${file.name.replace(/\.(geojson|json)$/i, "")}`,
          map: { showBorders: true, showNames: false },
        });
        element.customGeo = geojson;
        onInsert([element]);
        toast.success(L("Fond GeoJSON importé", "GeoJSON base map imported"));
      } else if (kind === "csv") {
        const text = await readFileAsText(file);
        const matrix = parseMatrix(text);
        if (matrix.length > 2000 || matrix.some(row => row.length > 200)) throw new Error(L("CSV trop complexe (2 000 lignes, 200 colonnes maximum).", "CSV too complex (2,000 rows, 200 columns maximum)."));
        const data = chartFromMatrix(matrix);
        if (!data) throw new Error(L("Aucune donnée détectée", "No data found"));
        const element = createElement("chart", { w: 620, h: 380 });
        element.chart = {
          ...element.chart,
          title: file.name.replace(/\.csv/i, ""),
          categories: data.categories,
          series: data.series,
        };
        onInsert([element]);
        toast.success(L("Données importées", "Data imported"));
      } else if (kind === "project") {
        const parsed = readImportedJSON(await readFileAsText(file), "project");
        const content = parsed.content || parsed;
        if (!content.pages) throw new Error(L("Fichier projet invalide", "Invalid project file"));
        onImportProject(content, parsed.title);
      }
    } catch (error) {
      toast.error(error?.message || L("Import impossible", "Import failed"));
    } finally {
      importing.current = false;
      setBusy(false);
    }
  };

  return (
    <section className="mt-3">
      <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {L("Importer", "Import")}
      </p>
      <select
        value={kind}
        disabled={busy}
        onChange={(event) => setKind(event.target.value)}
        aria-label={L("Type de fichier", "File type")}
        className="mb-1 h-7 w-full rounded-md border border-border bg-background px-1.5 text-[10.5px] text-foreground outline-none focus:border-primary"
      >
        {KINDS.filter(item=>rasterEnabled||item.id!=="image").map((item) => (
          <option key={item.id} value={item.id}>
            {L(item.fr, item.en)}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        aria-busy={busy}
        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-2 text-[10.5px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-foreground"
      >
        <Upload className="h-3.5 w-3.5" />
        {busy ? L("Import en cours…", "Importing…") : L("Choisir un fichier", "Choose a file")}
      </button>
      <input
        ref={fileRef}
        type="file"
        disabled={busy}
        className="hidden"
        accept={KINDS.find((item) => item.id === kind)?.accept}
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <p className="mt-1.5 text-[9.5px] leading-relaxed text-muted-foreground">
        {L(
          "Les territoires d’un GeoJSON restent sélectionnables. Le SVG statique est importé comme image.",
          "GeoJSON territories remain selectable. Static SVG is imported as an image.",
        )}
      </p>
    </section>
  );
}