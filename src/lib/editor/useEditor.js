import { useCallback, useEffect, useRef, useState } from "react";
import { copyPage, copyElements, preservePageLinks, preserveStepLinks } from "./document-edits.js";
import {
  createElement,
  createLayer,
  createPage,
  deepClone,
  uid,
  unionBounds,
} from "./model";

export function useEditor({ initialDoc, onChange, localMode = false, previewMode = false }) {
  const [doc, setDoc] = useState(initialDoc);
  const docRef = useRef(doc);
  docRef.current = doc;

  const past = useRef([]);
  const future = useRef([]);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [pageIndex, setPageIndexState] = useState(0);
  const pageIndexRef = useRef(0);
  pageIndexRef.current = pageIndex;

  const [selection, setSelection] = useState([]);
  const [stepIndex, setStepIndex] = useState(-1);
  const [tool, setTool] = useState("select");
  const clipboard = useRef({ elements: [], pageId: null });

  const page = doc.pages[Math.min(pageIndex, doc.pages.length - 1)] || doc.pages[0];

  useEffect(() => {
    onChange?.(doc);
  }, [doc, onChange]);

  const pushHistory = useCallback(() => {
    past.current.push(deepClone(docRef.current));
    if (past.current.length > 60) past.current.shift();
    future.current = [];
    setHistoryVersion((v) => v + 1);
  }, []);

  const commit = useCallback(
    (updater) => {
      pushHistory();
      setDoc((prev) => (typeof updater === "function" ? updater(prev) : updater));
    },
    [pushHistory],
  );

  const live = useCallback((updater) => {
    setDoc((prev) => (typeof updater === "function" ? updater(prev) : updater));
  }, []);

  const undo = useCallback(() => {
    if (!past.current.length) return;
    const previous = past.current.pop();
    future.current.push(deepClone(docRef.current));
    setDoc(previous);
    setPageIndexState(current => Math.min(current, previous.pages.length - 1));
    setStepIndex(-1);
    setSelection([]);
    setHistoryVersion((v) => v + 1);
  }, []);

  const redo = useCallback(() => {
    if (!future.current.length) return;
    const next = future.current.pop();
    past.current.push(deepClone(docRef.current));
    setDoc(next);
    setPageIndexState(current => Math.min(current, next.pages.length - 1));
    setStepIndex(-1);
    setSelection([]);
    setHistoryVersion((v) => v + 1);
  }, []);

  const setPageIndex = useCallback((index) => {
    setPageIndexState(Math.max(0, Math.min(index, docRef.current.pages.length - 1)));
    setSelection([]);
    setStepIndex(-1);
  }, []);

  const updatePage = useCallback(
    (updater, options = {}) => {
      const apply = (prev) => {
        const idx = options.pageId
          ? prev.pages.findIndex(p => p.id === options.pageId)
          : Math.min(pageIndexRef.current, prev.pages.length - 1);
        if (idx < 0) return prev;
        return { ...prev, pages: prev.pages.map((p, i) => (i === idx ? updater(p) : p)) };
      };
      if (options.history === false) live(apply);
      else commit(apply);
    },
    [commit, live],
  );

  const updateSettings = useCallback(
    (patch) => {
      commit((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    },
    [commit],
  );

  /* ------------------------------- elements ------------------------------- */

  const addElement = useCallback(
    (element) => {
      updatePage((p) => ({ ...p, elements: [...p.elements, element] }));
      setSelection([element.id]);
      setTool("select");
    },
    [updatePage],
  );

  const addElements = useCallback(
    (elements, pageId) => {
      if (pageId && !docRef.current.pages.some(p => p.id === pageId)) {
        throw new Error("La page de destination a été supprimée / The destination page was deleted.");
      }
      updatePage(p => ({
        ...p,
        elements: [...p.elements, ...elements.map(el => ({
          ...el,
          layerId: p.layers.some(l => l.id === el.layerId) ? el.layerId : p.layers[p.layers.length - 1]?.id,
        }))],
      }), { pageId });
      if (!pageId || docRef.current.pages[pageIndexRef.current]?.id === pageId) {
        setSelection(elements.map(e => e.id));
      }
    },
    [updatePage],
  );

  const updateElements = useCallback(
    (ids, patch, options = {}) => {
      const idSet = new Set(ids);
      if (options.pageId && !docRef.current.pages.some(p => p.id === options.pageId && p.elements.some(el => idSet.has(el.id)))) {
        throw new Error("L’élément de destination a été supprimé / The destination element was deleted.");
      }
      updatePage(
        (p) => ({
          ...p,
          elements: p.elements.map((el) => {
            if (!idSet.has(el.id)) return el;
            const next = typeof patch === "function" ? patch(el) : patch;
            return { ...el, ...next };
          }),
        }),
        options,
      );
    },
    [updatePage],
  );

  const deleteElements = useCallback(
    (ids) => {
      const idSet = new Set(ids);
      updatePage((p) => ({ ...p, elements: p.elements.filter((el) => !idSet.has(el.id)) }));
      setSelection([]);
    },
    [updatePage],
  );

  const duplicateElements = useCallback(
    (ids, offset = 24) => {
      const idSet = new Set(ids);
      const copies = copyElements(page.elements.filter(el => idSet.has(el.id)), { uid, offset, targetLayers: page.layers });
      if (!copies.length) return;
      updatePage((p) => ({ ...p, elements: [...p.elements, ...copies] }));
      setSelection(copies.map((c) => c.id));
    },
    [page, updatePage],
  );

  const copySelection = useCallback(() => {
    const idSet = new Set(selection);
    if (idSet.size) clipboard.current = { pageId: page.id, elements: page.elements.filter(el => idSet.has(el.id)).map(el => deepClone(el)) };
  }, [page, selection]);

  const paste = useCallback(() => {
    if (!clipboard.current.elements.length) return false;
    const copies = copyElements(clipboard.current.elements, { uid, offset: 32, targetLayers: page.layers, samePage: clipboard.current.pageId === page.id });
    updatePage(p => ({ ...p, elements: [...p.elements, ...copies] }));
    setSelection(copies.map(c => c.id));
    setTool("select");
    return true;
  }, [page, updatePage]);

  const reorder = useCallback(
    (ids, mode) => {
      const idSet = new Set(ids);
      updatePage((p) => {
        const list = [...p.elements];
        const targets = list.filter((el) => idSet.has(el.id));
        if (!targets.length) return p;
        const rest = list.filter((el) => !idSet.has(el.id));
        if (mode === "front") return { ...p, elements: [...rest, ...targets] };
        if (mode === "back") return { ...p, elements: [...targets, ...rest] };
        const next = [...list];
        const indices = next.map((el, i) => (idSet.has(el.id) ? i : -1)).filter((i) => i >= 0);
        if (mode === "forward") {
          for (let i = indices.length - 1; i >= 0; i -= 1) {
            const idx = indices[i];
            if (idx < next.length - 1 && !idSet.has(next[idx + 1].id)) {
              [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
            }
          }
        } else {
          indices.forEach((idx) => {
            if (idx > 0 && !idSet.has(next[idx - 1].id)) {
              [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
            }
          });
        }
        return { ...p, elements: next };
      });
    },
    [updatePage],
  );

  const align = useCallback(
    (ids, mode) => {
      const idSet = new Set(ids);
      const selected = page.elements.filter((el) => idSet.has(el.id));
      if (!selected.length || (selected.length < 2 && mode !== "page-center" && mode !== "page-middle")) return;
      const box = unionBounds(selected);
      const pageW = doc.settings.width;
      const pageH = doc.settings.height;
      updatePage((p) => ({
        ...p,
        elements: p.elements.map((el) => {
          if (!idSet.has(el.id)) return el;
          switch (mode) {
            case "left":
              return { ...el, x: box.x };
            case "right":
              return { ...el, x: box.x + box.w - el.w };
            case "center":
              return { ...el, x: box.x + box.w / 2 - el.w / 2 };
            case "top":
              return { ...el, y: box.y };
            case "bottom":
              return { ...el, y: box.y + box.h - el.h };
            case "middle":
              return { ...el, y: box.y + box.h / 2 - el.h / 2 };
            case "page-center":
              return { ...el, x: pageW / 2 - el.w / 2 };
            case "page-middle":
              return { ...el, y: pageH / 2 - el.h / 2 };
            default:
              return el;
          }
        }),
      }));
    },
    [page, doc.settings, updatePage],
  );

  // Répartition équidistante : l'écart entre les bords de chaque objet est égal.
  const distribute = useCallback(
    (ids, axis) => {
      const idSet = new Set(ids);
      const selected = page.elements.filter((el) => idSet.has(el.id));
      if (selected.length < 3) return;
      const horizontal = axis === "x";
      const sorted = [...selected].sort((a, b) => (horizontal ? a.x - b.x : a.y - b.y));
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const span = horizontal ? last.x + last.w - first.x : last.y + last.h - first.y;
      const used = sorted.reduce((sum, el) => sum + (horizontal ? el.w : el.h), 0);
      const gap = (span - used) / (sorted.length - 1);
      let cursor = horizontal ? first.x : first.y;
      const positions = new Map();
      sorted.forEach((el) => {
        positions.set(el.id, cursor);
        cursor += (horizontal ? el.w : el.h) + gap;
      });
      updatePage((p) => ({
        ...p,
        elements: p.elements.map((el) =>
          positions.has(el.id) ? { ...el, [axis]: positions.get(el.id) } : el,
        ),
      }));
    },
    [page, updatePage],
  );

  const groupSelection = useCallback(() => {
    if (selection.length < 2) return;
    const gid = uid();
    updateElements(selection, { groupId: gid });
  }, [selection, updateElements]);

  const ungroupSelection = useCallback(() => {
    updateElements(selection, { groupId: null });
  }, [selection, updateElements]);

  const toggleLock = useCallback(
    (ids) => {
      const anyUnlocked = page.elements.some((el) => ids.includes(el.id) && !el.locked);
      updateElements(ids, { locked: anyUnlocked });
    },
    [page, updateElements],
  );

  /* -------------------------------- layers -------------------------------- */

  const addLayer = useCallback(
    (name) => {
      const layer = createLayer(name || `Calque ${page.layers.length + 1}`);
      updatePage((p) => ({ ...p, layers: [...p.layers, layer] }));
      return layer;
    },
    [page.layers.length, updatePage],
  );

  const updateLayer = useCallback(
    (id, patch, options) => {
      updatePage(
        (p) => ({ ...p, layers: p.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)) }),
        options,
      );
    },
    [updatePage],
  );

  const deleteLayer = useCallback(
    (id) => {
      updatePage((p) => {
        if (p.layers.length <= 1) return p;
        const remaining = p.layers.filter((l) => l.id !== id);
        const fallback = remaining[0].id;
        return {
          ...p,
          layers: remaining,
          elements: p.elements.map((el) => (el.layerId === id ? { ...el, layerId: fallback } : el)),
        };
      });
    },
    [updatePage],
  );

  const duplicateLayer = useCallback(
    (id) => {
      updatePage((p) => {
        const source = p.layers.find((l) => l.id === id);
        if (!source) return p;
        const layer = createLayer(`${source.name} (copie)`, {
          visible: source.visible,
          opacity: source.opacity,
        });
        const copies = copyElements(p.elements.filter(el => el.layerId === id), { uid, targetLayers: [layer] })
          .map(el => ({ ...el, layerId: layer.id }));
        return { ...p, layers: [...p.layers, layer], elements: [...p.elements, ...copies] };
      });
    },
    [updatePage],
  );

  const moveLayer = useCallback(
    (id, direction) => {
      updatePage((p) => {
        const index = p.layers.findIndex((l) => l.id === id);
        const target = direction === "up" ? index + 1 : index - 1;
        if (index < 0 || target < 0 || target >= p.layers.length) return p;
        const layers = [...p.layers];
        [layers[index], layers[target]] = [layers[target], layers[index]];
        return { ...p, layers };
      });
    },
    [updatePage],
  );

  const moveElementToLayer = useCallback(
    (elementId, layerId) => {
      updatePage((p) => ({
        ...p,
        elements: p.elements.map((el) => (el.id === elementId ? { ...el, layerId } : el)),
      }));
    },
    [updatePage],
  );

  /* --------------------------------- pages -------------------------------- */

  const addPage = useCallback(() => {
    const newPage = createPage(`Page ${docRef.current.pages.length + 1}`);
    commit((prev) => ({ ...prev, pages: [...prev.pages, newPage] }));
    setPageIndexState(docRef.current.pages.length);
    setSelection([]);
  }, [commit]);

  const duplicatePage = useCallback(
    (index) => {
      const source = docRef.current.pages[index];
      if (!source) return;
      const copy = copyPage(source, uid);
      commit((prev) => ({ ...prev, pages: [...prev.pages, copy] }));
      setPageIndexState(docRef.current.pages.length);
      setSelection([]);
      setStepIndex(-1);
    },
    [commit],
  );

  const deletePage = useCallback(
    (index) => {
      if (docRef.current.pages.length <= 1 || index < 0 || index >= docRef.current.pages.length) return;
      const count = docRef.current.pages.length;
      commit(prev => ({ ...prev, pages: preservePageLinks(prev.pages, prev.pages.filter((_, i) => i !== index)) }));
      setPageIndexState(current => Math.max(0, Math.min(current > index ? current - 1 : current, count - 2)));
      setSelection([]);
      setStepIndex(-1);
    },
    [commit],
  );

  const renamePage = useCallback(
    (index, name) => {
      commit((prev) => ({
        ...prev,
        pages: prev.pages.map((p, i) => (i === index ? { ...p, name } : p)),
      }));
    },
    [commit],
  );

  // Réorganisation des diapositives : l'ordre des pages est celui du support.
  const movePage = useCallback(
    (index, direction) => {
      const target = direction === "prev" ? index - 1 : index + 1;
      if (index < 0 || target < 0 || target >= docRef.current.pages.length) return;
      commit((prev) => {
        const pages = [...prev.pages];
        [pages[index], pages[target]] = [pages[target], pages[index]];
        return { ...prev, pages: preservePageLinks(prev.pages, pages) };
      });
      setPageIndexState(target);
      setSelection([]);
      setStepIndex(-1);
    },
    [commit],
  );

  // Réglages de diapositive : notes du présentateur, transition, défilement automatique.
  const updatePageSettings = useCallback(
    (index, patch) => {
      commit((prev) => ({
        ...prev,
        pages: prev.pages.map((p, i) => (i === index ? { ...p, ...patch } : p)),
      }));
    },
    [commit],
  );

  /* --------------------------------- steps -------------------------------- */

  const captureStep = useCallback(
    (name) => {
      const snapshot = {
        elements: page.elements.map((el) => ({
          id: el.id,
          visible: el.visible,
          x: el.x,
          y: el.y,
          w: el.w,
          h: el.h,
          rotation: el.rotation,
          opacity: el.opacity,
          text: el.text,
          fill: el.style?.fill,
        })),
        layers: page.layers.map((l) => ({ id: l.id, visible: l.visible, opacity: l.opacity })),
      };
      const step = { id: uid(), name: name || `Étape ${(page.steps?.length || 0) + 1}`, snapshot };
      updatePage((p) => ({ ...p, steps: [...(p.steps || []), step] }));
      setStepIndex((page.steps?.length || 0));
      return step;
    },
    [page, updatePage],
  );

  const applyStep = useCallback(
    (index) => {
      const step = page.steps?.[index];
      if (!step) return;
      const map = new Map(step.snapshot.elements.map((e) => [e.id, e]));
      const layerMap = new Map((step.snapshot.layers || []).map((l) => [l.id, l]));
      commit((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id !== page.id
            ? p
            : {
                ...p,
                layers: p.layers.map((l) =>
                  layerMap.has(l.id) ? { ...l, visible: layerMap.get(l.id).visible ?? l.visible, opacity: layerMap.get(l.id).opacity ?? l.opacity } : l,
                ),
                elements: p.elements.map((el) => {
                  const snap = map.get(el.id);
                  if (!snap) return el;
                  return {
                    ...el,
                    visible: snap.visible,
                    x: snap.x,
                    y: snap.y,
                    w: snap.w,
                    h: snap.h,
                    rotation: snap.rotation,
                    opacity: snap.opacity,
                    text: snap.text,
                    style: { ...el.style, fill: snap.fill },
                  };
                }),
              },
        ),
      }));
      setStepIndex(index);
    },
    [page, commit],
  );

  const deleteStep = useCallback(
    (index) => {
      updatePage(p => preserveStepLinks(p, index));
      setStepIndex(-1);
    },
    [updatePage],
  );

  /* -------------------------------- styles -------------------------------- */

  const saveStyle = useCallback(
    (element) => {
      const style = { id: uid(), name: `Style ${(doc.styles?.length || 0) + 1}`, element: deepClone(element) };
      commit((prev) => ({ ...prev, styles: [...(prev.styles || []), style] }));
      return style;
    },
    [commit, doc.styles],
  );

  const deleteStyle = useCallback(
    (id) => {
      commit((prev) => ({ ...prev, styles: (prev.styles || []).filter((s) => s.id !== id) }));
    },
    [commit],
  );

  const selectedElements = page.elements.filter((el) => selection.includes(el.id));

  return {
    doc,
    localMode,
    previewMode,
    page,
    pageIndex,
    setPageIndex,
    selection,
    setSelection,
    selectedElements,
    stepIndex,
    setStepIndex,
    tool,
    setTool,
    commit,
    live,
    pushHistory,
    undo,
    redo,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    historyVersion,
    updatePage,
    updateSettings,
    addElement,
    addElements,
    updateElements,
    deleteElements,
    duplicateElements,
    copySelection,
    paste,
    reorder,
    align,
    distribute,
    groupSelection,
    ungroupSelection,
    toggleLock,
    addLayer,
    updateLayer,
    deleteLayer,
    duplicateLayer,
    moveLayer,
    moveElementToLayer,
    addPage,
    duplicatePage,
    deletePage,
    renamePage,
    movePage,
    updatePageSettings,
    captureStep,
    applyStep,
    deleteStep,
    saveStyle,
    deleteStyle,
    createElement,
  };
}