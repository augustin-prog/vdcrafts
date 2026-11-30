/**
 * Préférences de l'assistant, partagées entre la fenêtre IA et les paramètres
 * du compte : identité par défaut (Vizio, Crafta ou choix libre) et
 * conservation de l'historique / de la mémoire entre les conversations.
 * Par défaut, rien n'est conservé.
 */
export const PREFS_KEY = "vdcraft-assistant-prefs";
export const MESSAGES_KEY = "vdcraft-assistant-messages";
export const MEMORY_KEY = "vdcraft-assistant-memory";
export const PREFS_EVENT = "vdcraft-assistant-prefs-changed";

export const DEFAULT_PREFS = { identity: "vizio", history: false, memory: false };

export function readPrefs() {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return { ...DEFAULT_PREFS, ...parsed };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function writePrefs(patch) {
  const next = { ...readPrefs(), ...patch };
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    if (!next.history) window.localStorage.removeItem(MESSAGES_KEY);
    if (!next.memory) window.localStorage.removeItem(MEMORY_KEY);
  } catch {
    /* stockage indisponible : les préférences valent pour la session */
  }
  window.dispatchEvent(new Event(PREFS_EVENT));
  return next;
}

export function clearConversation() {
  try {
    window.localStorage.removeItem(MESSAGES_KEY);
    window.localStorage.removeItem(MEMORY_KEY);
  } catch {
    /* stockage indisponible */
  }
  window.dispatchEvent(new Event(PREFS_EVENT));
}