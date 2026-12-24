import { jsPDF } from "jspdf";
import { rasterKind, staticSvgText } from "./import-security.js";

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function slugify(value) {
  return (value || "vdcraft")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export async function serializeCanvas(svgEl, width, height) {
  const clone = await exportableSvgClone(svgEl);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.setAttribute("viewBox", `0 0 ${width} ${height}`);
  return new XMLSerializer().serializeToString(clone);
}

/* ------------------------------ limites mémoire ------------------------------ */

// Au-delà, les navigateurs (surtout Safari) refusent ou vident le canevas.
export const MAX_EXPORT_SIDE = 8192;
export const MAX_EXPORT_PIXELS = 40000000;

export function exportSizeCheck(width, height, scale) {
  const w = Math.round((Number(width) || 0) * scale);
  const h = Math.round((Number(height) || 0) * scale);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return { ok: false, width: w, height: h, message: "Dimensions invalides." };
  if (w > MAX_EXPORT_SIDE || h > MAX_EXPORT_SIDE) {
    return {
      ok: false,
      width: w,
      height: h,
      message: `Trop grand pour un navigateur (${w} × ${h} px, maximum ${MAX_EXPORT_SIDE} px de côté). Réduisez le facteur.`,
    };
  }
  if (w * h > MAX_EXPORT_PIXELS) {
    return {
      ok: false,
      width: w,
      height: h,
      message: `Trop grand pour la mémoire disponible (${w} × ${h} px). Réduisez le facteur ou la page.`,
    };
  }
  return { ok: true, width: w, height: h, megapixels: (w * h) / 1e6 };
}

/** Sérialise un SVG en fixant séparément le cadre de dessin et la taille finale. */
export async function serializeSvg(svgEl, { viewWidth, viewHeight, width, height }) {
  const clone = await exportableSvgClone(svgEl);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.setAttribute("viewBox", `0 0 ${viewWidth} ${viewHeight}`);
  return new XMLSerializer().serializeToString(clone);
}

/** Rasterise une chaîne SVG à sa taille finale. `background` null = transparent. */
export function rasterizeSvg(svgString, width, height, { background = "#ffffff" } = {}) {
  const size = exportSizeCheck(width, height, 1);
  if (!size.ok) return Promise.reject(new Error(size.message));
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width);
        canvas.height = Math.round(height);
        const ctx = canvas.getContext("2d");
        if (background) {
          ctx.fillStyle = background;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas);
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Impossible de générer l'image"));
    };
    img.src = url;
  });
}

export async function exportRaster(svgEl, width, height, format = "png", scale = 2) {
  const svgString = await serializeCanvas(svgEl, width, height);
  const canvas = await rasterizeSvg(svgString, width * scale, height * scale, { background: "#ffffff" });
  const mime = format === "jpeg" ? "image/jpeg" : "image/png";
  return canvas.toDataURL(mime, 0.94);
}

export async function exportPDF(svgEl, width, height, filename) {
  const dataUrl = await exportRaster(svgEl, width, height, "png", 2);
  const orientation = width >= height ? "landscape" : "portrait";
  const pdf = new jsPDF({ orientation, unit: "px", format: [width, height] });
  pdf.addImage(dataUrl, "PNG", 0, 0, width, height);
  pdf.save(`${filename}.pdf`);
}

export async function exportSVG(svgEl, width, height, filename) {
  const svgString = await serializeCanvas(svgEl, width, height);
  downloadBlob(new Blob([svgString], { type: "image/svg+xml;charset=utf-8" }), `${filename}.svg`);
}

export function exportProject(project, doc) {
  const payload = {
    format: "velysim-project",
    version: 1,
    exported_at: new Date().toISOString(),
    title: project?.title || "Projet",
    subject: project?.subject || "",
    level: project?.level || "",
    content: doc,
  };
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }),
    `${slugify(project?.title)}.vdcraft.json`,
  );
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Lecture du fichier impossible"));
    reader.readAsText(file);
  });
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Lecture du fichier impossible"));
    reader.readAsDataURL(file);
  });
}

export function parseCSV(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const rows = lines.map((line) => line.split(/[;,\t]/).map((c) => c.trim().replace(/^"|"$/g, "")));
  const hasHeader = rows.length > 1 && Number.isNaN(Number(rows[0][1]?.replace(",", ".")));
  const body = hasHeader ? rows.slice(1) : rows;
  return body
    .map((row) => ({ label: row[0] || "", value: Number(String(row[1] ?? "").replace(",", ".")) || 0 }))
    .filter((d) => d.label);
}

// Export a self-contained snapshot. Never write temporary private signed URLs
// into an SVG download; browser SVG-as-image rasterization also blocks external
// image loads. Wait for signing instead of capturing an arbitrary timeout.
async function exportableSvgClone(svgEl) {
  const deadline = Date.now() + 15000;
  const visibleImages = (root, state, includeMaps = false) => [...root.querySelectorAll(`[data-imported-image-state="${state}"]${includeMaps ? ',[data-export-map-state="' + state + '"]' : ''}`)].filter(node => {
    for (let ancestor = node; ancestor && ancestor !== root; ancestor = ancestor.parentElement) {
      if (ancestor.hasAttribute("data-ui") || ancestor.getAttribute("opacity") === "0" || ancestor.getAttribute("display") === "none" || ancestor.getAttribute("visibility") === "hidden") return false;
    }
    return true;
  });
  while (visibleImages(svgEl, "pending", true).length) {
    if (Date.now() >= deadline) throw new Error("Chargement des images ou des cartes trop long. Réessayez.");
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (visibleImages(svgEl, "error", true).length) throw new Error("Une image ou une carte est indisponible. Rechargez le projet avant l’export.");
  const clone = svgEl.cloneNode(true);
  clone.querySelectorAll("[data-ui]").forEach(node => node.remove());
  const embedded = new Map();
  const ready = new Set(visibleImages(clone, "ready"));
  for (const node of clone.querySelectorAll("[data-imported-image-state]")) {
    if (!ready.has(node)) { node.remove(); continue; }
    const image = node;
    const href = image.getAttribute("href") || "";
    if (!href.startsWith("data:")) {
      // Private Supabase images are rendered with local object URLs, never
      // external signed URLs. Only same-origin object URLs can be embedded.
      const localBlob=href.startsWith("blob:")&&new URL(href).origin===window.location.origin;
      if (!localBlob&&!/^https?:\/\//i.test(href)) throw new Error("Source d’image non exportable.");
      if (!embedded.has(href)) embedded.set(href, await fetchExportImage(href));
      image.setAttribute("href", embedded.get(href));
      image.removeAttributeNS("http://www.w3.org/1999/xlink", "href");
    }
    image.removeAttribute("data-imported-image-state");
    image.removeAttribute("data-private-image");
  }
  return clone;
}

async function fetchExportImage(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal });
    if (!res.ok) throw new Error("Unavailable");
    const blob = await res.blob();
    if (!blob.size || blob.size > 10000000) throw new Error("Invalid image size");
    const mime = rasterKind(new Uint8Array(await blob.slice(0, 12).arrayBuffer()));
    if (mime) return await readFileAsDataUrl(new Blob([blob], { type: mime }));
    if (blob.type.split(";")[0] === "image/svg+xml" && blob.size <= 1000000) {
      return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(staticSvgText(await blob.text(), "fr"));
    }
    throw new Error("Invalid image format");
  } catch {
    // Don't expose the signed URL or its token in errors or exported documents.
    throw new Error("Une image n’a pas pu être intégrée à l’export. Vérifiez son accès et réessayez.");
  } finally { clearTimeout(timer); }
}
