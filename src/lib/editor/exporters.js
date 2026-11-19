import { jsPDF } from "jspdf";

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
  return (value || "educroquis")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export function serializeCanvas(svgEl, width, height) {
  const clone = svgEl.cloneNode(true);
  clone.querySelectorAll("[data-ui]").forEach((node) => node.remove());
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.setAttribute("viewBox", `0 0 ${width} ${height}`);
  return new XMLSerializer().serializeToString(clone);
}

function svgToImage(svgString, width, height, scale) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Impossible de générer l'image"));
    };
    img.src = url;
  });
}

export async function exportRaster(svgEl, width, height, format = "png", scale = 2) {
  const svgString = serializeCanvas(svgEl, width, height);
  const canvas = await svgToImage(svgString, width, height, scale);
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

export function exportSVG(svgEl, width, height, filename) {
  const svgString = serializeCanvas(svgEl, width, height);
  downloadBlob(new Blob([svgString], { type: "image/svg+xml;charset=utf-8" }), `${filename}.svg`);
}

export function exportProject(project, doc) {
  const payload = {
    format: "educroquis-project",
    version: 1,
    exported_at: new Date().toISOString(),
    title: project?.title || "Projet",
    subject: project?.subject || "",
    level: project?.level || "",
    content: doc,
  };
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }),
    `${slugify(project?.title)}.educroquis.json`,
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