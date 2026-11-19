import { Play, Plus, Trash2 } from "lucide-react";
import { PanelSection, SelectField, NumberField, SmallButton, Row } from "./controls";
import { ANIMATIONS, EASINGS } from "@/lib/editor/constants";
import { uid } from "@/lib/editor/model";

export default function AnimationsPanel({ editor, onPreview }) {
  const { selectedElements, updateElements } = editor;
  const el = selectedElements.length === 1 ? selectedElements[0] : null;

  if (!el) {
    return (
      <div className="flex h-full items-center justify-center px-4 text-center text-[11px] text-muted-foreground">
        Sélectionnez un élément pour créer ses animations, puis lisez la séquence.
      </div>
    );
  }

  const animations = el.animations || [];
  const setAnimations = (list) => updateElements([el.id], { animations: list });
  const maxEnd = Math.max(
    1000,
    ...animations.map((a) => (a.delay || 0) + (a.duration || 800)),
  );

  return (
    <div className="flex h-full min-h-0">
      <div className="w-56 shrink-0 overflow-y-auto border-r border-border">
        <PanelSection
          title={`Animations (${animations.length})`}
          action={
            <SmallButton
              icon={Plus}
              onClick={() =>
                setAnimations([
                  ...animations,
                  { id: uid(), kind: "fadeIn", duration: 800, delay: 0, repeat: 1, easing: "ease", trigger: "manual" },
                ])
              }
            >
              Ajouter
            </SmallButton>
          }
        >
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            Chaque animation possède sa durée et son délai : la piste ci-contre les place dans le temps.
          </p>
        </PanelSection>
        <div className="divide-y divide-border">
          {animations.map((anim, i) => (
            <div key={anim.id} className="space-y-1.5 px-3 py-2">
              <div className="flex items-center gap-1">
                <select
                  value={anim.kind}
                  onChange={(e) => setAnimations(animations.map((a, idx) => (idx === i ? { ...a, kind: e.target.value } : a)))}
                  className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-1 text-[11px] font-semibold"
                >
                  {ANIMATIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onPreview?.(anim)}
                  className="rounded p-1 text-primary hover:bg-primary/10"
                  title="Prévisualiser"
                >
                  <Play className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setAnimations(animations.filter((_, idx) => idx !== i))}
                  className="rounded p-1 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <NumberField
                  label="Durée (ms)"
                  step={100}
                  min={100}
                  value={anim.duration}
                  onChange={(v) => setAnimations(animations.map((a, idx) => (idx === i ? { ...a, duration: v } : a)))}
                />
                <NumberField
                  label="Délai (ms)"
                  step={100}
                  min={0}
                  value={anim.delay || 0}
                  onChange={(v) => setAnimations(animations.map((a, idx) => (idx === i ? { ...a, delay: v } : a)))}
                />
              </div>
              <div className="grid grid-cols-2 gap-1">
                <SelectField
                  label="Fluidité"
                  value={anim.easing || "ease"}
                  options={EASINGS}
                  onChange={(v) => setAnimations(animations.map((a, idx) => (idx === i ? { ...a, easing: v } : a)))}
                />
                <SelectField
                  label="Répétition"
                  value={String(anim.repeat ?? 1)}
                  options={[
                    { value: "1", label: "1 fois" },
                    { value: "2", label: "2 fois" },
                    { value: "3", label: "3 fois" },
                    { value: "infinite", label: "En boucle" },
                  ]}
                  onChange={(v) =>
                    setAnimations(animations.map((a, idx) => (idx === i ? { ...a, repeat: v === "infinite" ? "infinite" : Number(v) } : a)))
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="min-w-0 flex-1 overflow-x-auto p-3">
        <Row label="Piste chronologique">
          <div className="relative min-w-[320px] rounded-md border border-border bg-muted/30 p-2">
            <div className="mb-1 flex justify-between text-[9px] text-muted-foreground">
              <span>0 s</span>
              <span>{(maxEnd / 1000).toFixed(1)} s</span>
            </div>
            <div className="relative h-6 rounded bg-background">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                <div key={t} className="absolute top-0 h-full w-px bg-border" style={{ left: `${t * 100}%` }} />
              ))}
            </div>
            <div className="mt-1 space-y-1">
              {animations.map((anim) => {
                const left = ((anim.delay || 0) / maxEnd) * 100;
                const width = Math.max(3, ((anim.duration || 800) / maxEnd) * 100);
                return (
                  <div key={anim.id} className="relative h-5 rounded bg-background">
                    <div
                      className="absolute top-0 flex h-full items-center overflow-hidden rounded bg-primary/80 px-1 text-[9px] font-semibold text-primary-foreground"
                      style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }}
                      title={`${ANIMATIONS.find((a) => a.value === anim.kind)?.label} — ${anim.duration} ms`}
                    >
                      {ANIMATIONS.find((a) => a.value === anim.kind)?.label}
                    </div>
                  </div>
                );
              })}
              {!animations.length ? (
                <p className="py-3 text-center text-[10px] text-muted-foreground">
                  Ajoutez une animation pour la voir apparaître sur la piste.
                </p>
              ) : null}
            </div>
          </div>
        </Row>
        <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
          Les animations se déclenchent en mode présentation : automatiquement à l'arrivée sur l'étape, ou via une
          interaction « Lancer une animation ».
        </p>
      </div>
    </div>
  );
}