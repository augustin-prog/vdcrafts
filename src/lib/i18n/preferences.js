/**
 * Langues propres aux contenus : noms géographiques et libellés automatiques.
 * Chaque réglage suit par défaut la langue de l'interface ("auto") et peut être
 * changé séparément. Les textes saisis par l'utilisateur ne sont jamais traduits.
 */
export const LANGUAGE_PREFS_KEY = "vdcraft-language-prefs";

export const DEFAULT_LANGUAGE_PREFS = {
  geo: "auto", // "auto" | "fr" | "en"
  labels: "auto", // "auto" | "fr" | "en"
};

export const LANGUAGE_CHOICES = [
  { value: "auto", labelFr: "Suivre l'interface", labelEn: "Follow interface" },
  { value: "fr", labelFr: "Français", labelEn: "French" },
  { value: "en", labelFr: "Anglais", labelEn: "English" },
];

const allowed = ["auto", "fr", "en"];

export function readLanguagePrefs() {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_PREFS_KEY);
    const parsed = stored ? JSON.parse(stored) : {};
    return {
      geo: allowed.includes(parsed.geo) ? parsed.geo : "auto",
      labels: allowed.includes(parsed.labels) ? parsed.labels : "auto",
    };
  } catch {
    return { ...DEFAULT_LANGUAGE_PREFS };
  }
}

export function writeLanguagePrefs(patch) {
  const next = { ...readLanguagePrefs(), ...patch };
  try {
    window.localStorage.setItem(LANGUAGE_PREFS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(LANGUAGE_PREFS_KEY));
  } catch {
    /* stockage indisponible */
  }
  return next;
}

export function resetLanguagePrefs() {
  try {
    window.localStorage.removeItem(LANGUAGE_PREFS_KEY);
    window.dispatchEvent(new Event(LANGUAGE_PREFS_KEY));
  } catch {
    /* stockage indisponible */
  }
  return { ...DEFAULT_LANGUAGE_PREFS };
}

/** Résout un réglage ("auto" ou langue explicite) vers une langue concrète. */
export function resolveLang(choice, interfaceLang) {
  if (choice === "fr" || choice === "en") return choice;
  return interfaceLang === "en" ? "en" : "fr";
}