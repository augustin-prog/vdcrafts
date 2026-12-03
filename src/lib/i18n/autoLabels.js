import { readLanguagePrefs, resolveLang } from "./preferences";

/**
 * Libellé proposé automatiquement (titre de graphique, nom de série…).
 * Suit le réglage « Libellés automatiques », lui-même calé sur la langue de
 * l'interface par défaut. Les textes déjà saisis par l'utilisateur ne bougent pas.
 */
export function autoLabel(fr, en) {
  if (typeof document === "undefined") return fr;
  const interfaceLang = document.documentElement.lang === "en" ? "en" : "fr";
  const choice = readLanguagePrefs().labels;
  return resolveLang(choice, interfaceLang) === "en" ? en : fr;
}