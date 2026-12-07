/** Durée de conservation de la corbeille, réglable dans les paramètres. */
export const TRASH_DAYS_KEY = "vdcraft-trash-days";
export const DEFAULT_TRASH_DAYS = 30;

export function readTrashDays() {
  try {
    const value = Number(window.localStorage.getItem(TRASH_DAYS_KEY));
    if (Number.isFinite(value) && value >= 1 && value <= 365) return Math.round(value);
  } catch {
    /* stockage indisponible */
  }
  return DEFAULT_TRASH_DAYS;
}

export function writeTrashDays(days) {
  const value = Math.min(365, Math.max(1, Math.round(Number(days) || DEFAULT_TRASH_DAYS)));
  try {
    window.localStorage.setItem(TRASH_DAYS_KEY, String(value));
  } catch {
    /* stockage indisponible : la valeur vaut pour la session */
  }
  return value;
}

export function daysLeft(deletedAt, retentionDays) {
  if (!deletedAt) return retentionDays;
  const elapsed = (Date.now() - new Date(deletedAt).getTime()) / 86400000;
  return Math.max(0, Math.ceil(retentionDays - elapsed));
}
/** Seule une vraie date de suppression place un support dans la corbeille. */
export function isTrashed(project) {
  const value = project?.deleted_at;
  return typeof value === "string" && value.trim() !== "" && Number.isFinite(Date.parse(value));
}

/** Inclut les anciens supports sans champ, nuls ou restaurés avec une chaîne vide. */
export const activeProjectQuery = () => ({ $or: [{ deleted_at: { $exists: false } }, { deleted_at: null }, { deleted_at: "" }] });
