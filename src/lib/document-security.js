// Bounds for untrusted JSON before it reaches renderers or persistence.
export const MAX_JSON_DEPTH = 96;
export const MAX_JSON_NODES = 2_000_000;
const forbiddenKeys = new Set(["__proto__", "constructor", "prototype"]);

export function assertSafeDocumentTree(root) {
  const stack = [[root, 0]];
  let count = 0;
  while (stack.length) {
    const [value, depth] = stack.pop();
    if (++count > MAX_JSON_NODES || depth > MAX_JSON_DEPTH) throw new Error("Document trop complexe.");
    if (value === null || typeof value !== "object") continue;
    // JSON objects and arrays only; reject special prototypes.
    if (!Array.isArray(value) && ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new Error("Document invalide.");
    for (const key of Object.keys(value)) {
      if (forbiddenKeys.has(key)) throw new Error("Clé de document non autorisée.");
      if (count + stack.length >= MAX_JSON_NODES) throw new Error("Document trop complexe.");
      stack.push([value[key], depth + 1]);
    }
  }
  return root;
}

export function parseSafeJSON(text) {
  return assertSafeDocumentTree(JSON.parse(text));
}
