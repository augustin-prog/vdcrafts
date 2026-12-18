// Identity-safe copies and navigation remapping for document edits.
const clone = v => JSON.parse(JSON.stringify(v));
const mapped = (map, id) => map.get(id) ?? id;

export function copyPage(source, uid) {
  const page = clone(source);
  const elements = new Map(page.elements.map(el => [el.id, uid()]));
  const layers = new Map(page.layers.map(layer => [layer.id, uid()]));
  const groups = new Map();
  page.id = uid();
  page.name += " (copie)";
  page.layers = page.layers.map(l => ({ ...l, id: layers.get(l.id) }));
  page.elements = page.elements.map(el => {
    if (el.groupId && !groups.has(el.groupId)) groups.set(el.groupId, uid());
    return {
      ...el, id: elements.get(el.id), layerId: layers.get(el.layerId) ?? page.layers[0]?.id,
      groupId: el.groupId ? groups.get(el.groupId) : null,
      ...(el.chart ? { chart: { ...el.chart, sourceTableId: mapped(elements, el.chart.sourceTableId) } } : {}),
      animations: (el.animations || []).map(a => ({ ...a, id: uid() })),
      interactions: (el.interactions || []).map(it => ({
        ...it, id: uid(),
        actions: (it.actions || []).map(a => ({
          ...a, id: uid(),
          ...(a.target ? { target: mapped(elements, a.target) } : {}),
          ...(Array.isArray(a.targets) ? { targets: a.targets.map(id => mapped(elements, id)) } : {}),
          ...(a.layerId ? { layerId: mapped(layers, a.layerId) } : {}),
        })),
      })),
    };
  });
  page.steps = (page.steps || []).map(step => ({
    ...step, id: uid(),
    ...(step.snapshot ? { snapshot: {
      ...step.snapshot,
      elements: (step.snapshot.elements || []).filter(el => elements.has(el.id)).map(el => ({ ...el, id: elements.get(el.id) })),
      layers: (step.snapshot.layers || []).filter(l => layers.has(l.id)).map(l => ({ ...l, id: layers.get(l.id) })),
    }} : {}),
  }));
  return page;
}

export function copyElements(source, { uid, offset = 0, targetLayers, samePage = true }) {
  const copies = clone(source);
  const ids = new Map(copies.map(el => [el.id, uid()]));
  const groups = new Map();
  const layerIds = new Set(targetLayers.map(l => l.id));
  const fallback = [...targetLayers].reverse().find(l => l.visible !== false && !l.locked)?.id ?? targetLayers.at(-1)?.id;
  return copies.map(el => {
    if (el.groupId && !groups.has(el.groupId)) groups.set(el.groupId, uid());
    const sourceTableId = el.chart?.sourceTableId;
    return {
      ...el, id: ids.get(el.id), x: el.x + offset, y: el.y + offset,
      layerId: layerIds.has(el.layerId) ? el.layerId : fallback,
      groupId: el.groupId ? groups.get(el.groupId) : null,
      ...(el.chart ? { chart: { ...el.chart, sourceTableId: ids.get(sourceTableId) ?? (samePage ? sourceTableId : undefined) } } : {}),
      interactions: [],
      animations: (el.animations || []).map(a => ({ ...a, id: uid() })),
    };
  });
}

function remapIndex(value, oldPages, newPages) {
  if (value == null || value === "") return value;
  const index = Number(value);
  if (!Number.isInteger(index) || !oldPages[index]) return null;
  const next = newPages.findIndex(p => p.id === oldPages[index].id);
  return next < 0 ? null : next;
}

export function preservePageLinks(oldPages, newPages) {
  return newPages.map(page => ({
    ...page,
    elements: page.elements.map(el => ({
      ...el,
      ...(el.quiz ? { quiz: {
        ...el.quiz,
        gotoCorrect: remapIndex(el.quiz.gotoCorrect, oldPages, newPages),
        gotoWrong: remapIndex(el.quiz.gotoWrong, oldPages, newPages),
      }} : {}),
      ...(el.interactions ? { interactions: el.interactions.map(it => ({
        ...it,
        actions: (it.actions || []).flatMap(a => {
          if (a.type !== "gotoPage") return [a];
          const value = remapIndex(a.value, oldPages, newPages);
          return value == null || value === "" ? [] : [{ ...a, value }];
        }),
      })) } : {}),
    })),
  }));
}

export function preserveStepLinks(page, removedIndex) {
  return {
    ...page,
    steps: (page.steps || []).filter((_, i) => i !== removedIndex),
    elements: page.elements.map(el => ({
      ...el,
      ...(el.interactions ? { interactions: el.interactions.flatMap(it => {
        if (it.trigger === "step" && it.step != null && Number(it.step) === removedIndex) return [];
        const step = it.trigger === "step" && it.step != null && Number(it.step) > removedIndex ? Number(it.step) - 1 : it.step;
        return [{
          ...it, ...(step !== undefined ? { step } : {}),
          actions: (it.actions || []).flatMap(a => {
            if (a.type !== "gotoStep" || a.value == null) return [a];
            const index = Number(a.value);
            return index === removedIndex ? [] : [{ ...a, value: index > removedIndex ? index - 1 : index }];
          }),
        }];
      }) } : {}),
    })),
  };
}
