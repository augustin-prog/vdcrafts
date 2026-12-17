export function createRuntime() {
  return { overrides: {}, layerHidden: {}, layerOpacity: {}, extra: [], popup: null };
}

function setOverride(runtime, id, patch) {
  runtime.overrides[id] = { ...(runtime.overrides[id] || {}), ...patch };
}

/** Valeurs courantes d'un élément : ce qu'une interaction précédente a déjà modifié prime sur la base. */
function currentValues(runtime, page, id) {
  const base = (page.elements || []).find((e) => e.id === id);
  const o = runtime.overrides[id] || {};
  const pick = (key, fallback) => (o[key] === undefined ? base?.[key] ?? fallback : o[key]);
  return {
    x: Number(pick("x", 0)),
    y: Number(pick("y", 0)),
    w: Number(pick("w", 0)),
    h: Number(pick("h", 0)),
    rotation: Number(pick("rotation", 0)),
    visible: o.visible === undefined ? base?.visible !== false : o.visible,
  };
}

function positiveFactor(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function runActions(runtime, actions, page) {
  const next = {
    ...runtime,
    overrides: { ...runtime.overrides },
    layerHidden: { ...runtime.layerHidden },
    layerOpacity: { ...runtime.layerOpacity },
    extra: [...runtime.extra],
    // remis à zéro à chaque lot : une fenêtre fermée ne se rouvre pas au clic suivant
    popup: null,
  };
  let nav = null;

  (actions || []).forEach((action) => {
    const ids = action.targets?.length ? action.targets : action.target ? [action.target] : [];
    switch (action.type) {
      case "show":
        ids.forEach((id) => setOverride(next, id, { visible: true }));
        break;
      case "hide":
        ids.forEach((id) => setOverride(next, id, { visible: false }));
        break;
      case "toggle":
        ids.forEach((id) => {
          const current = currentValues(next, page, id);
          setOverride(next, id, { visible: !current.visible });
        });
        break;
      case "toggleLayer": {
        if (!action.layerId) break;
        const layer = (page.layers || []).find((l) => l.id === action.layerId);
        const hidden = next.layerHidden[action.layerId] ?? (layer ? layer.visible === false : false);
        next.layerHidden[action.layerId] = !hidden;
        break;
      }
      case "setColor":
        ids.forEach((id) => setOverride(next, id, { fill: action.value }));
        break;
      case "setOpacity":
        ids.forEach((id) => {
          const value = Number(action.value);
          setOverride(next, id, { opacity: Math.max(0, Math.min(1, Number.isFinite(value) ? value : 1)) });
        });
        break;
      case "move":
        ids.forEach((id) => {
          const current = currentValues(next, page, id);
          setOverride(next, id, {
            x: current.x + Number(action.value?.x || 0),
            y: current.y + Number(action.value?.y || 0),
          });
        });
        break;
      case "rotate":
        ids.forEach((id) => {
          const current = currentValues(next, page, id);
          setOverride(next, id, { rotation: current.rotation + Number(action.value || 0) });
        });
        break;
      case "setSize":
        ids.forEach((id) => {
          const current = currentValues(next, page, id);
          setOverride(next, id, {
            w: Math.max(1, current.w * positiveFactor(action.value?.x ?? 1)),
            h: Math.max(1, current.h * positiveFactor(action.value?.y ?? 1)),
          });
        });
        break;
      case "popup": {
        const el = (page.elements || []).find((e) => e.id === action.target);
        next.popup = {
          title: el?.popup?.title || el?.text || el?.name || "Information",
          text: el?.popup?.text || "",
          image: el?.popup?.image || (el?.type === "image" ? el.src : ""),
          fileUri: !el?.popup?.image && el?.type === "image" ? el.fileUri : undefined,
        };
        break;
      }
      case "gotoPage":
        nav = { ...(nav || {}), pageIndex: Number(action.value) };
        break;
      case "gotoStep":
        nav = { ...(nav || {}), stepIndex: Number(action.value) };
        break;
      case "zoom":
        nav = { ...(nav || {}), zoomTo: action.target };
        break;
      case "animate":
        nav = { ...(nav || {}), animate: action.target };
        break;
      case "reset":
        nav = { ...(nav || {}), reset: true };
        break;
      default:
        break;
    }
  });

  return { runtime: next, nav };
}

export function runtimeFromStep(step) {
  const runtime = createRuntime();
  if (!step) return runtime;
  (step.snapshot?.elements || []).forEach((snap) => {
    runtime.overrides[snap.id] = {
      visible: snap.visible,
      x: snap.x,
      y: snap.y,
      w: snap.w,
      h: snap.h,
      rotation: snap.rotation,
      opacity: snap.opacity,
      text: snap.text,
      fill: snap.fill,
    };
  });
  (step.snapshot?.layers || []).forEach((layer) => {
    runtime.layerHidden[layer.id] = layer.visible === false;
    if (Number.isFinite(layer.opacity)) runtime.layerOpacity[layer.id] = layer.opacity;
  });
  return runtime;
}

export function resolveRuntimeElements(page, runtime) {
  return page.elements.map((el) => {
    const o = runtime.overrides[el.id];
    if (!o) return el;
    const style =
      o.fill === undefined
        ? el.style
        : {
            ...el.style,
            fill: o.fill,
            // pour un texte, la « couleur » est celle des caractères
            ...(el.type === "text" ? { textColor: o.fill } : {}),
          };
    return {
      ...el,
      visible: o.visible === undefined ? el.visible : o.visible,
      x: o.x === undefined ? el.x : o.x,
      y: o.y === undefined ? el.y : o.y,
      w: o.w === undefined ? el.w : o.w,
      h: o.h === undefined ? el.h : o.h,
      rotation: o.rotation === undefined ? el.rotation : o.rotation,
      opacity: o.opacity === undefined ? el.opacity : Math.max(0, Math.min(1, o.opacity)),
      text: o.text === undefined ? el.text : o.text,
      style,
    };
  });
}

export function animationStyleFor(animation, key) {
  if (!animation) return undefined;
  return {
    animationName: `ec-${animation.kind}`,
    animationDuration: `${animation.duration || 800}ms`,
    animationDelay: `${animation.delay || 0}ms`,
    animationTimingFunction: animation.easing || "ease",
    animationIterationCount: animation.repeat === "infinite" ? "infinite" : animation.repeat || 1,
    animationFillMode: "both",
    // Origine du groupe animé : le centre de l'objet (voir ElementRenderer).
    transformOrigin: "0 0",
  };
}

// CSS animations are scheduled relative to a shared clock, with a stable order
// for overlapping properties. Only the first animation gets backward fill;
// later animations must not override earlier ones before their own delay.
export function animationSequenceStyle(animations, { elapsed = 0, paused = false } = {}) {
  const list = (Array.isArray(animations) ? animations : animations ? [animations] : [])
    .filter(a => a && typeof a.kind === "string")
    .map(a => ({ ...a, duration: Math.max(100, Number(a.duration) || 800), delay: Math.max(0, Number(a.delay) || 0) }))
    .sort((a,b) => a.delay - b.delay);
  if (!list.length) return undefined;
  const join = fn => list.map(fn).join(", ");
  const offset = Math.max(0, Number(elapsed) || 0);
  return {
    animationName: join(a => "ec-" + a.kind),
    animationDuration: join(a => a.duration + "ms"),
    animationDelay: join(a => (a.delay - offset) + "ms"),
    animationTimingFunction: join(a => a.easing || "ease"),
    animationIterationCount: join(a => a.repeat === "infinite" ? "infinite" : Math.max(1, Number(a.repeat) || 1)),
    animationFillMode: join((a, i) => i === 0 ? "both" : "forwards"),
    animationPlayState: paused ? "paused" : "running",
    transformOrigin: "0 0",
  };
}
export function animationEnd(animation) {
  const repeat = animation.repeat === "infinite" ? 1 : Math.max(1, Number(animation.repeat) || 1);
  return Math.max(0, Number(animation.delay) || 0) + Math.max(100, Number(animation.duration) || 800) * repeat;
}

// The same renderer state is saved as seen during presentation, including
// text color and layer state. Annotations need a valid editable layer.
export function saveRuntimePage(page, runtime, uid) {
  const layers = page.layers.map(layer => ({
    ...layer,
    visible: runtime.layerHidden[layer.id] === undefined ? layer.visible : !runtime.layerHidden[layer.id],
    opacity: runtime.layerOpacity?.[layer.id] ?? layer.opacity,
  }));
  const extra = runtime.extra || [];
  let layerId = [...layers].reverse().find(l => l.visible !== false && !l.locked && (l.opacity ?? 1) > 0)?.id;
  if (extra.length && !layerId) {
    layerId = uid();
    layers.push({ id: layerId, name: "Annotations", visible: true, locked: false, opacity: 1 });
  }
  return { ...page, layers, elements: [...resolveRuntimeElements(page,runtime), ...extra.map(el => ({ ...el, layerId }))] };
}
