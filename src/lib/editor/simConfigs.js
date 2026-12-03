/**
 * Configurations multiples des simulations.
 * Chaque configuration porte son propre modèle (`params.kind`) et son état
 * complet : changer de configuration ou de modèle ne perd plus aucun réglage.
 * `el.sim` reste la configuration affichée : les moteurs de calcul et les
 * rendus existants sont inchangés.
 */
import { SIM_DEFAULTS } from "./simulations";

const makeId = () => `sc${Math.random().toString(36).slice(2, 8)}`;

export const configDefaults = (kind) => ({ ...(SIM_DEFAULTS[kind] || SIM_DEFAULTS.lens) });

export const configKind = (config, fallback = "lens") => config?.params?.kind || fallback;

const normalize = (config, fallbackKind) => {
  const kind = configKind(config, fallbackKind);
  return {
    id: config.id,
    name: config.name || "Configuration",
    params: { ...configDefaults(kind), ...(config.params || {}), kind },
  };
};

/** Toutes les configurations de l'élément, tous modèles confondus. */
export function configsOf(el) {
  const fallbackKind = el?.sim?.kind || "lens";
  const list = Array.isArray(el?.simConfigs) ? el.simConfigs.filter((c) => c && c.id) : [];
  if (list.length) return list.map((c) => normalize(c, fallbackKind));
  // Identifiant stable tant que la configuration n'a pas été enregistrée,
  // pour que le sélecteur ne change pas d'une frappe à l'autre.
  return [
    {
      id: el?.activeConfigId || "config-1",
      name: "Configuration 1",
      params: { ...configDefaults(fallbackKind), ...(el?.sim || {}), kind: fallbackKind },
    },
  ];
}

/** Configurations du modèle affiché uniquement. */
export function configsOfKind(el, kind) {
  const target = kind || el?.sim?.kind || "lens";
  return configsOf(el).filter((config) => configKind(config, target) === target);
}

export function activeConfigId(el, configs) {
  if (configs.some((c) => c.id === el?.activeConfigId)) return el.activeConfigId;
  return configs[0]?.id;
}

/** Recopie l'état affiché dans sa configuration avant tout changement. */
function withCurrentSaved(el, configs) {
  const id = activeConfigId(el, configs);
  return configs.map((c) => (c.id === id ? { ...c, params: { ...c.params, ...(el?.sim || {}) } } : c));
}

/** Enregistre les paramètres modifiés dans la configuration affichée. */
export function patchActiveFrom(el, values) {
  const configs = configsOf(el);
  const id = activeConfigId(el, configs);
  const params = { ...(el?.sim || {}), ...values };
  return {
    sim: params,
    activeConfigId: id,
    simConfigs: configs.map((c) => (c.id === id ? { ...c, params } : c)),
  };
}

/** Affiche une autre configuration du même modèle, sans rien réinitialiser. */
export function switchConfigFrom(el, id) {
  const saved = withCurrentSaved(el, configsOf(el));
  const target = saved.find((c) => c.id === id);
  if (!target) return null;
  return { sim: { ...target.params }, activeConfigId: id, simConfigs: saved };
}

/**
 * Change de modèle : les configurations du modèle précédent sont conservées et
 * celles du modèle choisi sont restaurées telles quelles (créées au besoin).
 */
export function switchKindFrom(el, kind) {
  const saved = withCurrentSaved(el, configsOf(el));
  const existing = saved.find((c) => configKind(c, kind) === kind);
  if (existing) {
    return { sim: { ...existing.params }, activeConfigId: existing.id, simConfigs: saved };
  }
  const params = { ...configDefaults(kind), kind };
  const config = { id: makeId(), name: "Configuration 1", params };
  return { sim: { ...params }, activeConfigId: config.id, simConfigs: [...saved, config] };
}

export function addConfigFrom(el, duplicate = false) {
  const configs = configsOf(el);
  const kind = el?.sim?.kind || "lens";
  const params = duplicate ? { ...(el?.sim || configDefaults(kind)), kind } : { ...configDefaults(kind), kind };
  const sameKind = configs.filter((c) => configKind(c, kind) === kind);
  const config = { id: makeId(), name: `Configuration ${sameKind.length + 1}`, params };
  return { sim: { ...params }, activeConfigId: config.id, simConfigs: [...configs, config] };
}

export function removeConfigFrom(el, id) {
  const configs = configsOf(el);
  const current = id || activeConfigId(el, configs);
  const target = configs.find((c) => c.id === current);
  if (!target) return null;
  const kind = configKind(target, el?.sim?.kind || "lens");
  const sameKind = configs.filter((c) => configKind(c, kind) === kind);
  if (sameKind.length <= 1) return null;
  const next = configs.filter((c) => c.id !== current);
  const fallback = sameKind.find((c) => c.id !== current);
  return { sim: { ...fallback.params }, activeConfigId: fallback.id, simConfigs: next };
}

export function renameConfigFrom(el, id, name) {
  const configs = configsOf(el);
  const current = id || activeConfigId(el, configs);
  return configs.map((c) => (c.id === current ? { ...c, name } : c));
}

/** Réinitialise uniquement la configuration affichée. */
export function resetConfigFrom(el) {
  const configs = configsOf(el);
  const id = activeConfigId(el, configs);
  const active = configs.find((c) => c.id === id);
  const params = configDefaults(configKind(active, el?.sim?.kind || "lens"));
  return { sim: params, activeConfigId: id, simConfigs: configs.map((c) => (c.id === id ? { ...c, params } : c)) };
}