import { ArrowDown, ArrowUp, Copy, Plus, Power, Trash2, Zap } from "lucide-react";
import { PanelSection, SelectField, TextField, NumberField, ColorField, SmallButton, Segmented } from "./controls";
import { ACTIONS, TRIGGERS } from "@/lib/editor/constants";
import { elementLabel, uid } from "@/lib/editor/model";
import { cn } from "@/lib/utils";

function actionDef(type) {
  return ACTIONS.find((a) => a.value === type) || ACTIONS[0];
}

const MULTI_ACTIONS = ["show", "hide", "toggle", "setColor", "setOpacity", "move", "rotate", "setSize"];

export default function InteractionsPanel({ editor }) {
  const { selectedElements, page, updateElements } = editor;
  const el = selectedElements.length === 1 ? selectedElements[0] : null;

  if (!el) {
    return (
      <div className="px-4 py-6 text-center text-[11px] leading-relaxed text-muted-foreground">
        Sélectionnez un seul élément pour lui ajouter des interactions : afficher un flux, ouvrir une fiche,
        masquer un calque, passer à l'étape suivante.
      </div>
    );
  }

  const interactions = el.interactions || [];
  const setInteractions = (list) => updateElements([el.id], { interactions: list });

  const addInteraction = () =>
    setInteractions([
      ...interactions,
      { id: uid(), trigger: "click", actions: [{ id: uid(), type: "toggle", targets: [] }] },
    ]);

  return (
    <div>
      <PanelSection
        title={`Interactions (${interactions.length})`}
        action={<SmallButton icon={Plus} onClick={addInteraction}>Ajouter</SmallButton>}
      >
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Déclencheur, action, élément ciblé : aucune programmation nécessaire. Les interactions s'exécutent en
          présentation : lancez-la avec le bouton Présenter pour les tester.
        </p>
        {!interactions.length ? (
          <div className="rounded-md border border-dashed border-border p-3 text-center">
            <Zap className="mx-auto h-4 w-4 text-muted-foreground" />
            <p className="mt-1.5 text-[10px] text-muted-foreground">Aucune interaction pour cet élément.</p>
          </div>
        ) : null}
      </PanelSection>

      {interactions.map((interaction, index) => (
        <div
          key={interaction.id}
          className={cn("border-b border-border px-3 py-3", interaction.disabled && "bg-muted/40 opacity-70")}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Interaction {index + 1}</span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() =>
                  setInteractions(
                    interactions.map((it, i) => (i === index ? { ...it, disabled: !it.disabled } : it)),
                  )
                }
                className={cn(
                  "rounded p-1 hover:bg-muted",
                  interaction.disabled ? "text-muted-foreground" : "text-brand-green",
                )}
                title={interaction.disabled ? "Réactiver" : "Désactiver"}
              >
                <Power className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const copy = { ...interaction, id: uid(), actions: interaction.actions.map((a) => ({ ...a, id: uid() })) };
                  const list = [...interactions];
                  list.splice(index + 1, 0, copy);
                  setInteractions(list);
                }}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                title="Dupliquer"
              >
                <Copy className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={index === 0}
                onClick={() => {
                  const list = [...interactions];
                  [list[index - 1], list[index]] = [list[index], list[index - 1]];
                  setInteractions(list);
                }}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-25"
                title="Monter"
              >
                <ArrowUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={index === interactions.length - 1}
                onClick={() => {
                  const list = [...interactions];
                  [list[index + 1], list[index]] = [list[index], list[index + 1]];
                  setInteractions(list);
                }}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-25"
                title="Descendre"
              >
                <ArrowDown className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setInteractions(interactions.filter((_, i) => i !== index))}
                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                title="Supprimer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          <SelectField
            label="Déclencheur"
            value={interaction.trigger}
            options={TRIGGERS}
            onChange={(v) => {
              const list = interactions.map((it, i) =>
                i === index
                  ? {
                      ...it,
                      trigger: v,
                      ...(v === "delay" && it.delay === undefined ? { delay: 1000 } : {}),
                      ...(v === "step" && it.step === undefined ? { step: 0 } : {}),
                    }
                  : it,
              );
              setInteractions(list);
            }}
          />
          {interaction.trigger === "step" ? (
            (page.steps || []).length ? (
              <SelectField
                label="Étape déclencheuse"
                value={String(interaction.step ?? 0)}
                options={page.steps.map((s, i) => ({ value: String(i), label: s.name }))}
                onChange={(v) => {
                  const list = interactions.map((it, i) => (i === index ? { ...it, step: Number(v) } : it));
                  setInteractions(list);
                }}
              />
            ) : (
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                Créez d'abord des étapes dans le panneau Étapes : les actions se déclencheront en arrivant sur l'étape
                choisie.
              </p>
            )
          ) : null}
          {interaction.trigger === "key" ? (
            <TextField
              label="Touche"
              value={interaction.key || ""}
              placeholder="Ex. a ou Entrée"
              onChange={(v) => {
                const list = interactions.map((it, i) => (i === index ? { ...it, key: v } : it));
                setInteractions(list);
              }}
            />
          ) : null}
          {interaction.trigger === "delay" ? (
            <NumberField
              label="Délai"
              suffix="ms"
              step={100}
              min={0}
              value={interaction.delay ?? 1000}
              onChange={(v) => {
                const list = interactions.map((it, i) => (i === index ? { ...it, delay: v } : it));
                setInteractions(list);
              }}
            />
          ) : null}

          <div className="mt-3 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Actions ({interaction.actions.length})
            </span>
            {interaction.actions.map((action, ai) => {
              const def = actionDef(action.type);
              const updateAction = (patch) => {
                const list = interactions.map((it, i) =>
                  i === index
                    ? { ...it, actions: it.actions.map((a, j) => (j === ai ? { ...a, ...patch } : a)) }
                    : it,
                );
                setInteractions(list);
              };
              const isMulti = MULTI_ACTIONS.includes(action.type);
              const targets = action.targets || (action.target ? [action.target] : []);

              return (
                <div key={action.id} className="rounded-md border border-border bg-muted/30 p-2">
                  <div className="flex items-start gap-1">
                    <div className="min-w-0 flex-1">
                      <SelectField
                        value={action.type}
                        options={ACTIONS.map((a) => ({ value: a.value, label: a.label }))}
                        onChange={(v) => updateAction({ type: v, target: undefined, targets: [], value: undefined })}
                      />
                    </div>
                    <div className="mt-0.5 flex flex-col items-center">
                      <button
                        type="button"
                        disabled={ai === 0}
                        onClick={() =>
                          setInteractions(
                            interactions.map((it, i) => {
                              if (i !== index) return it;
                              const list = [...it.actions];
                              [list[ai - 1], list[ai]] = [list[ai], list[ai - 1]];
                              return { ...it, actions: list };
                            }),
                          )
                        }
                        className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-25"
                        title="Monter l'action"
                      >
                        <ArrowUp className="h-2.5 w-2.5" />
                      </button>
                      <button
                        type="button"
                        disabled={ai === interaction.actions.length - 1}
                        onClick={() =>
                          setInteractions(
                            interactions.map((it, i) => {
                              if (i !== index) return it;
                              const list = [...it.actions];
                              [list[ai + 1], list[ai]] = [list[ai], list[ai + 1]];
                              return { ...it, actions: list };
                            }),
                          )
                        }
                        className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-25"
                        title="Descendre l'action"
                      >
                        <ArrowDown className="h-2.5 w-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setInteractions(
                            interactions.map((it, i) =>
                              i === index
                                ? { ...it, actions: [...it.actions.slice(0, ai + 1), { ...action, id: uid() }, ...it.actions.slice(ai + 1)] }
                                : it,
                            ),
                          )
                        }
                        className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                        title="Dupliquer l'action"
                      >
                        <Copy className="h-2.5 w-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const list = interactions.map((it, i) =>
                            i === index ? { ...it, actions: it.actions.filter((_, j) => j !== ai) } : it,
                          );
                          setInteractions(list);
                        }}
                        className="rounded p-0.5 text-muted-foreground hover:text-destructive"
                        title="Supprimer l'action"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>

                  {isMulti ? (
                    <div className="mt-1.5 max-h-28 overflow-y-auto rounded border border-border bg-background p-1">
                      {page.elements.length ? (
                        page.elements.map((candidate) => {
                            const checked = targets.includes(candidate.id);
                            return (
                              <label key={candidate.id} className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 text-[10px] hover:bg-muted">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const nextTargets = checked
                                      ? targets.filter((t) => t !== candidate.id)
                                      : [...targets, candidate.id];
                                    updateAction({ targets: nextTargets, target: undefined });
                                  }}
                                  className="accent-[hsl(var(--primary))]"
                                />
                                <span className="truncate">
                                  {elementLabel(candidate)}
                                  {candidate.id === el.id ? " (cet élément)" : ""}
                                </span>
                              </label>
                            );
                          })
                      ) : (
                        <p className="p-1 text-[10px] text-muted-foreground">Aucun élément sur cette page.</p>
                      )}
                    </div>
                  ) : null}

                  {!isMulti && def.needsTarget ? (
                    <SelectField
                      label="Élément ciblé"
                      value={action.target || ""}
                      options={[
                        { value: "", label: "— choisir —" },
                        ...page.elements.map((e) => ({
                          value: e.id,
                          label: `${elementLabel(e)}${e.id === el.id ? " (cet élément)" : ""}`,
                        })),
                      ]}
                      hint={
                        action.type === "popup"
                          ? "Sa fenêtre explicative s'ouvrira."
                          : action.type === "zoom"
                            ? "La vue se centrera sur cet élément."
                            : undefined
                      }
                      onChange={(v) => updateAction({ target: v })}
                    />
                  ) : null}

                  {def.needsLayer ? (
                    <SelectField
                      label="Calque"
                      value={action.layerId || ""}
                      options={[{ value: "", label: "— choisir —" }, ...page.layers.map((l) => ({ value: l.id, label: l.name }))]}
                      onChange={(v) => updateAction({ layerId: v })}
                    />
                  ) : null}

                  {def.needsValue === "color" ? (
                    <div className="mt-1.5">
                      <ColorField label="Couleur" value={action.value || "#1d4ed8"} onChange={(v) => updateAction({ value: v })} />
                    </div>
                  ) : null}

                  {def.needsValue === "number" ? (
                    <div className="mt-1.5">
                      <NumberField
                        label={
                          action.type === "setOpacity"
                            ? "Opacité (0 à 1)"
                            : action.type === "rotate"
                              ? "Angle (degrés)"
                              : "Valeur"
                        }
                        step={action.type === "rotate" ? 15 : 0.1}
                        min={action.type === "setOpacity" ? 0 : undefined}
                        max={action.type === "setOpacity" ? 1 : undefined}
                        suffix={action.type === "rotate" ? "°" : undefined}
                        value={typeof action.value === "number" ? action.value : 0}
                        onChange={(v) => updateAction({ value: v })}
                      />
                    </div>
                  ) : null}

                  {def.needsValue === "point" ? (
                    <div className="mt-1.5 grid grid-cols-2 gap-1">
                      <NumberField
                        label="Décalage X"
                        value={action.value?.x || 0}
                        onChange={(v) => updateAction({ value: { ...(action.value || {}), x: v } })}
                      />
                      <NumberField
                        label="Décalage Y"
                        value={action.value?.y || 0}
                        onChange={(v) => updateAction({ value: { ...(action.value || {}), y: v } })}
                      />
                    </div>
                  ) : null}

                  {def.needsValue === "size" ? (
                    <div className="mt-1.5 grid grid-cols-2 gap-1">
                      <NumberField
                        label="Facteur largeur"
                        step={0.1}
                        value={action.value?.x || 1}
                        onChange={(v) => updateAction({ value: { ...(action.value || {}), x: v } })}
                      />
                      <NumberField
                        label="Facteur hauteur"
                        step={0.1}
                        value={action.value?.y || 1}
                        onChange={(v) => updateAction({ value: { ...(action.value || {}), y: v } })}
                      />
                    </div>
                  ) : null}

                  {def.needsValue === "page" ? (
                    <SelectField
                      label="Page"
                      value={String(action.value ?? 0)}
                      options={editor.doc.pages.map((p, i) => ({ value: String(i), label: p.name }))}
                      onChange={(v) => updateAction({ value: Number(v) })}
                    />
                  ) : null}

                  {def.needsValue === "step" ? (
                    <SelectField
                      label="Étape"
                      value={String(action.value ?? 0)}
                      options={(page.steps || []).map((s, i) => ({ value: String(i), label: s.name }))}
                      onChange={(v) => updateAction({ value: Number(v) })}
                    />
                  ) : null}
                </div>
              );
            })}

            <SmallButton
              icon={Plus}
              variant="outline"
              className="w-full"
              onClick={() => {
                const list = interactions.map((it, i) =>
                  i === index ? { ...it, actions: [...it.actions, { id: uid(), type: "show", targets: [] }] } : it,
                );
                setInteractions(list);
              }}
            >
              Ajouter une action
            </SmallButton>
          </div>
        </div>
      ))}
    </div>
  );
}