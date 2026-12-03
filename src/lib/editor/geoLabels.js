import { COUNTRY_NAMES } from "./countryNames";

/**
 * Noms des territoires dans la langue choisie.
 * Les fonds de carte modernes fournissent un identifiant stable (code ISO 3166-1
 * alpha-3) : il donne directement la traduction, sans table de noms à maintenir.
 * Les entités sans code stable (cartes historiques, régions, découpages nommés)
 * gardent exactement le nom fourni par la source : aucune appellation historique
 * ni aucun texte saisi n'est réécrit.
 */
export function isRegionCode(value) {
  return typeof value === "string" && /^[A-Za-z]{3}$/.test(value);
}

export function regionLabel(code, lang = "fr") {
  if (!isRegionCode(code)) return null;
  const entry = COUNTRY_NAMES[code.toUpperCase()];
  if (!entry) return null;
  return lang === "en" ? entry[1] : entry[0];
}

/** Libellé affiché d'une entité de carte, dans la langue demandée. */
export function territoryLabel(feature, lang = "fr") {
  if (!feature) return "";
  return regionLabel(feature.code, lang) || feature.name || "";
}