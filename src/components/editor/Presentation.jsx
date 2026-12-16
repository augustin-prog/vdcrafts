import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { movePage, pageTransitionClass, presentationKey } from "@/lib/ui-motion.js";
import {
  ChevronLeft,
  ChevronRight,
  X,
  MousePointer2,
  Pencil,
  Eraser,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Save,
  Eye,
  EyeOff,
  Layers,
  Maximize2,
  Play,
  Pause,
  Timer,
  FileText,
  Maximize,
  Minimize,
} from "lucide-react";
import { createElement, rotatePoint } from "@/lib/editor/model";
import QuizPlayer from "./quiz/QuizPlayer";
import { resolveChartElement } from "@/lib/editor/dataModel";
import { animationStyleFor, createRuntime, resolveRuntimeElements, runActions, runtimeFromStep } from "@/lib/editor/runtime";
import ElementRenderer from "./ElementRenderer";
import { cn } from "@/lib/utils";

// Raccourcis saisis en français ou en anglais : « Entrée », « Espace », « flèche droite »…
const KEY_ALIASES = {
  space: "space",
  espace: "space",
  enter: "enter",
  entrée: "enter",
  entree: "enter",
  return: "enter",
  "↵": "enter",
  escape: "escape",
  échap: "escape",
  echap: "escape",
  esc: "escape",
  tab: "tab",
  tabulation: "tab",
  backspace: "backspace",
  retour: "backspace",
  delete: "delete",
  suppr: "delete",
  supprimer: "delete",
  arrowright: "arrowright",
  "flèche droite": "arrowright",
  "fleche droite": "arrowright",
  arrowleft: "arrowleft",
  "flèche gauche": "arrowleft",
  "fleche gauche": "arrowleft",
  arrowup: "arrowup",
  "flèche haut": "arrowup",
  "fleche haut": "arrowup",
  arrowdown: "arrowdown",
  "flèche bas": "arrowdown",
  "fleche bas": "arrowdown",
};

function normalizeKey(raw) {
  if (raw === " " || raw === "Spacebar") return "space";
  const value = String(raw ?? "").trim().toLowerCase();
  if (!value) return "";
  return KEY_ALIASES[value] || value;
}

export default function Presentation({ doc, title, onExit, onSaveChanges, readOnly=false }) {
  const [{index:pageIndex,direction},setPageState]=useState({index:0,direction:"forward"});
  const setPageIndex=useCallback(index=>setPageState(previous=>movePage(previous,index)),[]);
  const [stepIndex, setStepIndex] = useState(0);
  const [runtime, setRuntime] = useState(() => createRuntime());
  const [view, setView] = useState(null);
  const [rect, setRect] = useState({ width: 1200, height: 700 });
  const [popup, setPopup] = useState(null);
  const [tool, setTool] = useState("select");
  const [color, setColor] = useState("#c8433f");
  const [showToolbar, setShowToolbar] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [animationTick, setAnimationTick] = useState(0);
  const [animating, setAnimating] = useState(null);
  const [showLayers, setShowLayers] = useState(false);
  const [chrome, setChrome] = useState(true);
  // Mode sans interface : uniquement la création, pour une démonstration ou un enregistrement.
  const [clean, setClean] = useState(false);
  const chromeOn = chrome && !clean;
  const [auto, setAuto] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const runtimeRef = useRef(runtime);
  runtimeRef.current = runtime;
  const elementsRef = useRef([]);
  const movedRef = useRef(false);
  const lastPageRef = useRef(pageIndex);
  useEffect(()=>{wrapRef.current?.focus({preventScroll:true});},[]);

  // Source de vérité synchrone : deux interactions déclenchées dans le même tick
  // (clics rapprochés, minuteurs) ne s'écrasent plus l'une l'autre.
  const commitRuntime = useCallback((updater) => {
    const next = typeof updater === "function" ? updater(runtimeRef.current) : updater;
    runtimeRef.current = next;
    setRuntime(next);
    return next;
  }, []);

  // Les commandes s'effacent quand la souris ne bouge plus, et reviennent au moindre mouvement.
  useEffect(() => {
    let timer;
    const wake = () => {
      setChrome(true);
      clearTimeout(timer);
      timer = setTimeout(() => setChrome(false), 3000);
    };
    window.addEventListener("pointermove", wake);
    window.addEventListener("keydown", wake);
    wake();
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  const page = doc.pages[Math.min(pageIndex, doc.pages.length - 1)];
  const steps = page.steps || [];
  const step = stepIndex > 0 ? steps[stepIndex - 1] : null;

  // Chronomètre de séance et plein écran.
  useEffect(() => {
    const id = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else wrapRef.current?.requestFullscreen?.();
  };

  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  // Défilement automatique : la durée est réglée diapositive par diapositive (0 = manuel).
  useEffect(() => {
    if (!auto || popup) return undefined;
    const delay = Number(page.advance || 0) * 1000;
    if (delay <= 0) return undefined;
    const id = setTimeout(() => {
      if (stepIndex < steps.length) setStepIndex(stepIndex + 1);
      else if (pageIndex < doc.pages.length - 1) {
        setPageIndex(pageIndex + 1);
        setStepIndex(0);
      } else {
        setAuto(false);
      }
    }, delay);
    return () => clearTimeout(id);
  }, [auto, popup, page.advance, pageIndex, stepIndex, steps.length, doc.pages.length]);

  const elements = useMemo(
    () => resolveRuntimeElements(page, runtime).map((el) => resolveChartElement(el, page.elements)),
    [page, runtime],
  );
  elementsRef.current = elements;
  const visibleLayers = page.layers.filter((l) => !(runtime.layerHidden[l.id] ?? l.visible === false));

  const fit = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pw = doc.settings.width;
    const ph = doc.settings.height;
    const scale = Math.min(r.width / pw, r.height / ph);
    const w = r.width / Math.max(scale, 0.01);
    const h = r.height / Math.max(scale, 0.01);
    setView({ x: pw / 2 - w / 2, y: ph / 2 - h / 2, w, h });
  }, [doc.settings]);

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

  useEffect(() => {
    fit();
  }, [fit, pageIndex]);

  const toWorld = useCallback(
    (clientX, clientY) => {
      const el = svgRef.current;
      if (!el || !view) return { x: 0, y: 0 };
      const r = el.getBoundingClientRect();
      const scale = Math.min(r.width / view.w, r.height / view.h);
      const offsetX = (r.width - view.w * scale) / 2;
      const offsetY = (r.height - view.h * scale) / 2;
      return { x: view.x + (clientX - r.left - offsetX) / scale, y: view.y + (clientY - r.top - offsetY) / scale };
    },
    [view],
  );

  const triggerAnimation = useCallback((elementId) => {
    const el = page.elements.find((e) => e.id === elementId);
    const anim = el?.animations?.[0];
    if (!anim) return;
    setAnimating({ id: elementId, animation: anim, key: Date.now() });
    setAnimationTick((t) => t + 1);
    setTimeout(() => setAnimating(null), (anim.delay || 0) + (anim.duration || 800) + 60);
  }, [page.elements]);

  const applyNav = useCallback(
    (nav) => {
      if (!nav) return;
      if (nav.reset) {
        commitRuntime(createRuntime());
        setStepIndex(0);
        setPopup(null);
        fit();
      }
      if (Number.isFinite(nav.pageIndex)) {
        setPageIndex(Math.max(0, Math.min(Math.trunc(nav.pageIndex), doc.pages.length - 1)));
        setStepIndex(0);
      }
      if (Number.isFinite(nav.stepIndex)) setStepIndex(Math.max(0, Math.min(Math.trunc(nav.stepIndex) + 1, steps.length)));
      if (nav.zoomTo) {
        const el = elementsRef.current.find((e) => e.id === nav.zoomTo);
        if (el) {
          const pad = 60;
          setView({ x: el.x - pad, y: el.y - pad, w: el.w + pad * 2, h: el.h + pad * 2 });
        }
      }
      if (nav.animate) triggerAnimation(nav.animate);
    },
    [doc.pages.length, steps.length, fit, triggerAnimation],
  );

  // État de départ de l'étape, puis déclencheurs « passage à une étape » et « après un délai ».
  useEffect(() => {
    const currentPage = doc.pages[Math.min(pageIndex, doc.pages.length - 1)];
    const samePage = lastPageRef.current === pageIndex;
    lastPageRef.current = pageIndex;

    const base = runtimeFromStep(step);
    // les annotations au crayon suivent les étapes d'une même page, pas les changements de page
    base.extra = samePage ? runtimeRef.current.extra : [];
    commitRuntime(base);
    setPopup(null);
    setAnimationTick((t) => t + 1);

    const onStep = [];
    const delayed = [];
    currentPage.elements.forEach((el) => {
      (el.interactions || []).forEach((interaction) => {
        if (interaction.disabled) return;
        if (interaction.trigger === "delay") delayed.push(interaction);
        if (interaction.trigger === "step" && stepIndex > 0) {
          const wanted = interaction.step === undefined || interaction.step === null ? null : Number(interaction.step);
          if (wanted === null || wanted === stepIndex - 1) onStep.push(interaction);
        }
      });
    });

    if (onStep.length) {
      let current = base;
      let nav = null;
      onStep.forEach((interaction) => {
        const result = runActions(current, interaction.actions, currentPage);
        current = result.runtime;
        nav = { ...(nav || {}), ...(result.nav || {}) };
      });
      commitRuntime(current);
      if (current.popup) setPopup(current.popup);
      // le changement d'étape est ignoré ici : deux étapes qui se renvoient l'une à l'autre boucleraient
      if (nav) applyNav({ ...nav, stepIndex: undefined });
    }

    const timers = delayed.map((interaction) =>
      setTimeout(
        () => {
          const result = runActions(runtimeRef.current, interaction.actions, currentPage);
          commitRuntime(result.runtime);
          if (result.runtime.popup) setPopup(result.runtime.popup);
          if (result.nav) applyNav(result.nav);
        },
        Math.max(0, Number(interaction.delay ?? 1000)),
      ),
    );

    return () => timers.forEach(clearTimeout);
  }, [pageIndex, stepIndex, doc.pages, step, applyNav, commitRuntime]);

  const fire = useCallback(
    (interactions, trigger) => {
      const list = (interactions || []).filter((i) => i.trigger === trigger && !i.disabled);
      if (!list.length) return false;
      let current = runtimeRef.current;
      let nav = null;
      list.forEach((interaction) => {
        const result = runActions(current, interaction.actions, page);
        current = result.runtime;
        nav = { ...(nav || {}), ...(result.nav || {}) };
      });
      commitRuntime(current);
      setDirty(true);
      if (current.popup) setPopup(current.popup);
      applyNav(nav);
      return true;
    },
    [page, applyNav, commitRuntime],
  );

  useEffect(() => {
    const onKey = (event) => {
      const target = event.target;
      const typing = Boolean(target?.isContentEditable || target?.closest?.("input,textarea,select,[role=slider],[role=combobox],[role=listbox],[role=spinbutton],[role=textbox]"));
      const button = Boolean(target?.closest?.("button,[role=button],a[href]"));
      if(event.defaultPrevented||event.isComposing)return;

      if (event.key === "Escape") {
        if (popup) {
          setPopup(null);
          return;
        }
        // Sortir d'abord du mode sans interface, puis de la présentation.
        if (clean) {
          setClean(false);
          setShowToolbar(true);
          setChrome(true);
          return;
        }
        onExit();
        return;
      }

      const action=presentationKey(event.key,{editing:typing,button,popup:Boolean(popup),modified:event.ctrlKey||event.metaKey||event.altKey||event.shiftKey});
      if(action){
        event.preventDefault();
        if(action==="next-step"&&stepIndex<steps.length){setStepIndex(stepIndex+1);return;}
        const next=pageIndex+(action==="previous-page"?-1:1);
        if(next>=0&&next<doc.pages.length){setPageIndex(next);setStepIndex(0);}
        return;
      }
      if(typing||button||popup||event.ctrlKey||event.metaKey||event.altKey)return;
      const pressed = normalizeKey(event.key);
      if (!pressed) return;
      page.elements.forEach((el) => {
        (el.interactions || []).forEach((interaction) => {
          if (interaction.disabled) return;
          if (interaction.trigger === "key" && normalizeKey(interaction.key) === pressed) {
            fire([interaction], "key");
          }
        });
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit, popup, clean, stepIndex, steps.length, pageIndex, doc.pages.length, page.elements, fire]);

  const handleWheel = (event) => {
    if (!view) return;
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) {
      const factor = event.deltaY > 0 ? 0.92 : 1.08;
      const p = toWorld(event.clientX, event.clientY);
      const w = view.w / factor;
      const h = view.h / factor;
      setView({ x: p.x - ((p.x - view.x) * w) / view.w, y: p.y - ((p.y - view.y) * h) / view.h, w, h });
    } else {
      const el = svgRef.current.getBoundingClientRect();
      const scale = Math.min(el.width / view.w, el.height / view.h);
      setView({ ...view, x: view.x + event.deltaX / scale, y: view.y + event.deltaY / scale });
    }
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    svg.addEventListener("wheel", handleWheel, { passive: false });
    return () => svg.removeEventListener("wheel", handleWheel);
  });

  const elementDown = (event, el) => {
    movedRef.current = false;
    if (tool !== "select") return;
    event.stopPropagation();
    const start = toWorld(event.clientX, event.clientY);
    const startClient = { x: event.clientX, y: event.clientY };
    const origin = { x: el.x, y: el.y };
    dragRef.current = { id: el.id, start, origin };
    const move = (e) => {
      // un simple clic ne doit pas déplacer l'élément ni être pris pour un glisser
      if (!movedRef.current && Math.hypot(e.clientX - startClient.x, e.clientY - startClient.y) < 4) return;
      movedRef.current = true;
      const p = toWorld(e.clientX, e.clientY);
      commitRuntime((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [el.id]: {
            ...(prev.overrides[el.id] || {}),
            x: origin.x + (p.x - start.x),
            y: origin.y + (p.y - start.y),
          },
        },
      }));
      setDirty(true);
    };
    const up = () => {
      dragRef.current = null;
      window.removeEventListener("pointermove", move);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
  };

  const backgroundDown = (event) => {
    if (tool !== "draw") return;
    const start = toWorld(event.clientX, event.clientY);
    let points = [{ x: 0, y: 0 }];
    const move = (e) => {
      const p = toWorld(e.clientX, e.clientY);
      points = [...points, { x: p.x - start.x, y: p.y - start.y }];
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      if (points.length < 2) return;
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const annotation = createElement("draw", {
        x: start.x + minX,
        y: start.y + minY,
        w: Math.max(1, Math.max(...xs) - minX),
        h: Math.max(1, Math.max(...ys) - minY),
        points: points.map((p) => ({ x: p.x - minX, y: p.y - minY })),
        style: { fill: "none", stroke: color, strokeWidth: 3 },
      });
      commitRuntime((prev) => ({ ...prev, extra: [...prev.extra, annotation] }));
      setDirty(true);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
  };

  const saveChanges = () => {
    if(readOnly||!onSaveChanges)return;
    const pages = doc.pages.map((p, i) => {
      if (i !== pageIndex) return p;
      return {
        ...p,
        elements: p.elements
          .map((el) => {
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
          })
          .concat(runtime.extra),
      };
    });
    onSaveChanges?.({ ...doc, pages });
    setDirty(false);
  };

  const transitionClass=pageTransitionClass(page.transition,direction);

  const toScreenBox = (el) => {
    if (!view) return null;
    const scale = Math.min(rect.width / view.w, rect.height / view.h);
    const offsetX = (rect.width - view.w * scale) / 2;
    const offsetY = (rect.height - view.h * scale) / 2;
    return {
      left: (el.x - view.x) * scale + offsetX,
      top: (el.y - view.y) * scale + offsetY,
      width: el.w * scale,
      height: el.h * scale,
      scale,
    };
  };

  // Un seul rendu par élément : mêmes déclencheurs pour tous, quel que soit le calque.
  const renderElement = (el) => (
    <g
      key={`${el.id}-${animationTick}`}
      onClick={() => {
        if (movedRef.current) return;
        const fired = fire(el.interactions, "click");
        if (!fired && el.popup) setPopup(el.popup);
      }}
      onDoubleClick={() => fire(el.interactions, "dblclick")}
      onPointerEnter={() => fire(el.interactions, "hover")}
      onPointerDown={(event) => elementDown(event, el)}
      style={{ cursor: tool === "select" ? "pointer" : "crosshair" }}
    >
      <ElementRenderer
        el={el}
        animationStyle={
          animating?.id === el.id
            ? animationStyleFor(animating.animation)
            : el.animations?.length
              ? animationStyleFor(
                  el.animations.find((anim) => anim.trigger !== "manual") || null, `${stepIndex}-${animationTick}`)
              : undefined
        }
      />
    </g>
  );

  return (
    <div ref={wrapRef} tabIndex={-1} className="fixed inset-0 z-50 flex flex-col bg-[#101827] outline-none">
      <div
        className={cn(
          "absolute inset-x-0 top-0 z-30 flex items-center gap-2 px-4 py-2.5 text-white/80 transition-opacity duration-200",
          chromeOn ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        style={{ background: "linear-gradient(to bottom, rgba(11,18,32,0.94), rgba(11,18,32,0))" }}
      >
        <span className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-white/35 md:inline">Présentation</span>
        <span className="min-w-0 truncate text-[12.5px] font-semibold text-white/90">{title}</span>
        <span className="ml-auto text-[11px] tabular-nums text-white/45">
          {page.name} · étape {stepIndex + 1}/{steps.length + 1}
        </span>
        <span className="hidden items-center gap-1 text-[11px] tabular-nums text-white/45 sm:flex">
          <Timer className="h-3 w-3" /> {clock}
        </span>
        <button
          type="button"
          onClick={() => setAuto((value) => !value)}
          className={cn(
            "rounded-md p-1.5 transition-colors",
            auto ? "bg-brand-green/25 text-brand-green" : "text-white/60 hover:bg-white/10 hover:text-white",
          )}
          title={auto ? "Arrêter le défilement automatique" : "Défilement automatique (durée réglée par diapositive)"}
        >
          {auto ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
        {!readOnly&&<button
          type="button"
          onClick={() => setShowNotes((value) => !value)}
          className={cn(
            "rounded-md p-1.5 transition-colors",
            showNotes ? "bg-white/20 text-white" : "text-white/60 hover:bg-white/10 hover:text-white",
          )}
          title="Notes du présentateur"
        >
          <FileText className="h-3.5 w-3.5" />
        </button>}
        <button
          type="button"
          onClick={() => {
            setClean(true);
            setShowToolbar(false);
            setChrome(false);
          }}
          className="rounded-md p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          title="Mode sans interface : uniquement la création (Échap pour sortir)"
        >
          <EyeOff className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="rounded-md p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          title={fullscreen ? "Quitter le plein écran" : "Plein écran"}
        >
          {fullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
        </button>
        {dirty && !readOnly && onSaveChanges ? (
          <button
            type="button"
            onClick={saveChanges}
            className="flex items-center gap-1.5 rounded-md bg-success px-2.5 py-1 text-[10.5px] font-bold text-success-foreground transition-opacity hover:opacity-90"
            title="Enregistrer les modifications de la séance dans le projet"
          >
            <Save className="h-3 w-3" /> Enregistrer
          </button>
        ) : (
          <span className="hidden text-[10px] text-white/35 sm:inline">Modifications temporaires</span>
        )}
        <button
          type="button"
          onClick={onExit}
          className="rounded-md p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          title="Quitter (Échap)"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {view ? (
          <svg
            key={`page-${pageIndex}`}
            ref={svgRef}
            className={cn("h-full w-full touch-none", transitionClass)}
            viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
            preserveAspectRatio="xMidYMid meet"
            onPointerDown={backgroundDown}
            style={{ cursor: tool === "draw" ? "crosshair" : "default" }}
          >
            <rect x={-4000} y={-4000} width={12000} height={12000} fill="#101827" />
            <rect
              x={0}
              y={0}
              width={doc.settings.width}
              height={doc.settings.height}
              fill={page.background || "#ffffff"}
              rx={4}
            />
            {visibleLayers.map((layer) => (
              <g key={layer.id} opacity={layer.opacity ?? 1}>
                {elements
                  .filter((el) => el.layerId === layer.id && el.visible !== false && el.type !== "quiz")
                  .map(renderElement)}
              </g>
            ))}
            {elements
              .filter((el) => !page.layers.some((l) => l.id === el.layerId) && el.visible !== false && el.type !== "quiz")
              .map(renderElement)}
            {runtime.extra.map((el) => (
              <ElementRenderer key={el.id} el={el} />
            ))}
          </svg>
        ) : null}

        {view
          ? elements
              .filter(
                (el) =>
                  el.type === "quiz" && el.visible !== false && visibleLayers.some((layer) => layer.id === el.layerId),
              )
              .map((el) => {
                const box = toScreenBox(el);
                if (!box) return null;
                return (
                  <div
                    key={el.id}
                    className="absolute"
                    style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
                  >
                    <QuizPlayer
                      quiz={el.quiz}
                      scale={box.scale}
                      onNavigate={(target) => applyNav({ pageIndex: target })}
                    />
                  </div>
                );
              })
          : null}

        {showLayers && !clean ? (
          <div className="absolute right-3 top-3 w-52 rounded-lg border border-white/10 bg-[#101b2e] p-2 text-white shadow-2xl">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-white/50">Calques</p>
            {page.layers.map((layer) => {
              const hidden = runtime.layerHidden[layer.id] ?? layer.visible === false;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => {
                    commitRuntime((prev) => ({
                      ...prev,
                      layerHidden: { ...prev.layerHidden, [layer.id]: !hidden },
                    }));
                    setDirty(true);
                  }}
                  className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-[11px] hover:bg-white/10"
                >
                  {hidden ? <EyeOff className="h-3 w-3 text-white/40" /> : <Eye className="h-3 w-3 text-brand-green" />}
                  <span className="truncate">{layer.name}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {showNotes && !clean && !readOnly ? (
          <div className="absolute bottom-20 left-1/2 z-20 w-[min(560px,90%)] -translate-x-1/2 rounded-xl border border-white/10 bg-[#111C2E]/95 p-3 text-white/80 shadow-float backdrop-blur">
            <p className="mb-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/40">
              Notes du présentateur
            </p>
            <p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-[12px] leading-relaxed">
              {page.notes || "Aucune note pour cette diapositive."}
            </p>
          </div>
        ) : null}

        {popup ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-6" onClick={() => setPopup(null)}>
            <div
              className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-card p-6 text-foreground shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-xl font-extrabold tracking-tight">{popup.title}</h3>
                <button type="button" onClick={() => setPopup(null)} className="rounded-md p-1 hover:bg-muted">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {popup.image ? <img src={popup.image} alt="" className="mt-3 max-h-64 w-full rounded-lg object-cover" /> : null}
              {popup.text ? <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{popup.text}</p> : null}
            </div>
          </div>
        ) : null}

        {clean ? null : !showToolbar ? (
          <button
            type="button"
            onClick={() => setShowToolbar(true)}
            className={cn(
              "absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold text-white/75 backdrop-blur transition-opacity hover:bg-white/20",
              chromeOn ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            Afficher la barre d'outils
          </button>
        ) : (
          <div
            className={cn(
              "absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-xl border border-white/10 bg-[#111C2E]/95 px-2 py-1.5 shadow-float backdrop-blur transition-opacity duration-200",
              chromeOn ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <button
              type="button"
              onClick={() => {if(stepIndex>0)setStepIndex(stepIndex-1);else if(pageIndex>0){setPageIndex(pageIndex-1);setStepIndex(0);}}}
              className="rounded-full p-1.5 text-white/70 hover:bg-white/10"
              title="Étape précédente (← : diapositive précédente)"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[74px] text-center text-[10px] font-semibold text-white/70">
              Étape {stepIndex + 1}/{steps.length + 1}
            </span>
            <button
              type="button"
              onClick={() => {
                if (stepIndex < steps.length) setStepIndex(stepIndex + 1);
                else if (pageIndex < doc.pages.length - 1) {
                  setPageIndex(pageIndex + 1);
                  setStepIndex(0);
                }
              }}
              className="rounded-full p-1.5 text-white/70 hover:bg-white/10"
              title="Étape suivante (→ : diapositive suivante, espace : étape)"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <span className="mx-1 h-4 w-px bg-white/15" />

            <button
              type="button"
              onClick={() => setTool("select")}
              className={cn("rounded-full p-1.5", tool === "select" ? "bg-white/20 text-white" : "text-white/60 hover:bg-white/10")}
              title="Déplacer les éléments"
            >
              <MousePointer2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setTool("draw")}
              className={cn("rounded-full p-1.5", tool === "draw" ? "bg-white/20 text-white" : "text-white/60 hover:bg-white/10")}
              title="Annoter au crayon"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                commitRuntime((prev) => ({ ...prev, extra: [] }));
                setDirty(true);
              }}
              className="rounded-full p-1.5 text-white/60 hover:bg-white/10"
              title="Effacer les annotations"
            >
              <Eraser className="h-4 w-4" />
            </button>

            <span className="mx-1 h-4 w-px bg-white/15" />

            {["#c8433f", "#1d4ed8", "#0e9f8a", "#0b1b33"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  setTool("draw");
                }}
                className={cn("h-4 w-4 rounded-full border border-white/30", color === c && "ring-2 ring-white/60")}
                style={{ background: c }}
                title="Couleur d'annotation"
              />
            ))}

            <span className="mx-1 h-4 w-px bg-white/15" />

            <button type="button" onClick={() => setView((v) => v && { ...v, w: v.w / 1.15, h: v.h / 1.15 })} className="rounded-full p-1.5 text-white/60 hover:bg-white/10" title="Zoomer">
              <ZoomIn className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setView((v) => v && { ...v, w: v.w * 1.15, h: v.h * 1.15 })} className="rounded-full p-1.5 text-white/60 hover:bg-white/10" title="Dézoomer">
              <ZoomOut className="h-4 w-4" />
            </button>
            <button type="button" onClick={fit} className="rounded-full p-1.5 text-white/60 hover:bg-white/10" title="Ajuster">
              <Maximize2 className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setShowLayers((v) => !v)} className="rounded-full p-1.5 text-white/60 hover:bg-white/10" title="Calques">
              <Layers className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                commitRuntime(createRuntime());
                setStepIndex(0);
                setPopup(null);
                fit();
                setDirty(false);
              }}
              className="rounded-full p-1.5 text-white/60 hover:bg-white/10"
              title="Revenir à l'état initial"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowToolbar(false)}
              className="rounded-full p-1.5 text-white/60 hover:bg-white/10"
              title="Masquer la barre d'outils"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {clean ? (
          <button
            type="button"
            onClick={() => {
              setClean(false);
              setShowToolbar(true);
              setChrome(true);
            }}
            className={cn(
              "absolute right-3 top-3 z-40 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/80 backdrop-blur transition-opacity duration-200 hover:bg-white/20",
              chrome ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            Quitter le mode sans interface (Échap)
          </button>
        ) : null}
      </div>
    </div>
  );
}