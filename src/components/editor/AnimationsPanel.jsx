import { useEffect, useRef, useState } from "react";
import { Pause, Play, Plus, RotateCcw, Repeat, Trash2 } from "lucide-react";
import { PanelSection, SelectField, NumberField, SmallButton, Row } from "./controls";
import { ANIMATIONS, ANIMATION_TRIGGERS, EASINGS } from "@/lib/editor/constants";
import { elementLabel, uid } from "@/lib/editor/model";
import { cn } from "@/lib/utils";
import { animationEnd } from "@/lib/editor/runtime";

const labelOf = (kind) => ANIMATIONS.find((a) => a.value === kind)?.label || kind;

export default function AnimationsPanel({ editor, onPreview }) {
  const { selectedElements, updateElements, page, setSelection } = editor;
  const el = selectedElements.length === 1 ? selectedElements[0] : null;
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const timeRef = useRef(0);

  const tracks = page.elements
    .filter((element) => (element.animations || []).length)
    .map((element) => ({ id: element.id, label: elementLabel(element), animations: element.animations }));
  const total = Math.max(
    1000,
    ...tracks.flatMap(track => track.animations.map(animationEnd)),
  );
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const previewRef = useRef(onPreview);
  previewRef.current = onPreview;

  useEffect(() => {
    timeRef.current = 0;
    setTime(0);
    setPlaying(false);
  }, [page.id]);

  const seek = (value) => {
    setPlaying(false);
    timeRef.current = value;
    setTime(value);
    previewRef.current?.({ type:"timeline", tracks:tracksRef.current, elapsed:value, paused:true });
  };
  // All tracks share one clock. CSS handles each delay once, rather than
  // firing a delayed CSS animation after waiting for its delay in JavaScript.
  useEffect(() => {
    if (!playing) return undefined;
    let offset = timeRef.current >= total ? 0 : timeRef.current;
    let started = performance.now() - offset;
    let raf = 0;
    const preview = (elapsed) => previewRef.current?.({ type:"timeline", tracks:tracksRef.current, elapsed, paused:false });
    preview(offset);
    const loop = (now) => {
      let t = now - started;
      if (t >= total) {
        if (repeat) { started = now; t = 0; preview(0); }
        else {
          timeRef.current=total;
          setTime(total);
          setPlaying(false);
          previewRef.current?.({ type:"timeline", tracks:tracksRef.current, elapsed:total, paused:true });
          return;
        }
      }
      timeRef.current=t;
      setTime(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing,total,repeat]);

  const animations = el?.animations || [];
  const setAnimations = (list) => el && updateElements([el.id], { animations: list });
  const patchAnim = (index, patch) =>
    setAnimations(animations.map((a, i) => (i === index ? { ...a, ...patch } : a)));

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <div className="thin-scrollbar max-h-[45%] w-full shrink-0 overflow-y-auto border-b border-border sm:max-h-none sm:w-56 sm:border-b-0 sm:border-r">
          {el ? (
            <>
              <PanelSection
                title={`Animations (${animations.length})`}
                action={
                  <SmallButton
                    icon={Plus}
                    onClick={() =>
                      setAnimations([
                        ...animations,
                        { id: uid(), kind: "fadeIn", duration: 800, delay: 0, repeat: 1, easing: "ease", trigger: "auto" },
                      ])
                    }
                  >
                    Ajouter
                  </SmallButton>
                }
              >
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  Effet, durée, délai et déclencheur : l'aperçu se lance immédiatement sur la zone de travail.
                </p>
              </PanelSection>
              <div className="divide-y divide-border">
                {animations.map((anim, i) => (
                  <div key={anim.id} className="space-y-1.5 px-3 py-2">
                    <div className="flex items-center gap-1">
                      <select
                        value={anim.kind}
                        onChange={(e) => patchAnim(i, { kind: e.target.value })}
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
                        onClick={() => onPreview?.(anim, el.id)}
                        className="rounded p-1 text-primary hover:bg-primary/10"
                        title="Prévisualiser"
                      >
                        <Play className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnimations(animations.filter((_, idx) => idx !== i))}
                        className="rounded p-1 text-muted-foreground hover:text-destructive"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <SelectField
                      label="Déclencheur"
                      value={anim.trigger || "auto"}
                      options={ANIMATION_TRIGGERS}
                      onChange={(v) => patchAnim(i, { trigger: v })}
                    />
                    <div className="grid grid-cols-2 gap-1">
                      <NumberField
                        label="Durée (ms)"
                        step={100}
                        min={100}
                        value={anim.duration}
                        onChange={(v) => patchAnim(i, { duration: v })}
                      />
                      <NumberField
                        label="Délai (ms)"
                        step={100}
                        min={0}
                        value={anim.delay || 0}
                        onChange={(v) => patchAnim(i, { delay: v })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <SelectField
                        label="Fluidité"
                        value={anim.easing || "ease"}
                        options={EASINGS}
                        onChange={(v) => patchAnim(i, { easing: v })}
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
                        onChange={(v) => patchAnim(i, { repeat: v === "infinite" ? "infinite" : Number(v) })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="px-4 py-6 text-center text-[11px] leading-relaxed text-muted-foreground">
              Sélectionnez un objet pour créer ses animations. La piste ci-contre montre tous les objets animés de la
              diapositive.
            </div>
          )}
        </div>

        <div className="thin-scrollbar min-w-0 flex-1 overflow-y-auto p-3">
          <Row label="Piste chronologique">
            <div className="min-w-0 rounded-md border border-border bg-muted/30 p-2">
              <div className="mb-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  className="rounded-md bg-primary p-1.5 text-primary-foreground hover:opacity-90"
                  title="Lire la séquence"
                >
                  <Play className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => seek(timeRef.current)}
                  className="rounded-md border border-border p-1.5 text-muted-foreground hover:bg-muted"
                  title="Pause"
                >
                  <Pause className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => seek(0)}
                  className="rounded-md border border-border p-1.5 text-muted-foreground hover:bg-muted"
                  title="Revenir au début"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setRepeat((v) => !v)}
                  className={cn(
                    "rounded-md border p-1.5",
                    repeat ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted",
                  )}
                  title="Répéter la séquence"
                >
                  <Repeat className="h-3 w-3" />
                </button>
                <span className="ml-auto text-[10px] font-semibold tabular-nums text-muted-foreground">
                  {(time / 1000).toFixed(1)} s / {(total / 1000).toFixed(1)} s
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={total}
                step={10}
                value={Math.min(time, total)}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Position dans la séquence"
                className="mb-2 w-full"
              />

              <div className="relative space-y-1">
                <div
                  className="pointer-events-none absolute inset-y-0 z-10 w-px bg-brand-cyan"
                  style={{ left: `${Math.min(100, (time / total) * 100)}%` }}
                />
                {tracks.map((track) => (
                  <div key={track.id} className="relative">
                    <button
                      type="button"
                      onClick={() => setSelection([track.id])}
                      className={cn(
                        "mb-0.5 block max-w-full truncate text-left text-[9.5px] font-semibold",
                        el?.id === track.id ? "text-primary" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {track.label}
                    </button>
                    <div className="relative h-5 rounded bg-background">
                      {track.animations.map((anim) => {
                        const left = Math.min(100, ((anim.delay || 0) / total) * 100);
                        const width = Math.max(4, Math.min(100 - left, ((animationEnd(anim) - (Number(anim.delay) || 0)) / total) * 100));
                        return (
                          <button
                            key={anim.id}
                            type="button"
                            onClick={() => {
                              setSelection([track.id]);
                              onPreview?.(anim, track.id);
                            }}
                            className="absolute top-0 flex h-full items-center overflow-hidden rounded bg-primary/80 px-1 text-[9px] font-semibold text-primary-foreground hover:bg-primary"
                            style={{ left: `${left}%`, width: `${width}%` }}
                            title={`${labelOf(anim.kind)} · ${anim.duration} ms · délai ${anim.delay || 0} ms`}
                          >
                            <span className="truncate">{labelOf(anim.kind)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {!tracks.length ? (
                  <p className="py-3 text-center text-[10px] text-muted-foreground">
                    Aucune animation sur cette diapositive.
                  </p>
                ) : null}
              </div>
            </div>
          </Row>
          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
            La piste place chaque animation dans le temps : cliquez sur une barre pour la prévisualiser. Les animations
            « à l'arrivée sur l'étape » partent seules en présentation, les autres attendent une interaction
            « Lancer une animation ».
          </p>
        </div>
      </div>
    </div>
  );
}