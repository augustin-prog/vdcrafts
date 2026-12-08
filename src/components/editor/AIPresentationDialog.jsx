import { useState } from "react";
import { Loader2, WandSparkles, X, Sparkles, CheckCircle2 } from "lucide-react";

const styles = [
  { value: "professional", label: "Professionnel", detail: "Sobre, structuré et crédible" },
  { value: "modern", label: "Moderne", detail: "Graphique, dynamique et actuel" },
  { value: "playful", label: "Ludique", detail: "Coloré, vivant et accessible" },
  { value: "minimal", label: "Minimaliste", detail: "Épuré, aéré et très lisible" },
  { value: "academic", label: "Pédagogique", detail: "Clair, hiérarchisé et adapté aux cours" },
];

export default function AIPresentationDialog({ open, loading, onClose, onApply }) {
  const [style, setStyle] = useState("professional");
  const [instructions, setInstructions] = useState("");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="ai-format-title" className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><WandSparkles className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 id="ai-format-title" className="text-lg font-extrabold text-foreground">Mise en forme complète par IA</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">L'IA repense toutes les diapositives : disposition, alignements, tailles, couleurs, typographies et cohérence visuelle.</p>
          </div>
          <button type="button" onClick={onClose} disabled={loading} aria-label="Fermer" className="rounded-lg p-2 text-muted-foreground hover:bg-muted disabled:opacity-40"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-xs font-bold text-foreground">Choisissez une direction artistique</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {styles.map((item) => (
              <button key={item.value} type="button" onClick={() => setStyle(item.value)} aria-pressed={style === item.value} className={\`rounded-xl border p-3 text-left transition \${style === item.value ? "border-primary bg-primary/5 ring-2 ring-primary/15" : "border-border hover:bg-muted/60"}\`}>
                <span className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">{item.label}{style === item.value ? <CheckCircle2 className="h-4 w-4 text-primary" /> : null}</span>
                <span className="mt-1 block text-[11px] text-muted-foreground">{item.detail}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="mt-5 block">
          <span className="text-xs font-bold text-foreground">Consignes supplémentaires <span className="font-normal text-muted-foreground">(facultatif)</span></span>
          <textarea value={instructions} onChange={(event) => setInstructions(event.target.value)} maxLength={800} rows={3} placeholder="Ex. : garde les couleurs bleu et orange, donne un style adapté à des élèves de collège…" className="mt-2 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15" />
          <span className="mt-1 block text-right text-[10px] text-muted-foreground">{instructions.length}/800</span>
        </label>

        <div className="mt-4 rounded-xl bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Vos contenus sont préservés.</strong> L'IA ne réécrit pas les textes et ne supprime pas les éléments. Elle travaille sur l'ensemble des pages. Les objets verrouillés restent inchangés. Le résultat pourra être annulé avec Ctrl+Z.
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={loading} className="h-10 rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40">Annuler</button>
          <button type="button" onClick={() => onApply({ style, instructions })} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> L'IA met en page…</> : <><Sparkles className="h-4 w-4" /> Refaire toute la mise en forme</>}
          </button>
        </div>
      </section>
    </div>
  );
}
