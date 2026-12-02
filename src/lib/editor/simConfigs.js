/**
 * Configurations multiples d'une même simulation.
 * Chaque élément « sim » conserve une liste de configurations nommées et
 * l'identifiant de celle qui est affichée. `el.sim` reste la configuration
 * active : les moteurs de calcul et les rendus existants sont inchangés.
 */
import { SIM_DEFAULTS } from "./simulations";

const makeId = () => `sc${Math.random().toString(36).slice(2, 8)}`;

export const configDefaults = (kind) => ({ ...(SIM_DEFAULTS[kind] || SIM_DEFAULTS.lens) });

const normalize = (config, kind) => ({
  id: config.id,
  name: config.name || "Configuration",
  params: { ...configDefaults(config.params?.kind || kind), ...(config.params || {}) },
});

export function configsOf(el) {
  const kind = el?.sim?.kind || "lens";
  const list = Array.isArray(el?.simConfigs) ? el.simConfigs.filter((c) => c && c.id) : [];
  if (list.length) return list.map((c) => normalize(c, kind));
  return [{ id: makeId(), name: "Configuration 1", params: { ...configDefaults(kind), ...(el?.sim || {}) } }];
}

export function activeConfigId(el, configs) {
  if (configs.some((c) => c.id === el?.activeConfigId)) return el.activeConfigId;
  return configs[0].id;
}

/** Enregistre les paramètres modifiés dans la configuration affichée. */
export function patchActive(el, configs, params) {
  const id = activeConfigId(el, configs);
  return {
    sim: params,
    activeConfigId: id,
    simConfigs: configs.map((c) => (c.id === id ? { ...c, params } : c)),
  };
}

export function switchConfig(configs, id) {
  const target = configs.find((c) => c.id === id);
  if (!target) return null;
  return { sim: { ...target.params }, activeConfigId: id, simConfigs: configs };
}

export function addConfig(el, configs, duplicate = false) {
  const params = duplicate
    ? { ...(el?.sim || configDefaults(el?.sim?.kind || "lens")) }
    : configDefaults(el?.sim?.kind || "lens");
  const config = {
    id: makeId(),
    name: `Configuration ${configs.length + 1}`,
    params: { ...params },
  };
  return { sim: { ...params }, activeConfigId: config.id, simConfigs: [...configs, config] };
}

export function removeConfig(el, configs, id) {
  if (configs.length <= 1) return null;
  const next = configs.filter((c) => c.id !== id);
  const current = activeConfigId(el, configs);
  const target = current === id ? next[0] : next.find((c) => c.id === current) || next[0];
  return { sim: { ...target.params }, activeConfigId: target.id, simConfigs: next };
}

export function renameConfig(configs, id, name) {
  return configs.map((c) => (c.id === id ? { ...c, name } : c));
}

/** Réinitialise uniquement la configuration affichée. */
export function resetConfig(el, configs) {
  const id = activeConfigId(el, configs);
  const params = configDefaults(el?.sim?.kind || "lens");
  return { sim: params, activeConfigId: id, simConfigs: configs.map((c) => (c.id === id ? { ...c, params } : c)) };
}