import { selectableElement, marqueeSelection, movableSelection } from "@/lib/editor/selection";
import { useCallback, useEffect, useRef, useState } from "react";
import { createElement, rotatePoint, unionBounds } from "@/lib/editor/model";
import { resolveChartElement } from "@/lib/editor/dataModel";
import { animationStyleFor } from "@/lib/editor/runtime";
import ElementRenderer from "./ElementRenderer";
import CanvasScrollbars from "./CanvasScrollbars";

const HANDLES = [
  ["nw", 0, 0],
  ["n", 0.5, 0],
  ["ne", 1, 0],
  ["e", 1, 0.5],
  ["se", 1, 1],
  ["s", 0.5, 1],
  ["sw", 0, 1],
  ["w", 0, 0.5],
];

// Amplitude de zoom : de 5 % à 2 000 % de la largeur du support.
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 20;

export default function EditorCanvas({
  doc,
  page,
  selection,
  setSelection,
  tool,
  setTool,
  view,
  setView,
  onAddElement,
  onUpdateElements,
  onDeleteElements,
  pushHistory,
  onTerritoryPaint,
  territoryMode = "paint",
  apiRef,
  svgRef: externalSvgRef,
  animation,
  initialZoom = "fit",
  autoFit = true,
}) {
  const wrapRef = useRef(null);
  const innerSvgRef = useRef(null);
  const svgRef = externalSvgRef || innerSvgRef;
  const [rect, setRect] = useState({ width: 1000, height: 600 });
  const [visual, setVisual] = useState({ guides: null, marquee: null, draft: null });
  const [editing, setEditing] = useState(null);
  const [polyPoints, setPolyPoints] = useState(null);
  const [spaceDown, setSpaceDown] = useState(false);
  const dragRef = useRef(null);
  const stateRef = useRef({});
  // Ajustement automatique : la vue suit la place disponible tant que
  // l'utilisateur n'a pas zoomé lui-même depuis le dernier changement de disposition.
  const lastRect = useRef({ width: 0, height: 0 });
  const initialZoomApplied = useRef(false);
  const skipFit = useRef(false);

  stateRef.current = {
    doc,
    page,
    selection,
    tool,
    view,
    setView,
    setSelection,
    setTool,
    onAddElement,
    onUpdateElements,
    onDeleteElements,
    pushHistory,
    onTerritoryPaint,
    rect,
  };

  /* ------------------------------ measurements ----------------------------- */

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => {
      const r = el.getBoundingClientRect();
      setRect({ width: r.width, height: r.height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Toute modification de la vue passe par ici : le zoom reste borné (5 %–2 000 %)
  // et l'aspect de la vue reste aligné sur celui de la zone de travail.
  const applyView = useCallback(
    (next) => {
      const s = stateRef.current;
      if (!next || !next.w || !next.h) return;
      const docW = s.doc.settings.width || 1;
      const w = Math.min(Math.max(next.w, docW / MAX_ZOOM), docW / MIN_ZOOM);
      const k = w / next.w;
      const h = next.h * k;
      const cx = next.x + next.w / 2;
      const cy = next.y + next.h / 2;
      setView({ x: cx - w / 2, y: cy - h / 2, w, h });
    },
    [setView],
  );

  const fit = useCallback(() => {
    const s = stateRef.current;
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const pw = s.doc.settings.width;
    const ph = s.doc.settings.height;
    const compact = r.width < 700 || r.height < 360;

const padX = compact ? Math.min(16, r.width * 0.04) : 64;
const padY = compact ? Math.min(16, r.height * 0.04) : 64;

const scale = Math.max(0.01, Math.min(
  (r.width - padX * 2) / pw,
  (r.height - padY * 2) / ph
));

const w = r.width / scale;
const h = r.height / scale;
    applyView({ x: pw / 2 - w / 2, y: ph / 2 - h / 2, w, h });
  }, [applyView]);

  useEffect(() => {
    if (!view && rect.width > 0) fit();
  }, [view, rect.width, fit]);

  const toWorld = useCallback((clientX, clientY, v) => {
    const el = svgRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    const vv = v || stateRef.current.view;
    const scale = Math.min(r.width / vv.w, r.height / vv.h);
    const offsetX = (r.width - vv.w * scale) / 2;
    const offsetY = (r.height - vv.h * scale) / 2;
    return { x: vv.x + (clientX - r.left - offsetX) / scale, y: vv.y + (clientY - r.top - offsetY) / scale };
  }, []);

  // Zoom centré sur un point de l'écran (curseur, milieu du pincement, centre à défaut).
  const zoomAt = useCallback(
    (factor, clientX, clientY) => {
      const s = stateRef.current;
      const v = s.view;
      const svg = svgRef.current;
      if (!v || !svg || !factor) return;
      const r = svg.getBoundingClientRect();
      const px = clientX ?? r.left + r.width / 2;
      const py = clientY ?? r.top + r.height / 2;
      const p = toWorld(px, py, v);
      const w = v.w / factor;
      const h = v.h / factor;
      applyView({ x: p.x - ((p.x - v.x) * w) / v.w, y: p.y - ((p.y - v.y) * h) / v.h, w, h });
    },
    [toWorld, applyView],
  );

  const zoomToPercent = useCallback(
    (percent) => {
      const s = stateRef.current;
      const v = s.view;
      if (!v || !percent) return;
      const w = (s.doc.settings.width * 100) / percent;
      const h = (v.h * w) / v.w;
      applyView({ x: v.x + v.w / 2 - w / 2, y: v.y + v.h / 2 - h / 2, w, h });
    },
    [applyView],
  );

  const centerPage = useCallback(() => {
    const s = stateRef.current;
    const v = s.view;
    if (!v) return;
    applyView({
      ...v,
      x: s.doc.settings.width / 2 - v.w / 2,
      y: s.doc.settings.height / 2 - v.h / 2,
    });
  }, [applyView]);

  const zoomToSelection = useCallback(() => {
    const s = stateRef.current;
    const v = s.view;
    if (!v) return;
    const els = s.page.elements.filter((el) => s.selection.includes(el.id));
    if (!els.length) return;
    const b = unionBounds(els);
    const aspect = (s.rect.width || 1) / (s.rect.height || 1);
    let w = Math.max(b.w, 10) + 80;
    let h = Math.max(b.h, 10) + 80;
    if (w / h > aspect) h = w / aspect;
    else w = h * aspect;
    applyView({ x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h });
  }, [applyView]);

  // Zoom initial choisi dans les paramètres (une seule fois, à l'ouverture).
  useEffect(() => {
    if (!view || initialZoomApplied.current) return;
    initialZoomApplied.current = true;
    const value = Number(initialZoom);
    if (initialZoom === "fit" || !Number.isFinite(value) || value <= 0) return;
    skipFit.current = true;
    zoomToPercent(value);
  }, [view, initialZoom, zoomToPercent]);

  // La disposition change (panneaux, orientation, fenêtre) : le support est
  // réaffiché en entier. L'utilisateur reste ensuite libre de zoomer et de se déplacer.
  useEffect(() => {
    if (!view) return;
    const previous = lastRect.current;
    lastRect.current = { width: rect.width, height: rect.height };
    if (skipFit.current) {
      skipFit.current = false;
      return;
    }
    if (!autoFit) return;
    if (Math.abs(previous.width - rect.width) < 24 && Math.abs(previous.height - rect.height) < 24) return;
    fit();
  }, [rect.width, rect.height, view, autoFit, fit]);

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      fit,
      zoomBy: (factor) => zoomAt(factor),
      zoomTo: zoomToPercent,
      zoomToSelection,
      center: centerPage,
    };
  }, [apiRef, fit, zoomAt, zoomToPercent, zoomToSelection, centerPage]);

  const handleWheel = useCallback(
    (event) => {
      const s = stateRef.current;
      const svg = svgRef.current;
      if (!s.view || !svg) return;
      event.preventDefault();
      const r = svg.getBoundingClientRect();
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY) * 1.5;
      // Geste horizontal du pavé tactile, ou Maj + molette : déplacement de la vue.
      if (!event.ctrlKey && !event.metaKey && (event.shiftKey || horizontal)) {
        const scale = Math.min(r.width / s.view.w, r.height / s.view.h);
        applyView({
          ...s.view,
          x: s.view.x + (event.deltaX + (event.shiftKey ? event.deltaY : 0)) / scale,
          y: s.view.y + (horizontal ? event.deltaY : 0) / scale,
        });
        return;
      }
      // Molette et pincement du pavé tactile : zoom centré sur le curseur.
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      const factor = Math.min(Math.max(Math.exp(-delta * 0.0018), 0.82), 1.22);
      zoomAt(factor, event.clientX, event.clientY);
    },
    [applyView, zoomAt],
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    svg.addEventListener("wheel", handleWheel, { passive: false });
    return () => svg.removeEventListener("wheel", handleWheel);
  }, [handleWheel]);

  /* --------------------------- pincement tactile --------------------------- */

  const pointers = useRef(new Map());
  const pinchRef = useRef(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const down = (event) => {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.current.size !== 2) return;
      dragRef.current = null;
      setVisual({ guides: null, marquee: null, draft: null });
      const [a, b] = Array.from(pointers.current.values());
      pinchRef.current = { dist: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1) };
    };
    const move = (event) => {
      if (!pointers.current.has(event.pointerId)) return;
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (!pinchRef.current || pointers.current.size < 2) return;
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1);
      const factor = dist / pinchRef.current.dist;
      pinchRef.current.dist = dist;
      zoomAt(factor, (a.x + b.x) / 2, (a.y + b.y) / 2);
    };
    const up = (event) => {
      pointers.current.delete(event.pointerId);
      if (pointers.current.size < 2) pinchRef.current = null;
    };
    svg.addEventListener("pointerdown", down);
    svg.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      svg.removeEventListener("pointerdown", down);
      svg.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [zoomAt]);

  useEffect(() => {
    const down = (e) => {
      if (e.code === "Space" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        setSpaceDown(true);
      }
      if (e.key === "Escape") {
        setPolyPoints(null);
        setEditing(null);
      }
      if (e.key === "Enter" && polyPoints && polyPoints.length > 2) {
        finishPolygon();
      }
    };
    const up = (e) => {
      if (e.code === "Space") setSpaceDown(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  });

  /* -------------------------------- snapping ------------------------------- */

  const computeSnap = (bounds, dx, dy, excludeIds) => {
    const s = stateRef.current;
    const threshold = (s.view?.w || 1000) * 0.008;
    const targets = [{ x: 0, y: 0, w: s.doc.settings.width, h: s.doc.settings.height }];
    s.page.elements.forEach((el) => {
      if (excludeIds.includes(el.id) || el.visible === false) return;
      targets.push({ x: el.x, y: el.y, w: el.w, h: el.h });
    });

    const movingX = [bounds.x + dx, bounds.x + bounds.w / 2 + dx, bounds.x + bounds.w + dx];
    const movingY = [bounds.y + dy, bounds.y + bounds.h / 2 + dy, bounds.y + bounds.h + dy];
    const candidatesX = targets.flatMap((t) => [t.x, t.x + t.w / 2, t.x + t.w]);
    const candidatesY = targets.flatMap((t) => [t.y, t.y + t.h / 2, t.y + t.h]);

    let bestX = null;
    let bestY = null;
    movingX.forEach((mx) => {
      candidatesX.forEach((cx) => {
        const diff = cx - mx;
        if (Math.abs(diff) < threshold && (!bestX || Math.abs(diff) < Math.abs(bestX.diff))) {
          bestX = { diff, at: cx };
        }
      });
    });
    movingY.forEach((my) => {
      candidatesY.forEach((cy) => {
        const diff = cy - my;
        if (Math.abs(diff) < threshold && (!bestY || Math.abs(diff) < Math.abs(bestY.diff))) {
          bestY = { diff, at: cy };
        }
      });
    });

    return {
      dx: dx + (bestX ? bestX.diff : 0),
      dy: dy + (bestY ? bestY.diff : 0),
      guides: {
        x: bestX ? [bestX.at] : [],
        y: bestY ? [bestY.at] : [],
      },
    };
  };

  /* ------------------------------- pointer flow ---------------------------- */

  const handleMove = useCallback((event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const s = stateRef.current;
    if (drag.pageId !== s.page.id) return;
    const world = toWorld(event.clientX, event.clientY, s.view);

    if (drag.mode === "pan") {
      const r = svgRef.current.getBoundingClientRect();
      const scale = Math.min(r.width / drag.startView.w, r.height / drag.startView.h);
      s.setView({
        ...drag.startView,
        x: drag.startView.x - (event.clientX - drag.clientX) / scale,
        y: drag.startView.y - (event.clientY - drag.clientY) / scale,
      });
      return;
    }

    if (drag.mode === "move") {
      let dx = world.x - drag.start.x;
      let dy = world.y - drag.start.y;
      if (event.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0;
        else dx = 0;
      }
      let guides = { x: [], y: [] };
      if (s.doc.settings.snap && !event.altKey) {
        const snapped = computeSnap(drag.bounds, dx, dy, drag.ids);
        dx = snapped.dx;
        dy = snapped.dy;
        guides = snapped.guides;
      }
      if (!drag.pushed && Math.hypot(event.clientX-drag.clientX,event.clientY-drag.clientY)<3) return;
      if (!drag.pushed) {
        s.pushHistory();
        drag.pushed = true;
      }
      dx = Math.round(dx*10)/10;
      dy = Math.round(dy*10)/10;
      s.onUpdateElements(
        drag.ids,
        (el) => {
          const origin = drag.originals.find((o) => o.id === el.id);
          return origin && selectableElement(el,s.page) ? { x: origin.x + dx, y: origin.y + dy } : {};
        },
        { history: false },
      );
      setVisual({ guides });
      return;
    }

    if (drag.mode === "resize") {
      const el = drag.element;
      const rot = el.rotation || 0;
      const center = { x: el.x + el.w / 2, y: el.y + el.h / 2 };
      const local = rotatePoint(world.x, world.y, center.x, center.y, -rot);
      let x0 = el.x;
      let y0 = el.y;
      let x1 = el.x + el.w;
      let y1 = el.y + el.h;
      if (drag.handle.includes("w")) x0 = Math.min(local.x, x1 - 10);
      if (drag.handle.includes("e")) x1 = Math.max(local.x, x0 + 10);
      if (drag.handle.includes("n")) y0 = Math.min(local.y, y1 - 10);
      if (drag.handle.includes("s")) y1 = Math.max(local.y, y0 + 10);
      const nw = x1 - x0;
      // Proportions verrouillées (ou Maj) : la poignée d'angle garde le rapport largeur / hauteur.
      if ((el.lockRatio === true || event.shiftKey) && drag.handle.length === 2 && el.w > 0 && el.h > 0) {
        const lockedH = Math.max(10, (nw * el.h) / el.w);
        if (drag.handle.includes("n")) y0 = y1 - lockedH;
        else y1 = y0 + lockedH;
      }
      const nh = y1 - y0;
      const newCenter = rotatePoint((x0 + x1) / 2, (y0 + y1) / 2, center.x, center.y, rot);
      const patch = { x: newCenter.x - nw / 2, y: newCenter.y - nh / 2, w: nw, h: nh };
      if ((el.type === "line" || el.type === "draw") && el.points) {
        const sx = el.w ? nw / el.w : 1;
        const sy = el.h ? nh / el.h : 1;
        patch.points = el.points.map((p) => ({ x: p.x * sx, y: p.y * sy }));
      }
      if (!drag.pushed) {
        s.pushHistory();
        drag.pushed = true;
      }
      s.onUpdateElements([el.id], patch, { history: false });
      return;
    }

    if (drag.mode === "rotate") {
      const el = drag.element;
      const center = { x: el.x + el.w / 2, y: el.y + el.h / 2 };
      let angle = (Math.atan2(world.y - center.y, world.x - center.x) * 180) / Math.PI + 90;
      if (event.shiftKey) angle = Math.round(angle / 15) * 15;
      if (!drag.pushed) {
        s.pushHistory();
        drag.pushed = true;
      }
      s.onUpdateElements([el.id], { rotation: Math.round(angle) }, { history: false });
      return;
    }

    if (drag.mode === "marquee") {
      const box = {
        x: Math.min(drag.start.x, world.x),
        y: Math.min(drag.start.y, world.y),
        w: Math.abs(world.x - drag.start.x),
        h: Math.abs(world.y - drag.start.y),
      };
      if (!drag.rect && Math.hypot(event.clientX-drag.clientX,event.clientY-drag.clientY)<3) return;
      drag.rect = box;
      s.setSelection(marqueeSelection(s.page,box,drag.previous));
      setVisual({ marquee: box });
      return;
    }

    if (drag.mode === "draft") {
      const x = Math.min(drag.start.x, world.x);
      const y = Math.min(drag.start.y, world.y);
      const w = Math.abs(world.x - drag.start.x);
      const h = Math.abs(world.y - drag.start.y);
      const draft = buildDraft(drag.kind, drag.start, { x, y, w, h }, world);
      drag.draft = draft;
      setVisual({ draft });
      return;
    }

    if (drag.mode === "freehand") {
      const points = [...drag.points, { x: world.x - drag.start.x, y: world.y - drag.start.y }];
      drag.points = points;
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const draft = createElement(drag.kind === "highlight" ? "draw" : "draw", {
        layerId: drag.layerId,
        x: drag.start.x + minX,
        y: drag.start.y + minY,
        w: Math.max(1, Math.max(...xs) - minX),
        h: Math.max(1, Math.max(...ys) - minY),
        points: points.map((p) => ({ x: p.x - minX, y: p.y - minY })),
        style: {
          fill: "none",
          stroke: drag.kind === "highlight" ? "#f2c14e" : drag.color,
          strokeWidth: drag.kind === "highlight" ? 18 : 3,
        },
      });
      if (drag.kind === "highlight") draft.opacity = 0.4;
      drag.draft = draft;
      setVisual({ draft });
    }
  }, [toWorld]);

  const buildDraft = (kind, start, box, world) => {
    const s = stateRef.current;
    const layerId = s.page.layers[s.page.layers.length - 1]?.id;
    const common = { layerId };
    if (kind === "line" || kind === "arrow" || kind === "curve") {
      return createElement("line", {
        ...common,
        x: box.x,
        y: box.y,
        w: Math.max(box.w, 1),
        h: Math.max(box.h, 1),
        points: [
          { x: start.x - box.x, y: start.y - box.y },
          { x: world.x - box.x, y: world.y - box.y },
        ],
        arrowEnd: kind !== "line",
        curve: kind === "curve" ? 0.45 : 0,
      });
    }
    if (kind === "shape") {
      return createElement("shape", {
        ...common,
        shape: s.tool === "rect" ? "rect" : s.tool,
        x: box.x,
        y: box.y,
        w: Math.max(box.w, 4),
        h: Math.max(box.h, 4),
        // Nouvelle forme : remplissage blanc, contour visible et modifiable.
        style: { fill: "#ffffff", fillOpacity: 1, stroke: "#2475ED", strokeWidth: 2 },
      });
    }
    return null;
  };

  const finishPolygon = useCallback(() => {
    const s = stateRef.current;
    const points = polyPoints;
    setPolyPoints(null);
    if (!points || points.length < 3) return;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const el = createElement("draw", {
      layerId: s.page.layers[s.page.layers.length - 1]?.id,
      x: minX,
      y: minY,
      w: Math.max(1, Math.max(...xs) - minX),
      h: Math.max(1, Math.max(...ys) - minY),
      points: points.map((p) => ({ x: p.x - minX, y: p.y - minY })),
      closed: true,
      style: { fill: "#ffffff", fillOpacity: 0.85, stroke: "#2475ED", strokeWidth: 2 },
    });
    s.onAddElement(el);
  }, [polyPoints]);

  const handleUp = useCallback((event) => {
    const drag = dragRef.current;
    if (drag && drag.pointerId !== event.pointerId) return;
    const s = stateRef.current;
    dragRef.current = null;
    window.removeEventListener("pointermove", handleMove);
    window.removeEventListener("pointerup", handleUp);
    window.removeEventListener("pointercancel", handleUp);
    if (!drag || drag.pageId !== s.page.id || event.type === "pointercancel") {
      if(drag?.mode==="marquee"&&drag.pageId===s.page.id)s.setSelection(drag.previous);
      setVisual({guides:null,marquee:null,draft:null});
      return;
    }

    if (drag.mode === "marquee" && drag.rect) {
      s.setSelection(marqueeSelection(s.page,drag.rect,drag.previous));
    }

    if (drag.mode === "draft" && drag.draft) {
      const draft = drag.draft;
      const small = Math.abs(draft.w) < 6 && Math.abs(draft.h) < 6;
      if (!small) s.onAddElement(draft);
    }

    if (drag.mode === "freehand" && drag.draft) {
      s.onAddElement(drag.draft);
    }

    setVisual({ guides: null, marquee: null, draft: null });
  }, [handleMove]);

  useEffect(()=>()=>{window.removeEventListener("pointermove",handleMove);window.removeEventListener("pointerup",handleUp);window.removeEventListener("pointercancel",handleUp);dragRef.current=null;},[handleMove,handleUp]);

  const startDrag = (event, drag) => {
    dragRef.current = {...drag,pointerId:event.pointerId,pageId:stateRef.current.page.id,clientX:event.clientX,clientY:event.clientY};
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
  };

  /* -------------------------------- handlers ------------------------------- */

  const handleElementPointerDown = (event, el) => {
    const s = stateRef.current;
    if (event.button !== 0 || pointers.current.size > 1) return;
    if (spaceDown || s.tool === "pan") {
      event.preventDefault();
      startDrag(event, {
        mode: "pan",
        clientX: event.clientX,
        clientY: event.clientY,
        startView: { ...s.view },
      });
      return;
    }
    if (s.tool === "eraser") {
      event.stopPropagation();
      s.onDeleteElements([el.id]);
      return;
    }
    if (s.tool !== "select") return;

    event.stopPropagation();
    const layer = s.page.layers.find((l) => l.id === el.layerId);
    if (el.locked || layer?.locked) {
      s.setSelection([el.id]);
      return;
    }

    let ids = s.selection;
    if (event.shiftKey) {
      ids = s.selection.includes(el.id) ? s.selection.filter((id) => id !== el.id) : [...s.selection, el.id];
    } else if (!s.selection.includes(el.id)) {
      ids = el.groupId
        ? s.page.elements.filter((e) => e.groupId === el.groupId).map((e) => e.id)
        : [el.id];
    }
    ids=movableSelection(s.page,ids).map(e=>e.id);
    s.setSelection(ids);
    if(!ids.includes(el.id))return;

    const start = toWorld(event.clientX, event.clientY, s.view);
    const originals = s.page.elements
      .filter((e) => ids.includes(e.id))
      .map((e) => ({ id: e.id, x: e.x, y: e.y }));
    const selected = s.page.elements.filter((e) => ids.includes(e.id));
    startDrag(event, {
      mode: "move",
      start,
      ids,
      originals,
      bounds: unionBounds(selected),
      pushed: false,
    });
  };

  const handleBackgroundPointerDown = (event) => {
    const s = stateRef.current;
    if (pointers.current.size > 1) return;
    if (event.button === 1 || spaceDown || s.tool === "pan") {
      event.preventDefault();
      startDrag(event, {
        mode: "pan",
        clientX: event.clientX,
        clientY: event.clientY,
        startView: { ...s.view },
      });
      return;
    }
    if (event.button !== 0) return;
    const start = toWorld(event.clientX, event.clientY, s.view);
    const layerId = s.page.layers[s.page.layers.length - 1]?.id;

    // Drag on the background selects objects. Space, middle click and the View tool pan.
    if (s.tool === "select") {
      const previous=event.shiftKey?movableSelection(s.page,s.selection).map(e=>e.id):[];
      s.setSelection(previous);
      startDrag(event,{mode:"marquee",start,previous});
      return;
    }
    if (s.tool === "text") {
      const el = createElement("text", {
        layerId,
        x: start.x,
        y: start.y,
        w: 340,
        h: 60,
        text: "Votre texte",
      });
      s.onAddElement(el);
      setEditing({ id: el.id, nodeId: null });
      return;
    }
    if (s.tool === "polygon") {
      setPolyPoints((prev) => [...(prev || []), start]);
      return;
    }
    if (s.tool === "draw" || s.tool === "highlight") {
      startDrag(event, {
        mode: "freehand",
        start,
        points: [{ x: 0, y: 0 }],
        kind: s.tool,
        color: "#0b1b33",
        layerId,
      });
      return;
    }
    if (["rect", "ellipse", "triangle", "diamond", "star"].includes(s.tool)) {
      startDrag(event, { mode: "draft", kind: "shape", start });
      return;
    }
    if (["line", "arrow", "curve"].includes(s.tool)) {
      startDrag(event, { mode: "draft", kind: s.tool, start });
      return;
    }
    if (s.tool === "eraser") {
      s.setSelection([]);
    }
  };

  const handleDoubleClick = (event, el) => {
    if (el.type === "text") {
      event.stopPropagation();
      setEditing({ id: el.id, nodeId: null });
    }
  };

  // Blocs d'un organigramme ou d'une carte mentale : sélection, glisser, texte.
  const graphApiFor = (el) => ({
    editable: tool === "select" && selection.length === 1 && selection.includes(el.id) && selectableElement(el,page),
    selectedNodeId: editing?.id === el.id ? editing.nodeId : null,
    onEdit: (nodeId) => setEditing({ id: el.id, nodeId }),
    onToggleCollapse: (nodeId) => {
      const nodes = (el.graph?.nodes || []).map((node) =>
        node.id === nodeId ? { ...node, collapsed: !node.collapsed } : node,
      );
      onUpdateElements([el.id], { graph: { ...el.graph, nodes } });
    },
    onChange: (graph) => onUpdateElements([el.id], { graph }),
  });

  // Points libres d'une construction géométrique : déplacement direct sur le support.
  const geometryApiFor = (el) => ({
    editable: tool === "select" && selection.length === 1 && selection.includes(el.id) && selectableElement(el,page),
    onChange: (geometry) => onUpdateElements([el.id], { geometry }),
  });

  /* --------------------------------- render -------------------------------- */

  // Échelle réelle de la vue (px écran par unité du support) : les poignées et les
  // traits de l'interface gardent la même taille quelle que soit la fenêtre.
  const screenScale = view ? Math.min(rect.width / view.w, rect.height / view.h) : 1;
  const unit = 1 / Math.max(screenScale, 0.0001);
  const handleSize = unit * 9;
  const selectedEls = page.elements.filter((el) => selection.includes(el.id));
  const single = selectedEls.length === 1 ? selectedEls[0] : null;
  const editingEl = editing ? page.elements.find((el) => el.id === editing.id) : null;
  const editingNode =
    editingEl?.type === "graph" && editing?.nodeId
      ? (editingEl.graph?.nodes || []).find((node) => node.id === editing.nodeId)
      : null;

  const toScreen = (x, y) => {
    if (!view) return { left: 0, top: 0 };
    const scale = Math.min(rect.width / view.w, rect.height / view.h);
    const offsetX = (rect.width - view.w * scale) / 2;
    const offsetY = (rect.height - view.h * scale) / 2;
    return { left: (x - view.x) * scale + offsetX, top: (y - view.y) * scale + offsetY, scale };
  };

  const editingPos = editingEl
    ? toScreen(editingEl.x + (editingNode?.x || 0), editingEl.y + (editingNode?.y || 0))
    : null;

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden bg-workspace">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage: "radial-gradient(hsl(var(--muted-foreground) / 0.25) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />
      {view ? (
        <svg
          ref={svgRef}
          className="h-full w-full touch-none select-none"
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          preserveAspectRatio="xMidYMid meet"
          onPointerDown={handleBackgroundPointerDown}
          style={{ cursor: spaceDown || tool === "pan" ? "grab" : tool === "select" ? "default" : "crosshair" }}
        >
          <defs>
            <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="#8a97a8" strokeOpacity="0.22" strokeWidth="1" />
            </pattern>
            <filter id="pageShadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="4" stdDeviation="10" floodColor="#0F172A" floodOpacity="0.13" />
            </filter>
          </defs>

          <rect
            x={0}
            y={0}
            width={doc.settings.width}
            height={doc.settings.height}
            fill={page.background || doc.settings.background || "#ffffff"}
            filter="url(#pageShadow)"
          />
          {doc.settings.grid ? (
            <rect x={0} y={0} width={doc.settings.width} height={doc.settings.height} fill="url(#gridPattern)" pointerEvents="none" />
          ) : null}

          {page.layers.map((layer) => (
            <g key={layer.id} opacity={layer.visible === false ? 0 : layer.opacity ?? 1} pointerEvents={layer.visible === false ? "none" : "auto"}>
              {page.elements
                .filter((el) => el.layerId === layer.id)
                .map((raw) => resolveChartElement(raw, page.elements))
                .map((el) => (
                  <ElementRenderer
                    key={el.id}
                    el={el}
                    paintMode={tool === "select" && selection.length === 1 && selection.includes(el.id) && selectableElement(el,page)}
                    territoryMode={territoryMode}
                    onTerritoryClick={onTerritoryPaint}
                    onPointerDown={layer.locked ? undefined : handleElementPointerDown}
                    onDoubleClick={handleDoubleClick}
                    graphApi={el.type === "graph" ? graphApiFor(el) : undefined}
                    geometryApi={el.type === "geometry" ? geometryApiFor(el) : undefined}
                    animationStyle={
                      animation && animation.id === el.id && el.animations?.length
                        ? animationStyleFor(animation.animation, animation.key)
                        : undefined
                    }
                  />
                ))}
            </g>
          ))}

          {/* elements with unknown layer fallback */}
          {page.elements
            .filter((el) => !page.layers.some((l) => l.id === el.layerId))
            .map((raw) => resolveChartElement(raw, page.elements))
            .map((el) => (
              <ElementRenderer
                key={el.id}
                el={el}
                onPointerDown={handleElementPointerDown}
                onDoubleClick={handleDoubleClick}
                graphApi={el.type === "graph" ? graphApiFor(el) : undefined}
                geometryApi={el.type === "geometry" ? geometryApiFor(el) : undefined}
              />
            ))}

          {visual.draft ? <ElementRenderer el={visual.draft} /> : null}

          {polyPoints && polyPoints.length ? (
            <g data-ui="overlay" pointerEvents="none">
              <polyline
                points={polyPoints.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="rgba(37,99,235,0.10)"
                stroke="#2475ED"
                strokeWidth={unit * 2}
                strokeDasharray={`${unit * 6} ${unit * 4}`}
              />
              {polyPoints.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={unit * 4} fill="#ffffff" stroke="#2475ED" strokeWidth={unit * 2} />
              ))}
            </g>
          ) : null}

          {/* selection overlay */}
          <g data-ui="overlay" pointerEvents="none">
            {visual.marquee ? (
              <rect
                x={visual.marquee.x}
                y={visual.marquee.y}
                width={visual.marquee.w}
                height={visual.marquee.h}
                fill="rgba(37,99,235,0.07)"
                stroke="#2475ED"
                strokeWidth={unit}
                strokeDasharray={`${unit * 5} ${unit * 4}`}
              />
            ) : null}

            {visual.guides?.x?.map((x, i) => (
              <line key={`gx${i}`} x1={x} y1={view.y} x2={x} y2={view.y + view.h} stroke="#12CBE8" strokeWidth={unit} strokeDasharray={`${unit * 4} ${unit * 4}`} />
            ))}
            {visual.guides?.y?.map((y, i) => (
              <line key={`gy${i}`} x1={view.x} y1={y} x2={view.x + view.w} y2={y} stroke="#12CBE8" strokeWidth={unit} strokeDasharray={`${unit * 4} ${unit * 4}`} />
            ))}

            {selectedEls.map((el) => (
              <g key={`sel-${el.id}`} transform={`translate(${el.x} ${el.y}) rotate(${el.rotation || 0} ${el.w / 2} ${el.h / 2})`}>
                <rect
                  width={el.w}
                  height={el.h}
                  fill="none"
                  stroke="#2475ED"
                  strokeWidth={unit * 1.2}
                  strokeDasharray={el.locked ? `${unit * 5} ${unit * 4}` : undefined}
                />
              </g>
            ))}
          </g>

          {single && selectableElement(single,page) ? (
            <g data-ui="overlay">
              {(() => {
                const rot = single.rotation || 0;
                const cx = single.x + single.w / 2;
                const cy = single.y + single.h / 2;
                const corners = HANDLES.map(([id, fx, fy]) => ({
                  id,
                  point: rotatePoint(single.x + single.w * fx, single.y + single.h * fy, cx, cy, rot),
                }));
                const rotatePointPos = rotatePoint(cx, single.y - unit * 26, cx, cy, rot);
                return (
                  <g>
                    {/* Invisible hit area on hover-capable devices; touch keeps a visible control. */}
                    <g className="group/rotation cursor-grab" onPointerDown={(event) => {
                      event.stopPropagation();
                      startDrag(event, { mode: "rotate", element: { ...single }, pushed: false });
                    }}>
                      <circle cx={rotatePointPos.x} cy={rotatePointPos.y} r={unit * 15} fill="transparent" pointerEvents="all" />
                      <g pointerEvents="none" className="opacity-0 group-hover/rotation:opacity-100 group-active/rotation:opacity-100 [@media(hover:none)]:opacity-100">
                        <line x1={rotatePointPos.x} y1={rotatePointPos.y}
                          x2={rotatePoint(cx, single.y, cx, cy, rot).x}
                          y2={rotatePoint(cx, single.y, cx, cy, rot).y}
                          stroke="#2475ED" strokeWidth={unit} />
                        <circle cx={rotatePointPos.x} cy={rotatePointPos.y} r={handleSize * 0.9} fill="#ffffff" stroke="#2475ED" strokeWidth={unit * 1.3} />
                        <g transform={`translate(${rotatePointPos.x} ${rotatePointPos.y}) scale(${unit})`}>
                          <path d="M4 -2 A4.5 4.5 0 1 0 3 4 M4 -5 V-1 H0" stroke="#111111" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                        </g>
                      </g>
                    </g>
                    {corners.map(({ id, point }) => (
                      <rect
                        key={id}
                        x={point.x - handleSize / 2}
                        y={point.y - handleSize / 2}
                        width={handleSize}
                        height={handleSize}
                        rx={unit}
                        fill="#ffffff"
                        stroke="#2475ED"
                        strokeWidth={unit * 1.3}
                        style={{
                          cursor:
                            id === "n" || id === "s" ? "ns-resize" : id === "e" || id === "w" ? "ew-resize" : id === "ne" || id === "sw" ? "nesw-resize" : "nwse-resize",
                        }}
                        onPointerDown={(event) => {
                          event.stopPropagation();
                          startDrag(event, { mode: "resize", handle: id, element: { ...single }, pushed: false });
                        }}
                      />
                    ))}
                  </g>
                );
              })()}
            </g>
          ) : null}
        </svg>
      ) : null}

      {editingEl && editingPos ? (
        <textarea
          autoFocus
          value={editingNode ? editingNode.text || "" : editingEl.text || ""}
          onChange={(event) => {
            if (editingNode) {
              const nodes = (editingEl.graph?.nodes || []).map((node) =>
                node.id === editingNode.id ? { ...node, text: event.target.value } : node,
              );
              onUpdateElements([editingEl.id], { graph: { ...editingEl.graph, nodes } }, { history: false });
            } else {
              onUpdateElements([editingEl.id], { text: event.target.value }, { history: false });
            }
          }}
          onBlur={() => setEditing(null)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setEditing(null);
          }}
          className="absolute resize-none rounded border border-primary bg-card p-1 text-foreground shadow-pop outline-none"
          style={{
            left: editingPos.left,
            top: editingPos.top,
            width: Math.max(80, (editingNode?.w || editingEl.w) * editingPos.scale),
            minHeight: Math.max(30, (editingNode?.h || editingEl.h) * editingPos.scale),
            fontSize: (editingNode ? 16 : editingEl.style.fontSize || 20) * editingPos.scale,
            fontFamily: editingEl.style.fontFamily,
            fontWeight: editingNode ? "600" : editingEl.style.fontWeight,
            textAlign: editingNode ? "center" : editingEl.style.align,
            lineHeight: 1.25,
            }}
            />
            ) : null}
            <CanvasScrollbars
            view={view}
            setView={setView}
            rect={rect}
            width={doc.settings.width}
            height={doc.settings.height}
            />
            </div>
  );
}