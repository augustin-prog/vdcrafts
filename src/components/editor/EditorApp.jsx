import { movableSelection } from "@/lib/editor/selection";
import { createSaveCoordinator, SAVE_INTERVAL_MS } from "@/lib/editor/save-coordinator.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Link2, Copy, Check, MapPin, X, Trash2 } from "lucide-react";
import { updateProjectMetadata } from "@/lib/project-fns";
import { useEditor } from "@/lib/editor/useEditor";
import { createShareToken } from "@/lib/shareToken";
import { createDoc } from "@/lib/editor/model";
import { checkImportSize, readImportedJSON } from "@/lib/editor/import-security";
import { formatPresentationWithAI } from "@/lib/ai-presentation-fns";
import { downloadBlob, exportPDF, exportProject, exportRaster, exportSVG, slugify } from "@/lib/editor/exporters";
import EditorHeader from "./EditorHeader";
import LeftPanel from "./LeftPanel";
import RightPanel from "./RightPanel";
import BottomBar from "./BottomBar";
import ResizeHandle from "./ResizeHandle";
import EditorCanvas from "./EditorCanvas";
import CanvasToolbar from "./CanvasToolbar";
import { readEditorPrefs, writeEditorPrefs } from "@/lib/editor/preferences";
import Presentation from "./Presentation";
import FormatDialog from "./FormatDialog";
import ExportDialog from "./ExportDialog";
import AIPresentationDialog from "./AIPresentationDialog";

export default function EditorApp({ project, localMode = false, onSave, onBack, onSignup, insertCategory = null, previewMode = false }) {
  const [title, setTitle] = useState(project?.title || "Sans titre");
  const [saveState, setSaveState] = useState(localMode ? "local" : "saved");
  const [presenting, setPresenting] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [formatOpen, setFormatOpen] = useState(false);
  const [aiFormatOpen, setAiFormatOpen] = useState(false);
  const [aiFormatting, setAiFormatting] = useState(false);
  const formatWithAI = useServerFn(formatPresentationWithAI);
  const updateProjectFn = useServerFn(updateProjectMetadata);
  const [exportDialog, setExportDialog] = useState(null);
  const [level, setLevel] = useState("avance");
  const [preview, setPreview] = useState({});
  const previewSerial = useRef(0);
  const [territoryMode, setTerritoryMode] = useState("paint");
  // Territoire cliqué sur une carte : nom + identifiant, pour le retirer d'un clic.
  const [territory, setTerritory] = useState(null);
  // Par défaut, seul le panneau des outils est ouvert : le canevas garde la place.
  // Les préférences enregistrées dans Paramètres → Éditeur prennent le relais.
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(false);
  const [bottomOpen, setBottomOpen] = useState(false);
  const [leftWidth, setLeftWidth] = useState(296);
  const [rightWidth, setRightWidth] = useState(318);
  const [bottomHeight, setBottomHeight] = useState(186);
  const [initialZoom, setInitialZoom] = useState("fit");
  const [autoFit, setAutoFit] = useState(true);
  const [prefsReady, setPrefsReady] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [containerWidth, setContainerWidth] = useState(0);
  const bodyRef = useRef(null);
  const [rightTab, setRightTab] = useState("props");
  const [view, setView] = useState(null);
  const [share, setShare] = useState({
    mode: project?.share_mode || "none",
    token: project?.share_token || "",
    allowCopy: project?.allow_copy ?? true,
    expiresAt: project?.share_expires_at ? String(project.share_expires_at).slice(0, 10) : "",
    viewers: Array.isArray(project?.share_viewers) ? project.share_viewers.join(", ") : "",
  });

  const svgRef = useRef(null);
  const canvasApi = useRef(null);
  const saveTimer = useRef(null);
  const dirtyRef = useRef(false);
  const saveQueue = useRef(Promise.resolve(true));
  const saveCoordinator = useRef(null);
  const revision = useRef(0);
  const saveHandler = useRef(onSave);
  saveHandler.current = onSave;
  const latestDoc = useRef(project?.content || null);
  const firstRun = useRef(true);
  const titleRef = useRef(title);
  titleRef.current = title;

  // One worker per editor: serialize writes, coalesce queued changes and throttle.
  if (!saveCoordinator.current) {
    saveCoordinator.current = createSaveCoordinator({
      read: () => {
        const payload = latestDoc.current;
        if (!dirtyRef.current || !payload?.pages || !saveHandler.current) return null;
        return { payload, version: revision.current, title: titleRef.current, handler: saveHandler.current };
      },
      write: ({ payload, title, handler }) => handler({ content: payload, page_count: payload.pages.length, title }),
      onSaving: () => setSaveState("saving"),
      onSaved: ({ version }) => {
        if (version === revision.current) {
          dirtyRef.current = false;
          setSaveState("saved");
        } else {
          setSaveState("dirty");
        }
      },
      onError: (err) => {
        dirtyRef.current = true;
        setSaveState("error");
        toast.error(err?.message || "L’enregistrement a échoué. Vos modifications restent dans l’éditeur.");
      },
    });
  }
  const saveNow = useCallback((doc) => {
    if (localMode || !saveHandler.current) return Promise.resolve(true);
    clearTimeout(saveTimer.current);
    if (doc && doc !== latestDoc.current) {
      latestDoc.current = doc;
      revision.current += 1;
      dirtyRef.current = true;
    }
    saveQueue.current = saveCoordinator.current.request();
    return saveQueue.current;
  }, [localMode]);

  const handleDocChange = useCallback((doc) => {
    const unchanged = latestDoc.current === doc;
    latestDoc.current = doc;
    if (localMode) return;
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (unchanged) return;
    revision.current += 1;
    dirtyRef.current = true;
    setSaveState("dirty");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveNow(), SAVE_INTERVAL_MS);
  }, [localMode, saveNow]);

  // Aucune modification ne doit être perdue : la sauvegarde en attente est vidée
  // en quittant l'éditeur, et le navigateur prévient si tout n'est pas enregistré.
  useEffect(() => {
    const beforeUnload = (event) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(saveTimer.current);
      if (dirtyRef.current && !localMode) saveNow();
    },
    [localMode, saveNow],
  );

  /* --------------------- préférences et place disponible -------------------- */

  // Préférences d'interface (panneaux, largeurs, zoom initial), lues après le montage.
  useEffect(() => {
    const prefs = readEditorPrefs();
    setLeftOpen(prefs.leftOpen);
    setRightOpen(prefs.rightOpen);
    setBottomOpen(prefs.bottomOpen);
    setLeftWidth(prefs.leftWidth);
    setRightWidth(prefs.rightWidth);
    setBottomHeight(prefs.bottomHeight);
    setInitialZoom(prefs.initialZoom);
    setAutoFit(prefs.autoFit);
    setFocusMode(prefs.startFullscreen);
    setPrefsReady(true);
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    const timer = setTimeout(() => {
      writeEditorPrefs({ leftOpen, rightOpen, bottomOpen, leftWidth, rightWidth, bottomHeight });
    }, 400);
    return () => clearTimeout(timer);
  }, [prefsReady, leftOpen, rightOpen, bottomOpen, leftWidth, rightWidth, bottomHeight]);

  // Taille de la fenêtre : la disposition suit le portrait, le paysage et les panneaux.
  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    onResize();
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return undefined;
    const update = () => setContainerWidth(el.getBoundingClientRect().width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const compact = viewport.w > 0 && viewport.w < 1024;
  // À l’ouverture et au changement d’orientation, un seul panneau mobile reste visible.
  useEffect(() => {
    if (!compact) return;
    if (rightOpen) { setLeftOpen(false); setBottomOpen(false); }
    else if (bottomOpen) setLeftOpen(false);
  }, [compact, leftOpen, rightOpen, bottomOpen]);
  const showLeft = leftOpen && !focusMode;
  const showRight = rightOpen && !focusMode;
  const showBottom = bottomOpen && !focusMode;
  // Sur ordinateur, les panneaux se partagent la largeur en laissant toujours
  // un espace de travail utile. Sur petit écran, ils s'ouvrent en tiroir.
  const sideBySide = containerWidth >= 1024;
  const bothSides = showLeft && showRight;
  const panelBudget = Math.max(containerWidth - 320, 0);
  const leftCap = sideBySide ? Math.max(220, Math.min(520, panelBudget * (bothSides ? 0.5 : 0.66))) : 520;
  const rightCap = sideBySide ? Math.max(240, Math.min(520, panelBudget * (bothSides ? 0.5 : 0.66))) : 520;
  const leftWidthUsed = Math.min(leftWidth, leftCap);
  const rightWidthUsed = Math.min(rightWidth, rightCap);
  const bottomHeightUsed = compact
    ? Math.min(bottomHeight, Math.max(120, Math.round((viewport.h || 640) * 0.42)))
    : bottomHeight;

  // Un seul panneau à la fois sur téléphone et tablette : aucun ne recouvre l'autre.
  const openPanel = (name, next) => {
    if (name === "left") {
      setLeftOpen(next);
      if (next && compact) {
        setRightOpen(false);
        setBottomOpen(false);
      }
      return;
    }
    if (name === "right") {
      setRightOpen(next);
      if (next && compact) {
        setLeftOpen(false);
        setBottomOpen(false);
      }
      return;
    }
    setBottomOpen(next);
    if (next && compact) {
      setLeftOpen(false);
      setRightOpen(false);
    }
  };

  const handleBack = async () => {
    clearTimeout(saveTimer.current);
    if (!localMode) {
      await saveQueue.current;
      if (dirtyRef.current && !(await saveNow())) return;
      if (dirtyRef.current) return;
    }
    onBack?.();
  };

  const editor = useEditor({
    initialDoc: project?.content?.pages ? project.content : createDoc(),
    onChange: handleDocChange,
    localMode,
    previewMode,
  });

  const { doc, page, selection, setSelection, setTool, updateElements, deleteElements, duplicateElements, copySelection, paste, undo, redo, groupSelection, ungroupSelection, commit, pageIndex, setPageIndex, addPage, duplicatePage, deletePage, renamePage, captureStep, applyStep, deleteStep, stepIndex, saveStyle, deleteStyle } = editor;
  useEffect(() => { setPreview({}); }, [page.id]);
  const previewAnimations = (anim, id) => {
    const key = ++previewSerial.current;
    if (!anim) { setPreview({}); return; }
    if (anim.type === "timeline") {
      setPreview(Object.fromEntries(anim.tracks.map(track => [track.id, { animations: track.animations, elapsed: anim.elapsed, paused: anim.paused, key }])));
    } else {
      const target = id || selection[0];
      if (target) setPreview({ [target]: { animations: [anim], key } });
    }
  };

  const handleAIFormat = async ({ style, instructions }) => {
    if (!project?.id || localMode) {
      toast.error("La mise en forme IA nécessite une présentation enregistrée dans votre espace.");
      return;
    }
    setAiFormatting(true);
    try {
      const original = doc;
      const result = await formatWithAI({ data: { projectId: project.id, content: doc, style, instructions } });
      if (result?.error) { toast.error(result.error); return; }
      if (!result?.content?.pages?.length) throw new Error("L'IA n'a pas renvoyé de mise en page.");
      if (latestDoc.current !== original) {
        toast.error("Le support a changé pendant le traitement. Vos modifications ont été conservées.");
        return;
      }
      commit(() => result.content);
      setAiFormatOpen(false);
      toast.success("Toute la présentation a été mise en forme", {
        description: `${result.summary.pages} pages · ${result.summary.elements} éléments réorganisés. Vous pouvez annuler avec Ctrl+Z.`,
      });
    } catch (error) {
      toast.error(error?.message || "La mise en forme IA a échoué.");
    } finally {
      setAiFormatting(false);
    }
  };

  // Retire un seul territoire du fond de carte. Le fond d'origine n'est jamais
  // modifié : l'identifiant est seulement mémorisé dans `map.hidden`, donc
  // l'action est réversible (Suppr, Ctrl+Z, « Tout réafficher »).
  const hideTerritory = useCallback(
    (elId, gid) => {
      const el = page.elements.find((e) => e.id === elId);
      if (!el) return;
      const map = { ...el.map, fills: { ...(el.map?.fills || {}) } };
      map.hidden = Array.from(new Set([...(el.map?.hidden || []), gid]));
      delete map.fills[gid];
      updateElements([elId], { map });
      setTerritory(null);
    },
    [page.elements, updateElements],
  );

  /* ------------------------------ raccourcis ------------------------------- */

  useEffect(() => {
    const onKey = (event) => {
      const target = event.target;
      if (event.defaultPrevented || event.isComposing || event.altKey || target?.isContentEditable ||
          target?.closest?.("input,textarea,select,[role=slider],[role=combobox],[role=textbox],[role=listbox],[role=spinbutton],[role=dialog]")) return;
      if (presenting || shareOpen || formatOpen || aiFormatOpen || exportDialog) return;
      const meta = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (meta && key === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (meta && key === "y") {
        event.preventDefault();
        redo();
      } else if (meta && key === "c") {
        if (selection.length && !window.getSelection()?.toString()) {
          event.preventDefault();
          copySelection();
        }
      } else if (meta && key === "v") {
        if (paste()) event.preventDefault();
      } else if (meta && key === "d") {
        event.preventDefault();
        if (selection.length) duplicateElements(selection);
      } else if (meta && key === "a") {
        event.preventDefault();
        setTerritory(null);
        setSelection(movableSelection(page,page.elements.map(el=>el.id)).map(el=>el.id));
      } else if (meta && key === "g") {
        event.preventDefault();
        if (event.shiftKey) ungroupSelection();
        else groupSelection();
      } else if (event.key === "Delete" || event.key === "Backspace") {
        if (territory && selection.length===1 && selection[0]===territory.elId && movableSelection(page,selection).length===1) {
          event.preventDefault();
          hideTerritory(territory.elId, territory.gid);
        } else if (selection.length) {
          event.preventDefault();
          const ids=movableSelection(page,selection).map(el=>el.id);
          if(ids.length)deleteElements(ids);
        }
      } else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        if (!selection.length) return;
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        const ids=movableSelection(page,selection).map(el=>el.id);
        if(ids.length)updateElements(ids, (el) => ({ x: el.x + dx, y: el.y + dy }));
      } else if (!meta && key === "v") {
        setTool("select");
      } else if (!meta && key === "t") {
        setTool("text");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [presenting, shareOpen, formatOpen, aiFormatOpen, exportDialog, redo, undo, copySelection, paste, selection, duplicateElements, setSelection, page, groupSelection, ungroupSelection, deleteElements, updateElements, setTool, territory, hideTerritory]);

  /* -------------------------------- exports -------------------------------- */

  const runExport = async (format) => {
    const svg = svgRef.current;
    if (!svg) return;
    const { width, height } = doc.settings;
    const name = slugify(title);
    try {
      if (format === "png" || format === "jpeg") {
        const dataUrl = await exportRaster(svg, width, height, format, 2);
        const blob = await (await fetch(dataUrl)).blob();
        downloadBlob(blob, `${name}.${format === "jpeg" ? "jpg" : "png"}`);
        toast.success("Image exportée");
      } else if (format === "pdf") {
        await exportPDF(svg, width, height, name);
        toast.success("PDF exporté");
      } else if (format === "svg") {
        await exportSVG(svg, width, height, name);
        toast.success("SVG exporté");
      } else if (format === "json") {
        exportProject({ title }, doc);
        toast.success("Projet exporté");
      }
    } catch (error) {
      toast.error(error?.message || "Export impossible : vérifiez les images importées");
    }
  };

  // PNG et JPEG passent par la fenêtre d'export (résolution, fond, pages) ;
  // les autres formats gardent leur export direct.
  const handleExport = (format) => {
    if (format === "png" || format === "jpeg") {
      setExportDialog({ format });
      return;
    }
    runExport(format);
  };

  // Changement de format : annulable, la vue se réajuste au nouveau cadre.
  const handleFormatApply = (nextDoc, mode) => {
    commit(() => nextDoc);
    setFormatOpen(false);
    setView(null);
    toast.success("Format appliqué", {
      description: mode === "crop" ? "Les objets hors cadre restent dans le projet." : undefined,
      action: { label: "Annuler", onClick: () => undo() },
    });
  };

  // Niveau de l'interface : débutant (outils essentiels) ou avancé (tout).
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("vdcraft-editor-level");
      if (stored === "debutant" || stored === "avance") setLevel(stored);
    } catch {
      /* stockage indisponible */
    }
  }, []);

  const toggleLevel = () => {
    setLevel((current) => {
      const next = current === "avance" ? "debutant" : "avance";
      try {
        window.localStorage.setItem("vdcraft-editor-level", next);
      } catch {
        /* stockage indisponible */
      }
      return next;
    });
  };

  const applyImportedProject = (content, importedTitle) => {
    if (doc.pages.length > 1 || doc.pages.some(p => p.elements.length || p.steps?.length)) {
      if (!window.confirm("Remplacer le contenu actuel par ce projet ? Vous pouvez d’abord exporter votre travail. / Replace the current project? Export your work first if needed.")) return false;
    }
    commit(() => content);
    setPageIndex(0);
    setTerritory(null);
    setTool("select");
    const nextTitle = typeof importedTitle === "string" ? importedTitle.trim().slice(0, 200) : "";
    if (nextTitle) { titleRef.current = nextTitle; setTitle(nextTitle); }
    setView(null);
    toast.success("Projet importé");
    return true;
  };

  const handleImportProject = async (file) => {
    try {
      checkImportSize(file, "project", "fr");
      const parsed = readImportedJSON(await file.text(), "project");
      applyImportedProject(parsed.content || parsed, parsed.title);
    } catch (error) {
      toast.error(error?.message || "Fichier projet invalide");
    }
  };

  const handleTerritoryPaint = (elId, gid, mode, name) => {
    const el = page.elements.find((e) => e.id === elId);
    if (!el) return;
    setTerritory({ elId, gid, name: name || "Territoire" });
    if (mode === "hide") {
      hideTerritory(elId, gid);
      return;
    }
    const map = { ...el.map, fills: { ...(el.map?.fills || {}) } };
    if (mode === "erase") {
      delete map.fills[gid];
    } else {
      map.fills[gid] = el.style.fill && el.style.fill !== "transparent" ? el.style.fill : "#2475ED";
    }
    updateElements([elId], { map });
  };

  const updateShare = async (patch) => {
    const next = { ...share, ...patch };
    if(next.mode==="none")next.token="";
    if (next.mode !== "none" && !next.token) {
      try {
        next.token = createShareToken();
      } catch {
        toast.error("Lien de partage indisponible sur ce navigateur");
        return;
      }
    }
    setShare(next);
    if (!localMode && project?.id) {
      try {
        await updateProjectFn({ data: { id: project.id, patch: {
          share_mode: next.mode,
          share_token: next.token,
          allow_copy: next.allowCopy,
          share_expires_at: next.expiresAt ? new Date(`${next.expiresAt}T23:59:59`).toISOString() : "",
          share_viewers: String(next.viewers || "")
            .split(",")
            .map((email) => email.trim().toLowerCase())
            .filter(Boolean)
            .slice(0, 20),
        } } });
      } catch {
        toast.error("Le partage n'a pas pu être enregistré");
      }
    }
  };

  const zoom = view ? (doc.settings.width / view.w) * 100 : 100;
  const zoomBy = (factor) => canvasApi.current?.zoomBy(factor);

  const shareLink = share.token && typeof window !== "undefined" ? `${window.location.origin}/p/${share.token}` : "";

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-background">
      <EditorHeader
        title={title}
        onTitleChange={(v) => {
          setTitle(v);
          titleRef.current = v;
          if (localMode) return;
          revision.current += 1;
          dirtyRef.current = true;
          setSaveState("dirty");
          clearTimeout(saveTimer.current);
          saveTimer.current = setTimeout(() => saveNow(), SAVE_INTERVAL_MS);
        }}
        saveState={saveState}
        onSave={() => saveNow()}
        onBack={handleBack}
        onUndo={undo}
        onRedo={redo}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        zoom={zoom}
        onZoomIn={() => zoomBy(1.2)}
        onZoomOut={() => zoomBy(1 / 1.2)}
        onFit={() => canvasApi.current?.fit()}
        onZoomTo={(percent) => canvasApi.current?.zoomTo(percent)}
        onZoomToSelection={() => canvasApi.current?.zoomToSelection()}
        onRecenter={() => canvasApi.current?.center()}
        tool={editor.tool}
        onToolChange={setTool}
        hasSelection={selection.length > 0}
        grid={doc.settings.grid}
        snap={doc.settings.snap}
        onToggleGrid={() => editor.updateSettings({ grid: !doc.settings.grid })}
        onToggleSnap={() => editor.updateSettings({ snap: !doc.settings.snap })}
        onPresent={() => setPresenting(true)}
        onShare={previewMode ? undefined : () => setShareOpen(true)}
        onExport={handleExport}
        onFormat={() => setFormatOpen(true)}
        onAIFormat={previewMode ? undefined : () => setAiFormatOpen(true)}
        onImportProject={handleImportProject}
        leftOpen={leftOpen}
        rightOpen={rightOpen}
        bottomOpen={bottomOpen}
        onToggleLeft={() => openPanel("left", !leftOpen)}
        onToggleRight={() => openPanel("right", !rightOpen)}
        onToggleBottom={() => openPanel("bottom", !bottomOpen)}
        focusMode={focusMode}
        onToggleFocus={() => setFocusMode((value) => !value)}
        localMode={localMode}
        onSignup={onSignup}
        level={level}
        onToggleLevel={toggleLevel}
        backLabel={localMode ? "Accueil" : "Mes projets"}
      />

      <div ref={bodyRef} className="relative flex min-h-0 flex-1 overflow-hidden">
        {showLeft ? (
          <>
            <aside
              style={{ "--panel-w": `${leftWidthUsed}px` }}
              className="z-30 min-h-0 shrink-0 overflow-hidden border-r border-border bg-card max-lg:absolute max-lg:inset-y-0 max-lg:left-0 max-lg:w-[min(88vw,340px)] max-lg:pb-14 max-lg:shadow-pop lg:static lg:w-[var(--panel-w)]"
            >
              <LeftPanel
                editor={editor}
                level={level}
                initialTab={insertCategory ? "insert" : "tools"}
                initialCategory={insertCategory || "all"}
                onClose={() => openPanel("left", false)}
                onOpenRightTab={(nextTab) => {
                  setRightTab(nextTab);
                  openPanel("right", true);
                }}
                onImportProject={applyImportedProject}
              />
            </aside>
            <ResizeHandle
              label="Redimensionner le panneau des outils"
              className="hidden lg:flex"
              onResize={(delta) => setLeftWidth((width) => Math.min(520, Math.max(200, width + delta)))}
            />
          </>
        ) : null}

        <main className="relative flex min-w-0 flex-1 flex-col bg-workspace">
          {territory && selection.includes(territory.elId) ? (
            <div
              title="Touche Suppr pour retirer ce territoire"
              className="animate-ui-pop absolute left-1/2 top-2 z-20 flex max-w-[94%] -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card px-2.5 py-1.5 shadow-pop"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-cyan-ink" />
              <span className="min-w-0 truncate text-[11.5px] font-semibold text-foreground">
                {territory.name}
              </span>
              <button
                type="button"
                onClick={() => hideTerritory(territory.elId, territory.gid)}
                className="flex shrink-0 items-center gap-1 rounded-full bg-destructive/10 px-2 py-1 text-[11px] font-semibold text-destructive transition-colors hover:bg-destructive/15"
              >
                <Trash2 className="h-3 w-3" /> Retirer
              </button>
              <button
                type="button"
                onClick={() => setTerritory(null)}
                aria-label="Fermer"
                className="shrink-0 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : null}
          <div className="min-h-0 flex-1">
            <EditorCanvas
              doc={doc}
              page={page}
              selection={selection}
              setSelection={ids=>{setTerritory(null);setSelection(ids);}}
              tool={editor.tool}
              setTool={setTool}
              view={view}
              setView={setView}
              onAddElement={editor.addElement}
              onUpdateElements={updateElements}
              onDeleteElements={deleteElements}
              pushHistory={editor.pushHistory}
              onTerritoryPaint={handleTerritoryPaint}
              territoryMode={territoryMode}
              apiRef={canvasApi}
              svgRef={svgRef}
              animation={preview}
              initialZoom={initialZoom}
              autoFit={autoFit}
            />
          </div>
          {showBottom ? (
            <div className="z-30 shrink-0 max-lg:absolute max-lg:bottom-0 max-lg:left-0 max-lg:right-0 max-lg:shadow-pop">
              <ResizeHandle
                orientation="horizontal"
                label="Redimensionner le panneau des pages et animations"
                className="hidden lg:flex"
                onResize={(delta) => setBottomHeight((height) => Math.min(360, Math.max(120, height - delta)))}
              />
              <BottomBar
                editor={editor}
                height={bottomHeightUsed}
                onClose={() => openPanel("bottom", false)}
                onPreview={previewAnimations}
              />
            </div>
          ) : null}
          {/* Zoom et plein écran toujours accessibles sur téléphone et tablette. */}
          <div
            className="absolute right-2 z-40 transition-[bottom] duration-150 xl:hidden"
            style={{ bottom: showBottom ? bottomHeightUsed + 10 : 10 }}
          >
            <CanvasToolbar
              zoom={zoom}
              onZoomIn={() => zoomBy(1.2)}
              onZoomOut={() => zoomBy(1 / 1.2)}
              onFit={() => canvasApi.current?.fit()}
              onZoomTo={(percent) => canvasApi.current?.zoomTo(percent)}
              focusMode={focusMode}
              onToggleFocus={() => setFocusMode((value) => !value)}
            />
          </div>
        </main>

        {showRight ? (
          <>
            <ResizeHandle
              label="Redimensionner le panneau des propriétés"
              className="hidden lg:flex"
              onResize={(delta) => setRightWidth((width) => Math.min(520, Math.max(240, width - delta)))}
            />
            <aside
              style={{ "--panel-w": `${rightWidthUsed}px` }}
              className="z-30 min-h-0 shrink-0 overflow-hidden border-l border-border bg-card max-lg:absolute max-lg:inset-y-0 max-lg:right-0 max-lg:w-[min(88vw,340px)] max-lg:pb-14 max-lg:shadow-pop lg:static lg:w-[var(--panel-w)]"
            >
              <RightPanel
                editor={editor}
                tab={rightTab}
                territoryMode={territoryMode}
                onClose={() => openPanel("right", false)}
                onTerritoryModeChange={setTerritoryMode}
                onTabChange={setRightTab}
                onPreview={previewAnimations}
              />
            </aside>
          </>
        ) : null}
      </div>

      {presenting ? (
        <Presentation
          doc={doc}
          title={title}
          onExit={() => setPresenting(false)}
          onSaveChanges={async (nextDoc) => {
            commit(() => nextDoc);
            const saved = await saveNow(nextDoc);
            setPresenting(false);
            if (saved && !localMode) toast.success("Les modifications de la séance sont enregistrées");
          }}
        />
      ) : null}

      {formatOpen ? (
        <FormatDialog
          doc={doc}
          pageIndex={pageIndex}
          onApply={handleFormatApply}
          onClose={() => setFormatOpen(false)}
        />
      ) : null}

      {exportDialog ? (
        <ExportDialog
          doc={doc}
          pageIndex={pageIndex}
          title={title}
          format={exportDialog.format}
          onClose={() => setExportDialog(null)}
        />
      ) : null}

      {shareOpen ? (
        <div
          className="animate-ui-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-sm"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="animate-ui-pop w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-float"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-[14px] font-bold tracking-tight text-foreground">Partager ce support</h2>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              Choisissez les droits accordés aux personnes qui ouvrent le lien.
            </p>

            <div className="mt-4 space-y-1.5">
              {[
                ["none", "Privé", "Seul vous pouvez ouvrir ce projet."],
                ["view", "Consultation", "Le support s'ouvre en lecture seule, sans interactions."],
                ["present", "Présentation interactive", "Les boutons, animations et étapes fonctionnent."],
              ].map(([mode, label, hint]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateShare({ mode })}
                  className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                    share.mode === mode
                      ? "border-primary bg-accent"
                      : "border-border hover:border-primary/30 hover:bg-muted/60"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                    {share.mode === mode ? <Check className="h-3 w-3 text-primary" strokeWidth={3} /> : null}
                    {label}
                  </span>
                  <span className="block text-[10.5px] text-muted-foreground">{hint}</span>
                </button>
              ))}
              <div className="rounded-md border border-dashed border-border px-3 py-2 opacity-70">
                <span className="block text-[12px] font-semibold text-foreground">Modification collaborative</span>
                <span className="block text-[10.5px] text-muted-foreground">Disponible dans une prochaine version.</span>
              </div>
            </div>

            <label className="mt-3 flex cursor-pointer items-center gap-2 text-[11px]">
              <input
                type="checkbox"
                checked={share.allowCopy}
                onChange={(e) => updateShare({ allowCopy: e.target.checked })}
                className="accent-[hsl(var(--primary))]"
              />
              Autoriser la duplication du support par les visiteurs
            </label>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Le lien donne accès aux données du support, y compris les éléments masqués utiles aux interactions. Retirez les contenus confidentiels avant de partager. Désactiver la duplication retire le bouton dédié, mais ne bloque pas les captures ou copies manuelles. Les notes du présentateur et les styles enregistrés ne sont pas transmis.</p>

            {share.mode !== "none" ? (
              <div className="mt-3 space-y-2 rounded-lg border border-border p-2.5">
                <div>
                  <label htmlFor="share-expiry" className="block text-[10.5px] font-semibold text-muted-foreground">
                    Expiration facultative du lien
                  </label>
                  <input
                    id="share-expiry"
                    type="date"
                    value={share.expiresAt}
                    onChange={(event) => updateShare({ expiresAt: event.target.value })}
                    className="mt-1 h-8 w-full rounded-md border border-border bg-background px-2 text-[11.5px]"
                  />
                </div>
                <div>
                  <label htmlFor="share-viewers" className="block text-[10.5px] font-semibold text-muted-foreground">
                    Adresses autorisées (séparées par des virgules)
                  </label>
                  <textarea
                    id="share-viewers"
                    rows={2}
                    value={share.viewers}
                    onChange={(event) => updateShare({ viewers: event.target.value })}
                    placeholder="prenom@exemple.fr"
                    className="mt-1 w-full resize-none rounded-md border border-border bg-background px-2 py-1.5 text-[11.5px]"
                  />
                  <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                    Vide : toute personne disposant du lien. Sinon, ces adresses doivent être connectées pour ouvrir le support.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateShare({ mode: "none" })}
                  className="w-full rounded-md border border-destructive/40 py-1.5 text-[11px] font-semibold text-destructive hover:bg-destructive/10"
                >
                  Révoquer le lien de partage
                </button>
              </div>
            ) : null}

            {shareLink && share.mode !== "none" ? (
              <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 p-1.5">
                <Link2 className="ml-1 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <input readOnly value={shareLink} className="min-w-0 flex-1 bg-transparent text-[11px] outline-none" />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(shareLink);
                    toast.success("Lien copié");
                  }}
                  className="flex items-center gap-1 rounded bg-primary px-2 py-1 text-[10px] font-bold text-primary-foreground"
                >
                  <Copy className="h-3 w-3" /> Copier
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setShareOpen(false)}
              className="mt-4 w-full rounded-lg border border-border py-2 text-xs font-semibold hover:bg-muted"
            >
              Fermer
            </button>
          </div>
        </div>
      ) : null}
      <AIPresentationDialog
        open={aiFormatOpen}
        loading={aiFormatting}
        onClose={() => setAiFormatOpen(false)}
        onApply={handleAIFormat}
      />
    </div>
  );
}