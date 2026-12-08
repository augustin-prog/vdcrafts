import { uid } from "./model";

const NODE_W = 168;
const NODE_H = 56;
const MIND_W = 150;
const MIND_H = 46;
const GAP_X = 28;
const LEVEL_Y = 108;

export const EDGE_STYLES = [
  { value: "orthogonal", fr: "Orthogonaux", en: "Orthogonal" },
  { value: "curve", fr: "Courbes", en: "Curved" },
  { value: "straight", fr: "Droits", en: "Straight" },
];

export function makeNode(props = {}) {
  return {
    id: props.id || uid(),
    text: props.text ?? "Nouveau bloc",
    parentId: props.parentId ?? null,
    x: props.x ?? 0,
    y: props.y ?? 0,
    w: props.w ?? NODE_W,
    h: props.h ?? NODE_H,
    fill: props.fill ?? "#ffffff",
    textColor: props.textColor ?? "#0b1b33",
    fontSize: props.fontSize ?? null,
    fontFamily: props.fontFamily ?? "",
    shape: props.shape ?? "rect",
    note: props.note ?? "",
    image: props.image ?? "",
    link: props.link ?? "",
    edgeLabel: props.edgeLabel ?? "",
    collapsed: false,
  };
}

/** Graphique vide : une racine, prête à recevoir des blocs liés. */
export function createGraph({ kind = "org", width = 720, height = 440 } = {}) {
  const w = kind === "mind" ? MIND_W : NODE_W;
  const h = kind === "mind" ? MIND_H : NODE_H;
  const root = makeNode({
    text: kind === "mind" ? "Idée centrale" : "Bloc principal",
    x: Math.round(width / 2 - w / 2),
    y: kind === "mind" ? Math.round(height / 2 - h / 2) : 24,
    w,
    h,
    fill: kind === "mind" ? "#2475ED" : "#ffffff",
    textColor: kind === "mind" ? "#ffffff" : "#0b1b33",
    shape: kind === "mind" ? "pill" : "rect",
  });
  return {
    kind,
    direction: "vertical",
    edgeStyle: "orthogonal",
    arrow: true,
    edgeColor: "#7f95b3",
    edgeWidth: 1.8,
    showLevelColors: kind === "mind",
    nodes: [root],
  };
}

export function graphNodes(graph) {
  return Array.isArray(graph?.nodes) ? graph.nodes : [];
}

export function nodeById(graph, id) {
  return graphNodes(graph).find((n) => n.id === id) || null;
}

export function childrenOf(graph, id) {
  return graphNodes(graph).filter((n) => n.parentId === id);
}

export function descendantsOf(graph, id) {
  const out = [];
  const walk = (parentId) => {
    childrenOf(graph, parentId).forEach((child) => {
      out.push(child);
      walk(child.id);
    });
  };
  walk(id);
  return out;
}

export function depthOf(graph, node) {
  let depth = 0;
  let current = node;
  const guard = new Set();
  while (current?.parentId && !guard.has(current.id)) {
    guard.add(current.id);
    current = nodeById(graph, current.parentId);
    depth += 1;
  }
  return depth;
}

/** Masqué parce qu'un ancêtre est replié. */
export function isHidden(graph, node) {
  let current = node;
  const guard = new Set();
  while (current?.parentId && !guard.has(current.id)) {
    guard.add(current.id);
    const parent = nodeById(graph, current.parentId);
    if (!parent) return false;
    if (parent.collapsed) return true;
    current = parent;
  }
  return false;
}

export function addChild(graph, parentId, options = {}) {
  const parent = nodeById(graph, parentId);
  if (!parent) return graph;
  const used = new Set(graphNodes(graph).map(n=>n.text));
  const prefix = graph.kind === "mind" ? "Branche" : "Nouveau bloc";
  let number = 1;
  while(used.has(`${prefix} ${number}`)) number++;
  const node = makeNode({
    parentId,
    text: options.text || `${prefix} ${number}`,
    x: parent.x,
    y: parent.y + (parent.h || NODE_H) + 48,
    w: parent.w,
    h: parent.h,
    fill: options.fill || "#ffffff",
    textColor: options.textColor || "#0b1b33",
    shape: graph.kind === "mind" ? "pill" : "rect",
  });
  const next = { ...graph, nodes: [...graphNodes(graph), node] };
  return layoutGraph(next);
}

export function removeSubtree(graph, id) {
  const node = nodeById(graph, id);
  if (!node || !node.parentId) return graph;
  const doomed = new Set([id, ...descendantsOf(graph, id).map((n) => n.id)]);
  return { ...graph, nodes: graphNodes(graph).filter((n) => !doomed.has(n.id)) };
}

export function toggleCollapsed(graph, id) {
  return {
    ...graph,
    nodes: graphNodes(graph).map((n) => (n.id === id ? { ...n, collapsed: !n.collapsed } : n)),
  };
}

export function moveNodes(graph, positions) {
  return {
    ...graph,
    nodes: graphNodes(graph).map((n) => (positions[n.id] ? { ...n, ...positions[n.id] } : n)),
  };
}

export function setNode(graph, id, patch) {
  return { ...graph, nodes: graphNodes(graph).map((n) => (n.id === id ? { ...n, ...patch } : n)) };
}

/* -------------------------------- géométrie -------------------------------- */

export function anchorPoint(node, other) {
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  const ox = other.x + other.w / 2;
  const oy = other.y + other.h / 2;
  const dx = ox - cx;
  const dy = oy - cy;
  if (Math.abs(dx) > Math.abs(dy) * 1.1) {
    return { x: dx > 0 ? node.x + node.w : node.x, y: cy };
  }
  return { x: cx, y: dy > 0 ? node.y + node.h : node.y };
}

/** Connecteur entre deux blocs : les extrémités restent sur les bords des blocs. */
export function edgePath(from, to, style = "orthogonal") {
  const a = anchorPoint(from, to);
  const b = anchorPoint(to, from);
  if (style === "straight") return `M${a.x} ${a.y}L${b.x} ${b.y}`;
  if (style === "curve") {
    const horizontal = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
    const c1 = horizontal ? { x: a.x + (b.x - a.x) / 2, y: a.y } : { x: a.x, y: a.y + (b.y - a.y) / 2 };
    const c2 = horizontal ? { x: a.x + (b.x - a.x) / 2, y: b.y } : { x: b.x, y: a.y + (b.y - a.y) / 2 };
    return `M${a.x} ${a.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}`;
  }
  const horizontal = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
  if (horizontal) {
    const midX = (a.x + b.x) / 2;
    return `M${a.x} ${a.y}L${midX} ${a.y}L${midX} ${b.y}L${b.x} ${b.y}`;
  }
  const midY = (a.y + b.y) / 2;
  return `M${a.x} ${a.y}L${a.x} ${midY}L${b.x} ${midY}L${b.x} ${b.y}`;
}

/* ------------------------------ disposition ------------------------------ */

function visibleChildren(graph, node) {
  if (node.collapsed) return [];
  return childrenOf(graph, node.id);
}

/**
 * Organise les blocs : arbre vertical ou horizontal pour un organigramme,
 * éventail à gauche et à droite pour une carte mentale.
 */
export function layoutGraph(graph, options = {}) {
  const nodes = graphNodes(graph);
  if (!nodes.length) return graph;
  const root = nodes.find((n) => !n.parentId) || nodes[0];
  const positions = new Map();
  const nodeW = root.w || NODE_W;
  const nodeH = root.h || NODE_H;

  if (graph.kind === "mind") {
    const cx = options.width ? options.width / 2 : 0;
    const cy = options.height ? options.height / 2 : 0;
    const gapX = nodeW + 96;
    const gapY = nodeH + 22;
    positions.set(root.id, { x: cx - root.w / 2, y: cy - root.h / 2 });
    const branches = visibleChildren(graph, root);
    const right = branches.filter((_, i) => i % 2 === 0);
    const left = branches.filter((_, i) => i % 2 === 1);

    const subtreeHeight = (node) => {
      const kids = visibleChildren(graph, node);
      if (!kids.length) return nodeH;
      return kids.reduce((sum, kid) => sum + subtreeHeight(kid) + 8, 0) - 8;
    };

    const placeBranch = (node, level, side, top, height) => {
      const x = cx + side * (gapX * level) - node.w / 2;
      const y = top + height / 2 - node.h / 2;
      positions.set(node.id, { x, y });
      const kids = visibleChildren(graph, node);
      if (!kids.length) return;
      let cursor = top;
      kids.forEach((kid) => {
        const kidHeight = subtreeHeight(kid);
        placeBranch(kid, level + 1, side, cursor, kidHeight);
        cursor += kidHeight + 8;
      });
    };

    const placeSide = (list, side) => {
      const total = list.reduce((sum, item) => sum + subtreeHeight(item) + gapY * 0.6, 0);
      let cursor = cy - total / 2;
      list.forEach((branch) => {
        const height = subtreeHeight(branch);
        placeBranch(branch, 1, side, cursor, height);
        cursor += height + gapY * 0.6;
      });
    };

    placeSide(right, 1);
    placeSide(left, -1);
  } else {
    const horizontal = graph.direction === "horizontal";
    const crossGap = horizontal ? nodeH + 18 : nodeW + GAP_X;
    const levelStep = horizontal ? nodeW + 96 : LEVEL_Y;

    const measure = (node) => {
      const kids = visibleChildren(graph, node);
      if (!kids.length) return horizontal ? node.h : node.w;
      const total = kids.reduce((sum, kid) => sum + measure(kid), 0) + crossGap * (kids.length - 1);
      return Math.max(horizontal ? node.h : node.w, total);
    };

    const place = (node, crossStart, level) => {
      const span = measure(node);
      if (horizontal) {
        positions.set(node.id, {
          x: level * levelStep,
          y: crossStart + span / 2 - node.h / 2,
        });
      } else {
        positions.set(node.id, {
          x: crossStart + span / 2 - node.w / 2,
          y: level * levelStep,
        });
      }
      const kids = visibleChildren(graph, node);
      let cursor = crossStart;
      kids.forEach((kid) => {
        const kidSpan = measure(kid);
        place(kid, cursor, level + 1);
        cursor += kidSpan + crossGap;
      });
    };

    place(root, 0, 0);
  }

  // Recadrage : tout revient dans le cadre avec une marge de 24 px.
  const placed = nodes.map((node) => {
    const pos = positions.get(node.id);
    return pos ? { ...node, x: pos.x, y: pos.y } : node;
  });
  const minX = Math.min(...placed.map((n) => n.x));
  const minY = Math.min(...placed.map((n) => n.y));
  const shiftX = 24 - minX;
  const shiftY = 24 - minY;
  const next = placed.map((node) =>
    positions.has(node.id) ? { ...node, x: Math.round(node.x + shiftX), y: Math.round(node.y + shiftY) } : node,
  );
  return { ...graph, nodes: next };
}

export function graphBounds(graph) {
  const nodes = graphNodes(graph);
  if (!nodes.length) return { x: 0, y: 0, w: 0, h: 0 };
  const minX = Math.min(...nodes.map((n) => n.x));
  const minY = Math.min(...nodes.map((n) => n.y));
  const maxX = Math.max(...nodes.map((n) => n.x + n.w));
  const maxY = Math.max(...nodes.map((n) => n.y + n.h));
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** Aligne et répartit les blocs enfants d'un même parent. */
export function arrangeChildren(graph, parentId, axis = "x") {
  const parent = nodeById(graph, parentId);
  if (!parent) return graph;
  const kids = childrenOf(graph, parentId);
  if (kids.length < 2) return graph;
  const sorted = [...kids].sort((a, b) => (axis === "x" ? a.x - b.x : a.y - b.y));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const span = axis === "x" ? last.x + last.w - first.x : last.y + last.h - first.y;
  const used = sorted.reduce((sum, n) => sum + (axis === "x" ? n.w : n.h), 0);
  const gap = (span - used) / (sorted.length - 1);
  let cursor = axis === "x" ? first.x : first.y;
  const positions = {};
  sorted.forEach((node) => {
    positions[node.id] = axis === "x" ? { x: cursor, y: parent.y + parent.h + 56 } : { x: parent.x + parent.w + 56, y: cursor };
    cursor += (axis === "x" ? node.w : node.h) + gap;
  });
  return moveNodes(graph, positions);
}