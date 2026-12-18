import { assertRasterFile, checkImportSize, staticSvgText } from "./import-security.js";

const message = (lang, fr, en) => lang === "en" ? en : fr;
export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp";
export const SVG_ACCEPT = "image/svg+xml,.svg";

export function fitImageSize(width, height, maxWidth = 480, maxHeight = 360) {
  if (![width, height, maxWidth, maxHeight].every(n => Number.isFinite(n) && n > 0)) throw new Error("Invalid image dimensions");
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
}

async function dimensions(blob, lang) {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise((resolve, reject) => {
      const image = new Image();
      const invalid = () => reject(new Error(message(lang, "Image illisible ou endommagée.", "Unreadable or damaged image.")));
      const timer = setTimeout(invalid, 15000);
      image.onload = () => {
        clearTimeout(timer);
        const width = image.naturalWidth, height = image.naturalHeight;
        if (!width || !height || width * height > 40000000 || Math.max(width, height) > 16384) {
          reject(new Error(message(lang, "Dimensions de l’image trop grandes ou invalides (40 Mpx, 16 384 px par côté maximum).", "Invalid or oversized image dimensions (40 MP, 16,384 px per side maximum).")));
          return;
        }
        resolve({ width, height });
      };
      image.onerror = () => { clearTimeout(timer); invalid(); };
      image.src = url;
    });
  } finally { URL.revokeObjectURL(url); }
}

// Raster files stay private; only the permanent URI is saved, never a signed URL.
// SVGs use the same strict static subset on import and replacement.
export async function prepareImageImport(file, { svg = false, lang = "fr", upload, local = false }) {
  if (svg) {
    checkImportSize(file, "svg", lang);
    const text = staticSvgText(await file.text(), lang);
    const { width, height } = await dimensions(new Blob([text], { type: "image/svg+xml" }), lang);
    return { fileUri: "", src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text), ...fitImageSize(width, height) };
  }
  const mime = await assertRasterFile(file, lang);
  const normalized = file.type === mime ? file : new File([file], file.name, { type: mime, lastModified: file.lastModified });
  if (local && normalized.size > 2000000) throw new Error(message(lang, "En mode invité, choisissez une image de 2 Mo maximum.", "In guest mode, choose an image up to 2 MB."));
  const { width, height } = await dimensions(normalized, lang);
  if (local) {
    // Guest projects never upload files or depend on an authenticated session.
    const src = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error(message(lang, "Lecture de l’image impossible.", "Could not read the image.")));
      reader.readAsDataURL(normalized);
    });
    return { fileUri: "", src, ...fitImageSize(width, height) };
  }
  const result = await upload({ file: normalized });
  if (typeof result?.file_uri !== "string" || !result.file_uri.trim()) {
    throw new Error(message(lang, "Le stockage privé n’a pas confirmé l’envoi. Réessayez.", "Private storage did not confirm the upload. Try again."));
  }
  return { fileUri: result.file_uri, src: "", ...fitImageSize(width, height) };
}
