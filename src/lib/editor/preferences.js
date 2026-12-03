/**
 * Préférences d'interface de l'éditeur, réglables dans Paramètres → Éditeur.
 * Elles ne concernent que l'affichage : elles ne modifient jamais les dimensions
 * réelles d'un support ni la position de ses objets.
 */
export const EDITOR_PREFS_KEY = "vdcraft-editor-prefs";

export const DEFAULT_EDITOR_PREFS = {
  leftOpen: true,
  rightOpen: false,
  bottomOpen: false,
  leftWidth: 296,
  rightWidth: 318,
  bottomHeight: 186,
  initialZoom: "fit", // "fit" ou un pourcentage entre 5 et 400
  autoFit: true,
  startFullscreen: false, // ouvrir l'éditeur panneaux masqués
};

const clampNumber = (value, min, max, fallback) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
};

export function normalizeEditorPrefs(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const zoom = source.initialZoom;
  return {
    leftOpen: source.leftOpen !== false,
    rightOpen: Boolean(source.rightOpen),
    bottomOpen: Boolean(source.bottomOpen),
    leftWidth: clampNumber(source.leftWidth, 200, 520, DEFAULT_EDITOR_PREFS.leftWidth),
    rightWidth: clampNumber(source.rightWidth, 220, 520, DEFAULT_EDITOR_PREFS.rightWidth),
    bottomHeight: clampNumber(source.bottomHeight, 120, 360, DEFAULT_EDITOR_PREFS.bottomHeight),
    initialZoom:
      zoom === "fit" || zoom === undefined || zoom === null
        ? "fit"
        : clampNumber(zoom, 5, 400, "fit"),
    autoFit: source.autoFit !== false,
    startFullscreen: source.startFullscreen === true,
  };
}

export function readEditorPrefs() {
  try {
    const stored = window.localStorage.getItem(EDITOR_PREFS_KEY);
    if (!stored) return { ...DEFAULT_EDITOR_PREFS };
    return normalizeEditorPrefs(JSON.parse(stored));
  } catch {
    return { ...DEFAULT_EDITOR_PREFS };
  }
}

export function writeEditorPrefs(patch) {
  const next = normalizeEditorPrefs({ ...readEditorPrefs(), ...patch });
  try {
    window.localStorage.setItem(EDITOR_PREFS_KEY, JSON.stringify(next));
  } catch {
    /* stockage indisponible : la préférence vaut pour la session */
  }
  return next;
}

export function resetEditorPrefs() {
  try {
    window.localStorage.removeItem(EDITOR_PREFS_KEY);
  } catch {
    /* stockage indisponible */
  }
  return { ...DEFAULT_EDITOR_PREFS };
}