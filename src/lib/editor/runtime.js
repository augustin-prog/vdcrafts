export function createRuntime() {
  return { overrides: {}, layerHidden: {}, extra: [], popup: null };
}

function setOverride(runtime, id, patch) {
  runtime.overrides[id] = { ...(runtime.overrides[id] || {}), ...patch };
}

export function runActions(runtime, actions, page) {
  const next = {
    ...runtime,
    overrides: { ...runtime.overrides },
    layerHidden: { ...runtime.layerHidden },
    extra: [...runtime.extra],
    popup: runtime.popup,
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
          const base = page.elements.find((e) => e.id === id);
          const current = next.overrides[id]?.visible;
          const visible = current === undefined ? base?.visible !== false : current;
          setOverride(next, id, { visible: !visible });
        });
        break;
      case "toggleLayer":
        if (action.layerId) next.layerHidden[action.layerId] = !next.layerHidden[action.layerId];
        break;
      case "setColor":
        ids.forEach((id) => setOverride(next, id, { fill: action.value }));
        break;
      case "setOpacity":
        ids.forEach((id) => setOverride(next, id, { opacity: Number(action.value) }));
        break;
      case "move":
        ids.forEach((id) => {
          const target = page.elements.find((e) => e.id === id);
          setOverride(next, id, {
            x: target ? target.x + Number(action.value?.x || 0) : Number(action.value?.x || 0),
            y: target ? target.y + Number(action.value?.y || 0) : Number(action.value?.y || 0),
          });
        });
        break;
      case "rotate":
        ids.forEach((id) => {
          const target = page.elements.find((e) => e.id === id);
          setOverride(next, id, { rotation: (target?.rotation || 0) + Number(action.value || 0) });
        });
        break;
      case "setSize":
        ids.forEach((id) => {
          const target = page.elements.find((e) => e.id === id);
          setOverride(next, id, {
            w: target ? target.w * Number(action.value?.x || 1) : Number(action.value?.x || 1),
            h: target ? target.h * Number(action.value?.y || 1) : Number(action.value?.y || 1),
          });
        });
        break;
      case "popup": {
        const el = page.elements.find((e) => e.id === action.target);
        next.popup = {
          title: el?.popup?.title || el?.text || el?.name || "Information",
          text: el?.popup?.text || "",
          image: el?.popup?.image || (el?.type === "image" ? el.src : ""),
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
  });
  return runtime;
}

export function resolveRuntimeElements(page, runtime) {
  return page.elements.map((el) => {
    const o = runtime.overrides[el.id];
    if (!o) return el;
    return {
      ...el,
      visible: o.visible === undefined ? el.visible : o.visible,
      x: o.x === undefined ? el.x : o.x,
      y: o.y === undefined ? el.y : o.y,
      w: o.w === undefined ? el.w : o.w,
      h: o.h === undefined ? el.h : o.h,
      rotation: o.rotation === undefined ? el.rotation : o.rotation,
      opacity: o.opacity === undefined ? el.opacity : o.opacity,
      text: o.text === undefined ? el.text : o.text,
      style: o.fill === undefined ? el.style : { ...el.style, fill: o.fill },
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
    transformOrigin: "center",
    animationKey: key,
  };
}