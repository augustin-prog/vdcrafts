import { READY_TEMPLATES } from "@/lib/editor/readyTemplates";
import { useLang } from "@/lib/i18n/LanguageContext";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { X, ArrowRight, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { checkProjectQuota } from "@/lib/billing-fns";
import { createProject } from "@/lib/project-fns";
import { EXAMPLE_TEMPLATE_IDS, TEMPLATES, blankDocFor, templateById } from "@/lib/editor/templates";
import { PAGE_PRESETS } from "@/lib/editor/constants";
import { Segmented } from "@/components/editor/controls";
import { buildHistoricalDoc, buildImportedMapDoc } from "@/lib/editor/historicalDoc";
import { historicalTitle } from "@/lib/editor/historicalMaps";
import { readFileAsText } from "@/lib/editor/exporters";
import HistoricalMapPanel from "./HistoricalMapPanel";
import MapPicker from "./MapPicker";

const CATEGORIES = ["Prêts à personnaliser", "Tous", "Essentiel", "Cartes", "Croquis", "Schémas", "Interactif"];

// Conversion vers les pixels du canevas (96 ppp).
const UNIT_FACTORS = { px: 1, cm: 37.7953, mm: 3.77953, in: 96 };
const UNITS = [
  { id: "px", label: "px" },
  { id: "cm", label: "cm" },
  { id: "mm", label: "mm" },
  { id: "in", label: "pouces" },
];

const inputClass =
  "h-9 w-full rounded-md border border-border bg-background px-2.5 text-[12px] text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

export default function NewProjectDialog({ open, onClose, onCreated, initialTemplate, projects = [], folders = [], onQuotaReached }) {
  const {lang} = useLang();
  const checkQuota = useServerFn(checkProjectQuota);
  const createProjectFn = useServerFn(createProject);
  const [category, setCategory] = useState("Tous");
  const [templateId, setTemplateId] = useState("blank");
  const [busy, setBusy] = useState(false);
  const [quotaNotice, setQuotaNotice] = useState(null);
  useEffect(() => { if (!open) setQuotaNotice(null); }, [open]);
  const [hist, setHist] = useState({ year: "", periodId: "", zoneId: "world", name: "" });
  const [histPick, setHistPick] = useState(null);
  const [withExample, setWithExample] = useState(false);
  const [form, setForm] = useState({
    title: "",
    subject: "",
    level: "",
    chapter: "",
    folder: "",
    preset: "wide",
    orientation: "landscape",
    unit: "px",
    customW: 1600,
    customH: 900,
    mapId: "",
  });

  // Modèle présélectionné depuis la page Modèles (?template=...).
  useEffect(() => {
    if (!open || !initialTemplate) return;
    const found = templateById(initialTemplate);
    if (!found) return;
    setTemplateId(found.id);
    setWithExample(false);
    setCategory(found.category);
  }, [open, initialTemplate]);

  if (!open) return null;

  const suggestions = key => [...new Set((key === "folder" ? [...folders, ...projects.map(p=>p.folder)] : projects.map(p=>p[key])).filter(v=>typeof v==="string"&&v.trim()))].sort((a,b)=>a.localeCompare(b,"fr"));
  const template = templateById(templateId);
  const filtered = category === "Prêts à personnaliser" ? READY_TEMPLATES : TEMPLATES.filter((t) => category === "Tous" || t.category === category);

  const toPx = (value, fallback) => {
    const parsed = Number(String(value).replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
    return Math.min(5000, Math.max(200, Math.round(parsed)));
  };

  // Taille de page : préréglage ou format libre (largeur, hauteur, unité),
  // puis orientation paysage / portrait.
  const pageSize = () => {
    if(template.ready) return {width:1280,height:720};
    const portrait = form.orientation === "portrait";
    let w;
    let h;
    if (form.preset === "custom") {
      const factor = UNIT_FACTORS[form.unit] || 1;
      w = toPx(Number(form.customW) * factor, 1600);
      h = toPx(Number(form.customH) * factor, 900);
    } else {
      const preset = PAGE_PRESETS.find((p) => p.id === form.preset) || PAGE_PRESETS[0];
      w = preset.width;
      h = preset.height;
    }
    return {
      width: portrait ? Math.min(w, h) : Math.max(w, h),
      height: portrait ? Math.max(w, h) : Math.min(w, h),
    };
  };

  const save = async (doc, title, cover, overrides = {}) => {
    // Message immédiat pour l'utilisateur ; le serveur revalide et décide.
    const quota = await checkQuota();
    if (quota?.allowed === false) {
      setQuotaNotice(quota);
      onQuotaReached?.();
      return;
    }
    if (quota?.allowed !== true) throw new Error("Impossible de vérifier le quota. Réessayez.");
    setQuotaNotice(null);
    const created = await createProjectFn({
      data: {
        title,
        description: overrides.description || template.description,
        subject: form.subject.trim() || overrides.subject || template.subject,
        level: form.level.trim(),
        chapter: form.chapter.trim(),
        folder: form.folder.trim(),
        content: doc,
        page_count: doc.pages.length,
        cover_color: cover,
        allow_copy: true,
      },
    });
    toast.success("Support créé");
    onCreated(created);
  };

  const create = async () => {
    setBusy(true);
    try {
      const { width, height } = pageSize();
      let doc;
      let title;
      if (templateId === "history") {
        if (!histPick) throw new Error("Choisissez une carte historique dans la liste");
        const histTitle =
          form.title.trim() || historicalTitle({ year: histPick.year, zoneId: hist.zoneId, name: hist.name });
        doc = buildHistoricalDoc({
          year: histPick.year,
          file: histPick.file,
          zoneId: hist.zoneId,
          name: hist.name,
          title: histTitle,
          width,
          height,
        });
        title = histTitle;
      } else {
        // Aucun élément n'est préinstallé : le support naît vierge, sauf carte
        // explicitement choisie. L'exemple reste une option cochée à la main.
        doc =
          template.ready || (withExample && EXAMPLE_TEMPLATE_IDS.includes(templateId))
            ? template.build({lang})
            : blankDocFor(templateId, { mapId: form.mapId, width, height });
        title = form.title.trim() || (lang==="en" && template.titleEn ? template.titleEn : template.title);
      }
      doc.settings = {
        ...doc.settings,
        width,
        height,
        orientation: template.ready ? "landscape" : form.orientation,
        unit: template.ready ? "px" : form.preset === "custom" ? form.unit : "px",
      };
      await save(doc, title, template.cover);
    } catch (err) {
      toast.error(err?.message || "La création a échoué");
    } finally {
      setBusy(false);
    }
  };

  // Import d'une carte personnelle : elle reste la propriété de l'utilisateur,
  // enregistrée dans son support comme les fonds importés depuis l'éditeur.
  const importOwnMap = async (file) => {
    setBusy(true);
    try {
      if (file.size > 2 * 1024 * 1024) {
        throw new Error("Fichier trop volumineux (2 Mo maximum) : simplifiez le GeoJSON puis réessayez");
      }
      const geojson = JSON.parse(await readFileAsText(file));
      if (!Array.isArray(geojson.features) || !geojson.features.length) {
        throw new Error("Ce fichier ne contient aucune entité cartographique");
      }
      const { width, height } = pageSize();
      const title = form.title.trim() || file.name.replace(/\.(geojson|json)$/i, "");
      const doc = buildImportedMapDoc({ geojson, title, width, height });
      doc.settings = { ...doc.settings, width, height, orientation: form.orientation };
      await save(doc, title, "#0e9f8a", { description: "Carte importée", subject: "Géographie" });
    } catch (err) {
      toast.error(err?.message || "Import impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-3 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div
        className="animate-ui-pop flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-float"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
          <div>
            <h2 className="text-[14px] font-bold tracking-tight text-foreground">Créer un support</h2>
            <p className="text-[11.5px] text-muted-foreground">
              Choisissez une base vierge ou un modèle prêt à personnaliser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 overflow-hidden md:grid-cols-[1.35fr_1fr]">
          <div className="thin-scrollbar min-h-0 overflow-y-auto border-b border-border p-4 md:border-b-0 md:border-r">
            <div className="mb-3 flex flex-wrap gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    category === c
                      ? "bg-brand text-brand-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {filtered.map((t) => {
                const active = templateId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTemplateId(t.id);
                      setWithExample(false);
                      if (t.id !== "history") setHistPick(null);
                    }}
                    className={`group relative overflow-hidden rounded-lg border p-2.5 text-left transition-all ${
                      active
                        ? "border-primary bg-accent shadow-card"
                        : "border-border bg-background hover:border-primary/30 hover:bg-muted/50"
                    }`}
                  >
                    <div className="mb-2 h-1.5 w-full rounded-full" style={{ background: t.cover, opacity: active ? 1 : 0.6 }} />
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-bold text-foreground">{t.title}</span>
                      {active ? <Check className="h-3 w-3 text-primary" strokeWidth={3} /> : null}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{t.description}</p>
                    <span className="mt-2 inline-block rounded bg-card px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground ring-1 ring-border">
                      {t.category}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="thin-scrollbar min-h-0 overflow-y-auto p-4">
            {templateId === "history" ? (
              <div className="mb-3">
                <HistoricalMapPanel
                  criteria={hist}
                  onCriteriaChange={(patch) => setHist((h) => ({ ...h, ...patch }))}
                  selection={histPick}
                  onSelect={setHistPick}
                  onImportFile={importOwnMap}
                />
              </div>
            ) : null}
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Informations</p>
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Nom du support</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={template.title}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Matière</label>
                  <input
                    value={form.subject}
                    list={"new-project-subject"}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Géographie"
                    className={inputClass}
                  />
                  <datalist id="new-project-subject">{suggestions("subject").map(v=><option key={v} value={v}/>)}</datalist>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Classe</label>
                  <input
                    value={form.level}
                    list={"new-project-level"}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    placeholder="5e"
                    className={inputClass}
                  />
                  <datalist id="new-project-level">{suggestions("level").map(v=><option key={v} value={v}/>)}</datalist>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Chapitre</label>
                  <input
                    value={form.chapter}
                    list={"new-project-chapter"}
                    onChange={(e) => setForm({ ...form, chapter: e.target.value })}
                    placeholder="Thème 1"
                    className={inputClass}
                  />
                  <datalist id="new-project-chapter">{suggestions("chapter").map(v=><option key={v} value={v}/>)}</datalist>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Dossier</label>
                  <input
                    value={form.folder}
                    list={"new-project-folder"}
                    onChange={(e) => setForm({ ...form, folder: e.target.value })}
                    placeholder="Mon dossier"
                    className={inputClass}
                  />
                  <datalist id="new-project-folder">{suggestions("folder").map(v=><option key={v} value={v}/>)}</datalist>
                </div>
              </div>

              <div className="pt-1">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Format de page</p>
                {template.ready ? <p className="text-xs text-muted-foreground">Modèle prérempli : format initial 1280 × 720, paysage. Modifiable ensuite dans l’éditeur.</p> : <>
                <select
                  value={form.preset}
                  onChange={(e) => {const preset=PAGE_PRESETS.find(p=>p.id===e.target.value);setForm({...form,preset:e.target.value,orientation:preset?(preset.width<preset.height?"portrait":"landscape"):form.orientation});}}
                  className={inputClass}
                >
                  {PAGE_PRESETS.filter(p=>!["a4p","a3p"].includes(p.id)).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label.replace(/^(A[34]) paysage$/, "$1")} — {p.width} × {p.height}
                    </option>
                  ))}
                  <option value="custom">Format personnalisé</option>
                </select>

                {form.preset === "custom" ? (
                  <div className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2">
                    <input
                      type="number"
                      min="1"
                      value={form.customW}
                      onChange={(e) => setForm({ ...form, customW: e.target.value })}
                      placeholder="Largeur"
                      aria-label="Largeur du support"
                      className={inputClass}
                    />
                    <input
                      type="number"
                      min="1"
                      value={form.customH}
                      onChange={(e) => setForm({ ...form, customH: e.target.value })}
                      placeholder="Hauteur"
                      aria-label="Hauteur du support"
                      className={inputClass}
                    />
                    <select
                      value={form.unit}
                      onChange={(e) => setForm({ ...form, unit: e.target.value })}
                      aria-label="Unité"
                      className={`${inputClass} w-[86px]`}
                    >
                      {UNITS.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div className="mt-2">
                  <Segmented
                    value={form.orientation}
                    onChange={(v) => setForm({ ...form, orientation: v })}
                    options={[
                      { value: "landscape", label: "Paysage" },
                      { value: "portrait", label: "Portrait" },
                    ]}
                  />
                </div>
                <p className="mt-1.5 text-[10.5px] text-muted-foreground">
                  Page finale : {pageSize().width} × {pageSize().height} px
                </p>

                </>}
                {templateId === "interactive" ? (
                  <div className="mt-2.5">
                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Fond de carte</label>
                    <MapPicker
                      value={form.mapId}
                      onChange={(mapId) => setForm({ ...form, mapId })}
                      onHistorical={() => {
                        setTemplateId("history");
                        setHistPick(null);
                      }}
                      onImportFile={importOwnMap}
                    />
                  </div>
                ) : null}

                {EXAMPLE_TEMPLATE_IDS.includes(templateId) ? (
                  <label className="mt-2.5 flex cursor-pointer items-start gap-2 rounded-md border border-dashed border-border p-2 transition-colors hover:bg-muted/50">
                    <input
                      type="checkbox"
                      checked={withExample}
                      onChange={(e) => setWithExample(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                    />
                    <span>
                      <span className="block text-[11px] font-semibold text-foreground">Charger un exemple (facultatif)</span>
                      <span className="block text-[10px] leading-snug text-muted-foreground">
                        Sans cette option, le support s'ouvre entièrement vide.
                      </span>
                    </span>
                  </label>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {quotaNotice ? <div role="alert" className="mx-4 my-2 shrink-0 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-foreground">
          <p className="font-bold text-destructive">Limite de supports atteinte — {quotaNotice.used} / {quotaNotice.limit}</p>
          <p className="mt-1">Fermez cette fenêtre et placez un support dans la corbeille pour libérer une place. Vos supports restent accessibles et exportables.</p>
        </div> : null}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-4 py-3">
          <p className="text-xs text-muted-foreground">
            {templateId==="history"&&!histPick?"Choisissez une carte historique pour continuer. ":""}Modèle : <span className="font-semibold text-foreground">{template.title}</span>
          </p>
          <div className="flex w-full justify-end gap-2 sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-md border border-border px-3 text-[12px] font-semibold transition-colors hover:bg-muted"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={create}
              disabled={busy || (templateId === "history" && !histPick)}
              className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {busy?"Création en cours…":"Créer et ouvrir"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}