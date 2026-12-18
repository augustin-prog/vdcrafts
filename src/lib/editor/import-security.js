import { parseSafeJSON } from "../document-security.js";
import { boundedContentBytes } from "../project-security.js";

const limits = { image: 10_000_000, svg: 1_000_000, geojson: 2_000_000, csv: 1_000_000, project: 10_000_000 };
const error = (fr, en, lang) => new Error(lang === "en" ? en : fr);

export function checkImportSize(file, kind, lang) {
  const max = limits[kind];
  if (!max || !Number.isSafeInteger(file?.size) || file.size <= 0 || file.size > max) {
    throw error(`Fichier vide ou trop volumineux (maximum ${(max || 0)/1_000_000} Mo).`, `Empty or oversized file (maximum ${(max || 0)/1_000_000} MB).`, lang);
  }
}

export function rasterKind(bytes) {
  if (bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)) return "image/png";
  if (bytes.length >= 3 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255) return "image/jpeg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4))==="RIFF" && String.fromCharCode(...bytes.slice(8,12))==="WEBP") return "image/webp";
  return null;
}

export async function assertRasterFile(file, lang) {
  checkImportSize(file, "image", lang);
  const detected = rasterKind(new Uint8Array(await file.slice(0,12).arrayBuffer()));
  const declared = (file.type || "").toLowerCase();
  const normalized = declared === "image/jpg" ? "image/jpeg" : declared;
  if (!detected || (normalized && normalized !== "application/octet-stream" && normalized !== detected)) throw error("Image PNG, JPEG ou WebP invalide.", "Invalid PNG, JPEG or WebP image.", lang);
  return detected;
}

// Static SVG image subset. Reject unsupported content rather than silently
// altering a drawing. No scripts, embedded documents, stylesheets or remote links.
const SVG = "http://www.w3.org/2000/svg";
const XLINK = "http://www.w3.org/1999/xlink";
const XML = "http://www.w3.org/XML/1998/namespace";
const XMLNS = "http://www.w3.org/2000/xmlns/";
const tags = new Set("svg g defs symbol use path rect circle ellipse line polyline polygon text tspan textPath title desc linearGradient radialGradient stop clipPath mask pattern marker".split(" "));
const attrs = new Set("id class version viewBox width height x y x1 y1 x2 y2 cx cy r rx ry fx fy fr d points transform preserveAspectRatio fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit opacity color font-family font-size font-weight font-style text-anchor dominant-baseline alignment-baseline letter-spacing word-spacing text-decoration dx dy rotate textLength lengthAdjust display visibility vector-effect shape-rendering gradientUnits gradientTransform spreadMethod offset stop-color stop-opacity clip-path clip-rule clipPathUnits mask maskUnits maskContentUnits patternUnits patternContentUnits patternTransform marker-start marker-mid marker-end markerWidth markerHeight markerUnits refX refY orient href startOffset method spacing".split(" "));
const localRef = /^#[A-Za-z_][A-Za-z0-9_.:-]*$/;
const localPaint = /^url\(\s*#[A-Za-z_][A-Za-z0-9_.:-]*\s*\)$/i;
export function isStaticSvgAttribute(name, value, namespace = null) {
  if (namespace === XMLNS) return (name === "xmlns" && value === SVG) || (name === "xmlns:xlink" && value === XLINK);
  if (namespace === XML) return name === "xml:space" || name === "xml:lang";
  if (namespace !== null && namespace !== XLINK) return false;
  if (name === "href" || name === "xlink:href") return localRef.test(value.trim());
  if (namespace !== null || !attrs.has(name)) return false;
  // Reject escapes/comments and all non-local paint-server references.
  if (/[\\]/.test(value) || value.includes("/*")) return false;
  if (/url\s*\(/i.test(value)) return localPaint.test(value.trim());
  return true;
}
export function staticSvgText(text, lang) {
  const invalid = () => error("SVG non pris en charge : utilisez un dessin statique sans script, style CSS, filtre ou ressource externe (ou exportez en PNG).", "Unsupported SVG: use a static drawing without scripts, CSS styles, filters or external resources (or export as PNG).", lang);
  if (typeof text !== "string" || text.length > limits.svg || /<!\s*(?:DOCTYPE|ENTITY)/i.test(text)) throw invalid();
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  if (doc.documentElement?.localName !== "svg" || doc.documentElement.namespaceURI !== SVG || doc.getElementsByTagNameNS("*","parsererror").length) throw invalid();
  if ([...doc.childNodes].some(n => n.nodeType === 7 || n.nodeType === 10)) throw invalid();
  const stack = [[doc.documentElement,0]];
  let count=0;
  while (stack.length) {
    const [node,depth] = stack.pop();
    if (++count>20_000 || depth>64 || node.namespaceURI!==SVG || !tags.has(node.localName)) throw invalid();
    for (const attr of node.attributes) if (!isStaticSvgAttribute(attr.name,attr.value,attr.namespaceURI)) throw invalid();
    for (const child of node.childNodes) {
      if (child.nodeType===1) stack.push([child,depth+1]);
      else if (![3,4,8].includes(child.nodeType)) throw invalid();
    }
  }
  return new XMLSerializer().serializeToString(doc.documentElement);
}
export function readImportedJSON(text, kind) {
  const value = parseSafeJSON(text);
  if (kind === "geojson" && (value?.type !== "FeatureCollection" || !Array.isArray(value.features) || !value.features.length)) throw new Error("GeoJSON invalide.");
  if (kind === "project") {
    const doc = value?.content || value;
    validateImportedProject(doc);
  }
  return value;
}

const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const validId = value => typeof value === "string" && value.length > 0 && value.length <= 200;
const knownTypes = new Set("shape text line draw map image chart legend table timeline button icon graph quiz science geometry sim formula math".split(" "));
const required = { map:"map", chart:"chart", legend:"legend", table:"table", timeline:"timeline", graph:"graph", quiz:"quiz", geometry:"geometry", sim:"sim", formula:"formula", math:"math" };
export function validateImportedProject(doc) {
  const invalid = () => { throw new Error("Fichier projet invalide ou incompatible."); };
  if (!object(doc) || !object(doc.settings) || ![doc.settings.width, doc.settings.height].every(n => Number.isFinite(n) && n > 0 && n <= 10000) || !Array.isArray(doc.pages) || !doc.pages.length || doc.pages.length > 2000) invalid();
  boundedContentBytes(doc);
  const pages = new Set();
  for (const p of doc.pages) {
    if (!object(p) || !validId(p.id) || pages.has(p.id) || !Array.isArray(p.layers) || !p.layers.length || !Array.isArray(p.elements) || (p.steps != null && !Array.isArray(p.steps))) invalid();
    pages.add(p.id);
    const layers = new Set();
    for (const layer of p.layers) {
      if (!object(layer) || !validId(layer.id) || layers.has(layer.id)) invalid();
      layers.add(layer.id);
    }
    const ids = new Set();
    for (const e of p.elements) {
      if (!object(e) || !validId(e.id) || ids.has(e.id) || !knownTypes.has(e.type) || !object(e.style) ||
          !layers.has(e.layerId) || ![e.x,e.y,e.w,e.h,e.rotation ?? 0].every(Number.isFinite) || e.w < 0 || e.h < 0 ||
          (required[e.type] && !object(e[required[e.type]])) ||
          (e.interactions != null && !Array.isArray(e.interactions)) ||
          (e.animations != null && !Array.isArray(e.animations))) invalid();
      if (e.interactions?.some(it => !object(it) || !Array.isArray(it.actions) || it.actions.some(a => !object(a)))) invalid();
      ids.add(e.id);
    }
    for (const step of p.steps || []) {
      if (!object(step) || !object(step.snapshot) || !Array.isArray(step.snapshot.elements) || (step.snapshot.layers != null && !Array.isArray(step.snapshot.layers))) invalid();
    }
  }
  if (doc.styles != null && !Array.isArray(doc.styles)) invalid();
  return doc;
}
