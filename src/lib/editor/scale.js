// Calibration in document coordinates, independent of display zoom and export DPI.
// The calibration describes a planar drawing, not geographical distances.
export const SCALE_UNITS = ["mm", "cm", "m", "km"];
const MIN = 1e-9, MAX = 1e12;
const valid = n => typeof n === "number" && Number.isFinite(n) && n >= MIN && n <= MAX;

export function makeScale(referencePixels, referenceLength, unit) {
  if (!valid(referencePixels) || !valid(referenceLength) || !SCALE_UNITS.includes(unit)) return null;
  const pixelsPerUnit = referencePixels / referenceLength;
  if (!valid(pixelsPerUnit)) return null;
  return { referencePixels, referenceLength, unit };
}

export function readScale(raw) {
  if (!raw || typeof raw !== "object") return null;
  return makeScale(raw.referencePixels, raw.referenceLength, raw.unit);
}

export function scaledLength(pixels, raw) {
  const scale = readScale(raw);
  if (!scale || typeof pixels !== "number" || !Number.isFinite(pixels) || pixels < 0) return null;
  const result = pixels / scale.referencePixels * scale.referenceLength;
  return Number.isFinite(result) ? result : null;
}

export function scaleFrame(element, raw) {
  const width = scaledLength(element?.w, raw);
  const height = scaledLength(element?.h, raw);
  return width === null || height === null ? null : { width, height };
}
