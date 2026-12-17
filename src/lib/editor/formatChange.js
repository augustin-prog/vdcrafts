/**
 * Changement de format d'un support, sans perte : aucun objet n'est supprimé.
 * Les quatre comportements proposés à l'utilisateur sont calculés ici, en pur,
 * pour rester testables et identiques entre l'aperçu et l'application.
 */

export const FORMAT_MODES = [
  {
    value: "keep",
    label: "Conserver les positions",
    hint: "Le cadre change, les objets gardent leur taille et leur place. Ceux qui sortent du cadre restent dans le projet.",
  },
  {
    value: "scale",
    label: "Adapter proportionnellement",
    hint: "La création est mise à l'échelle du nouveau cadre, sans déformation, puis centrée.",
  },
  {
    value: "center",
    label: "Recentrer la création",
    hint: "Les objets gardent leur taille, l'ensemble est recentré dans le nouveau cadre.",
  },
  {
    value: "crop",
    label: "Recadrer au nouveau cadre",
    hint: "Le cadre devient la zone visible. Les objets hors cadre sont conservés dans le projet mais coupés à l'export et en présentation.",
  },
];

export const MIN_SIDE = 200;
export const MAX_SIDE = 5000;

export function clampSide(value, fallback = 1080) {
  const parsed = Number(String(value).replace(",", "."));
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(parsed)));
}

export function presetBounds(elements = []) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  elements.forEach((el) => {
    const baseW = Number(el.w) || 0, baseH = Number(el.h) || 0;
    const angle = (Number(el.rotation) || 0) * Math.PI / 180;
    const w = Math.abs(Math.cos(angle)) * baseW + Math.abs(Math.sin(angle)) * baseH;
    const h = Math.abs(Math.sin(angle)) * baseW + Math.abs(Math.cos(angle)) * baseH;
    const x = (Number(el.x) || 0) + (baseW - w) / 2;
    const y = (Number(el.y) || 0) + (baseH - h) / 2;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  });
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

function scaleNode(node, k) {
  const next = {
    ...node,
    x: (Number(node.x) || 0) * k,
    y: (Number(node.y) || 0) * k,
    w: Math.max(1, (Number(node.w) || 0) * k),
    h: Math.max(1, (Number(node.h) || 0) * k),
  };
  if (Array.isArray(node.points)) {
    next.points = node.points.map((p) => ({ ...p, x: (Number(p.x) || 0) * k, y: (Number(p.y) || 0) * k }));
  }
  if (node.style && Number(node.style.fontSize)) {
    next.style = { ...node.style, fontSize: Math.max(6, Math.round(node.style.fontSize * k * 10) / 10) };
  }
  return next;
}

function shiftNode(node, dx, dy) {
  // Path points are local coordinates; translating the object frame is sufficient.
  return { ...node, x: (Number(node.x) || 0) + dx, y: (Number(node.y) || 0) + dy };
}

/**
 * Calcule le document transformé. `doc` n'est jamais modifié.
 * @returns {{doc: object, scale: number, mode: string}}
 */
export function computeFormatChange(doc, { width, height, mode = "keep" } = {}) {
  const W = clampSide(width, doc?.settings?.width || 1080);
  const H = clampSide(height, doc?.settings?.height || 1080);
  const oldW = doc?.settings?.width || W;
  const oldH = doc?.settings?.height || H;

  const pages = (doc?.pages || []).map((page) => {
    const elements = page.elements || [];
    let next = elements;

    if (mode === "scale" && elements.length) {
      const k = Math.min(W / oldW, H / oldH);
      next = elements.map((el) => scaleNode(el, k));
      const bounds = presetBounds(next);
      if (bounds) {
        next = next.map((el) => shiftNode(el, (W - bounds.w) / 2 - bounds.x, (H - bounds.h) / 2 - bounds.y));
      }
    } else if (mode === "center") {
      const dx = (W - oldW) / 2;
      const dy = (H - oldH) / 2;
      next = elements.map((el) => shiftNode(el, dx, dy));
    }

    // Les étapes enregistrées suivent le même décalage : aucune ne se désynchronise.
    const steps = (page.steps || []).map((step) => {
      const snap = step.snapshot;
      if (!snap?.elements?.length) return step;
      let snapElements = snap.elements;
      if (mode === "scale") {
        const k = Math.min(W / oldW, H / oldH);
        snapElements = snapElements.map((el) => scaleNode(el, k));
        const base = presetBounds(elements);
        if (base) {
          const scaledBase = presetBounds(elements.map((el) => scaleNode(el, k)));
          if (scaledBase) {
            const dx = (W - scaledBase.w) / 2 - scaledBase.x;
            const dy = (H - scaledBase.h) / 2 - scaledBase.y;
            snapElements = snapElements.map((el) => shiftNode(el, dx, dy));
          }
        }
      } else if (mode === "center") {
        const dx = (W - oldW) / 2;
        const dy = (H - oldH) / 2;
        snapElements = snapElements.map((el) => shiftNode(el, dx, dy));
      }
      return { ...step, snapshot: { ...snap, elements: snapElements } };
    });

    return { ...page, elements: next, steps };
  });

  return {
    doc: {
      ...doc,
      settings: {
        ...doc.settings,
        width: W,
        height: H,
        orientation: W >= H ? "landscape" : "portrait",
      },
      pages,
    },
    mode,
    scale: Math.min(W / oldW, H / oldH),
  };
}