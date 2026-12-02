/**
 * Moteur d'écriture mathématique de VDCrafts.
 * Analyse une syntaxe restreinte (\frac{a}{b}, \sqrt{x}, x^{2}, a_{1}, \alpha, ...)
 * et produit une mise en page vectorielle : aucun code n'est exécuté.
 */

export const FORMULA_SYMBOLS = {
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  Delta: "Δ",
  epsilon: "ε",
  theta: "θ",
  lambda: "λ",
  mu: "μ",
  pi: "π",
  rho: "ρ",
  sigma: "σ",
  tau: "τ",
  phi: "φ",
  omega: "ω",
  Omega: "Ω",
  Sigma: "Σ",
  int: "∫",
  infty: "∞",
  pm: "±",
  times: "×",
  div: "÷",
  leq: "≤",
  geq: "≥",
  neq: "≠",
  approx: "≈",
  to: "→",
  deg: "°",
  sin: "sin",
  cos: "cos",
  tan: "tan",
  ln: "ln",
  log: "log",
};

export const FORMULA_SNIPPETS = [
  { label: "Fraction", insert: "\\frac{a}{b}" },
  { label: "Puissance", insert: "x^{2}" },
  { label: "Indice", insert: "x_{1}" },
  { label: "Racine", insert: "\\sqrt{x}" },
  { label: "π", insert: "\\pi" },
  { label: "α", insert: "\\alpha" },
  { label: "Δ", insert: "\\Delta" },
  { label: "≤", insert: "\\leq" },
  { label: "×", insert: "\\times" },
  { label: "→", insert: "\\to" },
];

const NARROW = "ilj.,:;'|!()[]{}";

function measure(text, size) {
  let width = 0;
  for (const ch of String(text)) {
    if (NARROW.includes(ch)) width += 0.3 * size;
    else if (/[A-Z]/.test(ch)) width += 0.66 * size;
    else width += 0.54 * size;
  }
  return width;
}

function readGroup(src, start) {
  let depth = 0;
  for (let i = start; i < src.length; i += 1) {
    if (src[i] === "{") depth += 1;
    else if (src[i] === "}") {
      depth -= 1;
      if (depth === 0) return { content: src.slice(start + 1, i), end: i + 1 };
    }
  }
  return { content: src.slice(start + 1), end: src.length };
}

function readAtom(src, index) {
  const ch = src[index];
  if (ch === undefined) return { node: { type: "seq", items: [] }, end: index };
  if (ch === "{") {
    const group = readGroup(src, index);
    return { node: parseSequence(group.content), end: group.end };
  }
  if (ch === "\\") {
    const match = /^\\([a-zA-Z]+)/.exec(src.slice(index));
    if (match) {
      const name = match[1];
      let cursor = index + match[0].length;
      if (name === "frac") {
        const first = readAtom(src, cursor);
        const second = readAtom(src, first.end);
        return { node: { type: "frac", num: first.node, den: second.node }, end: second.end };
      }
      if (name === "sqrt") {
        const inner = readAtom(src, cursor);
        return { node: { type: "sqrt", inner: inner.node }, end: inner.end };
      }
      return { node: { type: "symbol", name }, end: cursor };
    }
  }
  return { node: { type: "char", ch }, end: index + 1 };
}

function parseSequence(src) {
  const items = [];
  let i = 0;
  while (i < src.length) {
    if (/\s/.test(src[i])) {
      i += 1;
      continue;
    }
    const { node, end } = readAtom(src, i);
    i = end;
    let sup = null;
    let sub = null;
    while (src[i] === "^" || src[i] === "_") {
      const isSup = src[i] === "^";
      const script = readAtom(src, i + 1);
      if (isSup) sup = script.node;
      else sub = script.node;
      i = script.end;
    }
    if (sup || sub) items.push({ type: "script", base: node, sup, sub });
    else items.push(node);
  }
  return { type: "seq", items };
}

export function parseFormula(source) {
  try {
    return { ok: true, tree: parseSequence(String(source || "")), error: null };
  } catch (error) {
    return { ok: false, tree: null, error: error.message || "Formule invalide" };
  }
}

/* ------------------------------- mise en page ------------------------------ */

function textBox(text, size, color, italic) {
  const width = measure(text, size);
  return {
    w: width,
    h: size * 0.72,
    d: size * 0.24,
    draw(x, y, out) {
      out.push({
        k: "text",
        x,
        y,
        text,
        size,
        color,
        italic: Boolean(italic),
      });
    },
  };
}

function seqBox(node, size, color) {
  const boxes = (node.items || []).map((item) => layoutNode(item, size, color));
  const width = boxes.reduce((sum, box) => sum + box.w, 0);
  return {
    w: width,
    h: Math.max(0, ...boxes.map((b) => b.h)),
    d: Math.max(0, ...boxes.map((b) => b.d)),
    draw(x, y, out) {
      let cursor = x;
      boxes.forEach((box) => {
        box.draw(cursor, y, out);
        cursor += box.w;
      });
    },
  };
}

function fracBox(node, size, color) {
  const num = layoutNode(node.num, size * 0.88, color);
  const den = layoutNode(node.den, size * 0.88, color);
  const gap = size * 0.14;
  const axis = size * 0.3;
  const width = Math.max(num.w, den.w) + size * 0.28;
  return {
    w: width,
    h: num.h + num.d + gap + axis,
    d: Math.max(0, den.h + den.d + gap - axis),
    draw(x, y, out) {
      const ruleY = y - axis;
      num.draw(x + (width - num.w) / 2, ruleY - gap - num.d, out);
      out.push({ k: "line", x1: x + width * 0.06, y1: ruleY, x2: x + width * 0.94, y2: ruleY, color, width: Math.max(1, size * 0.055) });
      den.draw(x + (width - den.w) / 2, ruleY + gap + den.h, out);
    },
  };
}

function sqrtBox(node, size, color) {
  const inner = layoutNode(node.inner, size, color);
  const pad = size * 0.56;
  const width = inner.w + pad + size * 0.08;
  const top = inner.h + size * 0.16;
  return {
    w: width,
    h: top,
    d: inner.d,
    draw(x, y, out) {
      const y0 = y - size * 0.28;
      const y1 = y - size * 0.1;
      const apex = y - top;
      out.push({
        k: "path",
        d: `M${x} ${y0} L${x + size * 0.16} ${y1} L${x + size * 0.3} ${apex} L${x + width} ${apex}`,
        color,
        width: Math.max(1, size * 0.06),
      });
      inner.draw(x + pad, y, out);
    },
  };
}

function scriptBox(node, size, color) {
  const base = layoutNode(node.base, size, color);
  const sup = node.sup ? layoutNode(node.sup, size * 0.66, color) : null;
  const sub = node.sub ? layoutNode(node.sub, size * 0.66, color) : null;
  const width = base.w + Math.max(sup ? sup.w : 0, sub ? sub.w : 0) + size * 0.06;
  return {
    w: width,
    h: Math.max(base.h, sup ? sup.h + size * 0.4 : 0),
    d: Math.max(base.d, sub ? sub.d + size * 0.16 : 0),
    draw(x, y, out) {
      base.draw(x, y, out);
      if (sup) sup.draw(x + base.w + size * 0.04, y - size * 0.4, out);
      if (sub) sub.draw(x + base.w + size * 0.04, y + size * 0.16, out);
    },
  };
}

function layoutNode(node, size, color) {
  if (!node) return textBox("", size, color, false);
  switch (node.type) {
    case "char": {
      const italic = /[a-zA-Z]/.test(node.ch);
      return textBox(node.ch, size, color, italic);
    }
    case "symbol": {
      const text = FORMULA_SYMBOLS[node.name] || node.name;
      const italic = /^[a-z]$/i.test(text) && text.length === 1;
      return textBox(text, size, color, italic);
    }
    case "frac":
      return fracBox(node, size, color);
    case "sqrt":
      return sqrtBox(node, size, color);
    case "script":
      return scriptBox(node, size, color);
    case "seq":
    default:
      return seqBox(node, size, color);
  }
}

/**
 * Met en page une formule.
 * Retourne { ok, width, height, elements, error } — éléments prêts pour le SVG.
 */
export function layoutFormula(source, size = 24, color = "#17243C") {
  const parsed = parseFormula(source);
  if (!parsed.ok) return { ok: false, width: 0, height: 0, elements: [], error: parsed.error };
  const box = layoutNode(parsed.tree, size, color);
  if (!box.w) return { ok: false, width: 0, height: 0, elements: [], error: "Formule vide" };
  const elements = [];
  box.draw(0, box.h, elements);
  return { ok: true, width: box.w, height: box.h + box.d, elements, error: null };
}