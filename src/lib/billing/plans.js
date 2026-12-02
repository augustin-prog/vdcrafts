/**
 * Offres VDCraft — valeurs par défaut, partagées par l'interface et le serveur.
 *
 * Le serveur ne fait jamais confiance à ces valeurs telles quelles : il relit la
 * configuration enregistrée par l'administrateur (PlatformConfig) et borne
 * chaque nombre avant de l'appliquer. Ce fichier sert de référence lisible et
 * de repli si aucune configuration n'a encore été enregistrée.
 *
 * -1 signifie « sans quota commercial fixe » ; la limite technique affichée
 * reste celle du champ `technical`.
 */

export const PLAN_IDS = ["guest", "free", "plus"];

export const DEFAULT_AI = {
  // Appels génératifs autorisés (les réponses enregistrées ne sont jamais comptées).
  enabled: true,
  credits_per_generation: 1,
  global_monthly_budget_credits: 500,
  rate_limit_per_minute: 5,
  stop_when_budget_reached: true,
  // Le mode invité ne déclenche jamais d'appel génératif.
  guest_generative_allowed: false,
  count_recorded_answers: false,
};

/**
 * Interrupteur serveur du paiement simulé.
 *
 * Fermé par défaut : sans vérification d'un prestataire de paiement, aucun
 * utilisateur ne peut s'accorder l'offre Plus. Un administrateur peut ouvrir
 * explicitement le mode test depuis son tableau de bord, et le refermer à tout
 * moment (l'offre retombe alors sur Free, sans rien supprimer).
 */
export const DEFAULT_BILLING = {
  sandbox_checkout_enabled: false,
};

export const DEFAULT_PLANS = {
  guest: {
    id: "guest",
    label: { fr: "Invité", en: "Guest" },
    price_cents: 0,
    currency: "EUR",
    commercial_cap: true,
    quotas: {
      projects: 0,
      pages_per_project: 3,
      objects_per_project: 100,
      folders: 0,
      layers_per_project: 5,
      ai_generations_per_month: 0,
      storage_mb: 0,
    },
    technical: {
      pages_per_project: 3,
      objects_per_project: 100,
      layers_per_project: 5,
    },
  },
  free: {
    id: "free",
    label: { fr: "Free", en: "Free" },
    price_cents: 0,
    currency: "EUR",
    commercial_cap: true,
    quotas: {
      projects: 10,
      pages_per_project: 20,
      objects_per_project: 500,
      folders: 5,
      layers_per_project: 30,
      ai_generations_per_month: 5,
      storage_mb: 200,
    },
    technical: {
      pages_per_project: 20,
      objects_per_project: 500,
      layers_per_project: 30,
    },
  },
  plus: {
    id: "plus",
    label: { fr: "Plus", en: "Plus" },
    price_cents: 299,
    currency: "EUR",
    commercial_cap: false,
    quotas: {
      projects: -1,
      pages_per_project: -1,
      objects_per_project: 5000,
      folders: -1,
      layers_per_project: -1,
      ai_generations_per_month: 50,
      storage_mb: 5000,
    },
    // Plafonds techniques explicites, seuls appliqués à l'offre Plus.
    technical: {
      projects: 500,
      pages_per_project: 300,
      folders: 200,
      layers_per_project: 120,
    },
  },
};

/** Une valeur -1 (ou nulle) signifie « pas de quota commercial fixe ». */
export function isUnlimited(value) {
  return value === -1 || value === null || value === undefined;
}

/** Limite réellement applicable : quota commercial, sinon plafond technique. */
export function effectiveLimit(plan, field) {
  const quota = plan?.quotas?.[field];
  if (!isUnlimited(quota)) return Number(quota);
  const technical = plan?.technical?.[field];
  return isUnlimited(technical) ? -1 : Number(technical);
}

export function formatPrice(priceCents, currency = "EUR", lang = "fr") {
  const value = Number(priceCents || 0) / 100;
  try {
    return new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR", {
      style: "currency",
      currency,
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}