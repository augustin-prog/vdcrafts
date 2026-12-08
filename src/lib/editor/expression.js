/**
 * Évaluateur d'expressions mathématiques sûr.
 * Aucune exécution de code : l'expression est découpée puis analysée en un
 * arbre, et l'arbre est évalué par une fonction récursive fermée.
 * Utilisé par le tracé de fonctions de l'objet géométrique.
 */

const CONSTANTS = { pi: Math.PI, e: Math.E };

const FUNCTIONS = {
  sin: (v) => Math.sin(v),
  cos: (v) => Math.cos(v),
  tan: (v) => Math.tan(v),
  asin: (v) => Math.asin(v),
  acos: (v) => Math.acos(v),
  atan: (v) => Math.atan(v),
  sqrt: (v) => Math.sqrt(v),
  abs: (v) => Math.abs(v),
  ln: (v) => Math.log(v),
  log: (v) => Math.log10(v),
  exp: (v) => Math.exp(v),
  floor: (v) => Math.floor(v),
  ceil: (v) => Math.ceil(v),
  round: (v) => Math.round(v),
  sign: (v) => Math.sign(v),
};

const TWO_ARG = {
  min: (a, b) => Math.min(a, b),
  max: (a, b) => Math.max(a, b),
  pow: (a, b) => a ** b,
};

function tokenize(source) {
  const text = String(source || "").replace(/,/g, ".");
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < text.length && /[0-9.]/.test(text[j])) j += 1;
      const raw = text.slice(i, j);
      const num = Number(raw);
      if (!Number.isFinite(num)) throw new Error(`Nombre invalide : ${raw}`);
      tokens.push({ t: "num", v: num });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < text.length && /[a-zA-Z_0-9]/.test(text[j])) j += 1;
      tokens.push({ t: "name", v: text.slice(i, j).toLowerCase() });
      i = j;
      continue;
    }
    if ("+-*/^%();".includes(ch)) {
      tokens.push({ t: ch });
      i += 1;
      continue;
    }
    throw new Error(`Caractère non autorisé : ${ch}`);
  }
  return tokens;
}

function parse(tokens) {
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function expression() {
    let node = term();
    while (peek() && (peek().t === "+" || peek().t === "-")) {
      const op = next().t;
      node = { op, a: node, b: term() };
    }
    return node;
  }

  function term() {
    let node = unary();
    while (peek() && (peek().t === "*" || peek().t === "/" || peek().t === "%")) {
      const op = next().t;
      node = { op, a: node, b: unary() };
    }
    return node;
  }

  function unary() {
    if (peek() && peek().t === "-") {
      next();
      return { op: "neg", a: unary() };
    }
    if (peek() && peek().t === "+") {
      next();
      return unary();
    }
    return power();
  }

  function power() {
    const base = primary();
    if (peek() && peek().t === "^") {
      next();
      return { op: "^", a: base, b: unary() };
    }
    return base;
  }

  function primary() {
    const token = next();
    if (!token) throw new Error("Expression incomplète");
    if (token.t === "num") return { op: "num", v: token.v };
    if (token.t === "(") {
      const node = expression();
      if (!peek() || peek().t !== ")") throw new Error("Parenthèse fermante manquante");
      next();
      return node;
    }
    if (token.t === "name") {
      const name = token.v;
      if (peek() && peek().t === "(") {
        next();
        const args = [];
        if (peek() && peek().t !== ")") {
          args.push(expression());
          while (peek() && peek().t === ";") {
            next();
            args.push(expression());
          }
        }
        if (!peek() || peek().t !== ")") throw new Error("Parenthèse fermante manquante");
        next();
        if (Object.hasOwn(FUNCTIONS, name) && args.length === 1) return { op: "fn", name, args };
        if (Object.hasOwn(TWO_ARG, name) && args.length === 2) return { op: "fn2", name, args };
        throw new Error(`Fonction inconnue : ${name}`);
      }
      if (name === "x") return { op: "x" };
      if (Object.hasOwn(CONSTANTS, name)) return { op: "num", v: CONSTANTS[name] };
      throw new Error(`Symbole inconnu : ${name}`);
    }
    throw new Error("Expression invalide");
  }

  const tree = expression();
  if (pos < tokens.length) throw new Error("Expression invalide");
  return tree;
}

function evaluateNode(node, x) {
  switch (node.op) {
    case "num":
      return node.v;
    case "x":
      return x;
    case "neg":
      return -evaluateNode(node.a, x);
    case "+":
      return evaluateNode(node.a, x) + evaluateNode(node.b, x);
    case "-":
      return evaluateNode(node.a, x) - evaluateNode(node.b, x);
    case "*":
      return evaluateNode(node.a, x) * evaluateNode(node.b, x);
    case "/": {
      const den = evaluateNode(node.b, x);
      return den === 0 ? NaN : evaluateNode(node.a, x) / den;
    }
    case "%": {
      const den = evaluateNode(node.b, x);
      return den === 0 ? NaN : evaluateNode(node.a, x) % den;
    }
    case "^":
      return evaluateNode(node.a, x) ** evaluateNode(node.b, x);
    case "fn": {
      const fn = FUNCTIONS[node.name];
      const arg = evaluateNode(node.args[0], x);
      return fn ? fn(arg) : NaN;
    }
    case "fn2": {
      const fn = TWO_ARG[node.name];
      if (!fn) return NaN;
      return fn(evaluateNode(node.args[0], x), evaluateNode(node.args[1], x));
    }
    default:
      return NaN;
  }
}

/**
 * Compile une expression de la variable x.
 * Retourne { ok, error, evaluate } ; evaluate renvoie NaN hors domaine.
 */
export function compileExpression(source) {
  const text = String(source || "").trim();
  if (!text) return { ok: false, error: "Expression vide", evaluate: () => NaN };
  if (text.length > 1024) return { ok: false, error: "Expression trop longue", evaluate: () => NaN };
  try {
    const tree = parse(tokenize(text));
    return {
      ok: true,
      error: null,
      evaluate: (x) => {
        try {
          const value = evaluateNode(tree, x);
          return Number.isFinite(value) ? value : NaN;
        } catch {
          return NaN;
        }
      },
    };
  } catch (error) {
    return { ok: false, error: error.message || "Expression invalide", evaluate: () => NaN };
  }
}

/** Échantillonne une courbe y = f(x) sur [xMin, xMax] (segments finis seulement). */
export function sampleFunction(source, xMin, xMax, steps = 240) {
  const compiled = compileExpression(source);
  if (!compiled.ok) return { ok: false, error: compiled.error, segments: [] };
  const segments = [];
  let current = [];
  const span = xMax - xMin;
  for (let i = 0; i <= steps; i += 1) {
    const x = xMin + (span * i) / steps;
    const y = compiled.evaluate(x);
    if (!Number.isFinite(y)) {
      if (current.length > 1) segments.push(current);
      current = [];
      continue;
    }
    current.push({ x, y });
  }
  if (current.length > 1) segments.push(current);
  return { ok: true, error: null, segments };
}