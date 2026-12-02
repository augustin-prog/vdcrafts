/**
 * Dimensions indépendantes des objets.
 * Longueur, épaisseur, étirement et taille des pointes se règlent séparément
 * de la boîte globale (w × h), qui continue de redimensionner l'ensemble.
 */

const num = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);

/** Types qui exposent des dimensions propres en plus de la boîte globale. */
export function hasIndependentDims(el) {
  return el?.type === "line" || el?.type === "draw" || el?.type === "science";
}

export function dimsOf(el) {
  const d = el?.dims || {};
  return {
    arrowSize: num(d.arrowSize, 1),
    stretchX: num(d.stretchX, 1),
    stretchY: num(d.stretchY, 1),
    strokeScale: num(d.strokeScale, 1),
  };
}

export const dimsPatch = (el, values) => ({ dims: { ...(el?.dims || {}), ...values } });

/** Longueur réelle d'un segment (distance entre ses extrémités). */
export function lineLength(el) {
  const pts = el?.points || [];
  if (pts.length < 2) return Math.max(1, el?.w || 1);
  const a = pts[0];
  const b = pts[pts.length - 1];
  return Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 10) / 10);
}

/**
 * Allonge ou raccourcit un segment sans toucher à son épaisseur :
 * les points sont mis à l'échelle autour de la première extrémité.
 */
export function lineResized(el, target) {
  const pts = el?.points || [];
  const wanted = Math.max(4, num(target, lineLength(el)));
  if (pts.length < 2) return { w: wanted };
  const a = pts[0];
  const b = pts[pts.length - 1];
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const k = wanted / length;
  const points = pts.map((p) => ({
    x: Math.round((a.x + (p.x - a.x) * k) * 10) / 10,
    y: Math.round((a.y + (p.y - a.y) * k) * 10) / 10,
  }));
  const maxX = Math.max(...points.map((p) => p.x), 1);
  const maxY = Math.max(...points.map((p) => p.y), 1);
  return { points, w: Math.max(1, maxX), h: Math.max(1, maxY) };
}