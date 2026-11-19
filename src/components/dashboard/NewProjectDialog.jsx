import { useState } from "react";
import { X, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { TEMPLATES, templateById } from "@/lib/editor/templates";
import { PAGE_PRESETS } from "@/lib/editor/constants";
import { Segmented } from "@/components/editor/controls";

const CATEGORIES = ["Tous", "Essentiel", "Cartes", "Croquis", "Schémas", "Interactif"];

export default function NewProjectDialog({ open, onClose, onCreated }) {
  const [category, setCategory] = useState("Tous");
  const [templateId, setTemplateId] = useState("blank");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: "",
    subject: "",
    level: "",
    chapter: "",
    folder: "",
    preset: "wide",
    orientation: "landscape",
  });

  if (!open) return null;

  const template = templateById(templateId);
  const filtered = TEMPLATES.filter((t) => category === "Tous" || t.category === category);

  const create = async () => {
    setBusy(true);
    try {
      const preset = PAGE_PRESETS.find((p) => p.id === form.preset) || PAGE_PRESETS[0];
      const portrait = form.orientation === "portrait";
      const width = portrait ? Math.min(preset.width, preset.height) : Math.max(preset.width, preset.height);
      const height = portrait ? Math.max(preset.width, preset.height) : Math.min(preset.width, preset.height);
      const doc = template.build();
      doc.settings = { ...doc.settings, width, height, orientation: form.orientation };

      const created = await base44.entities.Project.create({
        title: form.title.trim() || template.title,
        description: template.description,
        subject: form.subject.trim() || template.subject,
        level: form.level.trim(),
        chapter: form.chapter.trim(),
        folder: form.folder.trim(),
        content: doc,
        page_count: doc.pages.length,
        cover_color: template.cover,
        share_mode: "none",
        allow_copy: true,
      });
      toast.success("Support créé");
      onCreated(created);
    } catch {
      toast.error("La création a échoué");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={onClose}>
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <div>
            <h2 className="text-base font-extrabold tracking-tight">Créer un support</h2>
            <p className="text-[11px] text-muted-foreground">Partez d'une page blanche ou d'un modèle entièrement modifiable.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 gap-0 overflow-hidden md:grid-cols-[1.3fr_1fr]">
          <div className="thin-scrollbar min-h-0 overflow-y-auto border-b border-border p-4 md:border-b-0 md:border-r">
            <div className="mb-3 flex flex-wrap gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                    category === c ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {filtered.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplateId(t.id)}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    templateId === t.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                  }`}
                >
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: t.cover }} />
                    <span className="text-[11px] font-bold">{t.title}</span>
                  </div>
                  <p className="text-[10px] leading-snug text-muted-foreground">{t.description}</p>
                  <span className="mt-1.5 inline-block rounded bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
                    {t.category}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="thin-scrollbar min-h-0 overflow-y-auto p-4">
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Nom du support</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={template.title}
                  className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Matière</label>
                  <input
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Géographie"
                    className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Classe</label>
                  <input
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    placeholder="5e"
                    className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Chapitre</label>
                  <input
                    value={form.chapter}
                    onChange={(e) => setForm({ ...form, chapter: e.target.value })}
                    placeholder="Thème 1"
                    className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Dossier</label>
                  <input
                    value={form.folder}
                    onChange={(e) => setForm({ ...form, folder: e.target.value })}
                    placeholder="Mon dossier"
                    className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Format</label>
                <select
                  value={form.preset}
                  onChange={(e) => setForm({ ...form, preset: e.target.value })}
                  className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
                >
                  {PAGE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} — {p.width} × {p.height}
                    </option>
                  ))}
                </select>
              </div>
              <Segmented
                value={form.orientation}
                onChange={(v) => setForm({ ...form, orientation: v })}
                options={[
                  { value: "landscape", label: "Paysage" },
                  { value: "portrait", label: "Portrait" },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
          <p className="text-[10px] text-muted-foreground">Modèle : {template.title}</p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">
              Annuler
            </button>
            <button
              type="button"
              onClick={create}
              disabled={busy}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Créer et ouvrir
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}