import {checkedRows} from "../access-checks.js";
import { DEFAULT_AI, DEFAULT_BILLING, DEFAULT_PLANS, PLAN_IDS, effectiveLimit } from "./plans";
import { activeProjectQuery } from "@/lib/trash";
import { ownedProjectQuery } from "@/lib/project-security";

/**
 * Cœur des droits et des quotas, exécuté uniquement côté serveur.
 *
 * Rien ici ne fait confiance au navigateur : l'offre est lue dans la base
 * (Subscription), les quotas dans la configuration administrateur, et les
 * consommations dans UsageCounter. Aucun cache mémoire : Cloudflare Workers ne
 * partage pas d'état entre deux requêtes.
 */

const CONFIG_KEY = "quotas";
const GLOBAL_SCOPE_ID = "global";

const int = (value, fallback, min, max) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
};

const bool = (value, fallback) => (typeof value === "boolean" ? value : fallback);

export function sanitizePlans(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const id of PLAN_IDS) {
    const base = DEFAULT_PLANS[id];
    const given = source[id] && typeof source[id] === "object" ? source[id] : {};
    const quotas = {};
    for (const field of Object.keys(base.quotas)) {
      quotas[field] = int(given?.quotas?.[field], base.quotas[field], -1, 1000000);
    }
    const technical = {};
    for (const field of Object.keys(base.technical)) {
      technical[field] = int(given?.technical?.[field], base.technical[field], -1, 1000000);
    }
    out[id] = {
      id,
      label: base.label,
      price_cents: int(given?.price_cents, base.price_cents, 0, 100000),
      currency:
        typeof given?.currency === "string" && /^[A-Za-z]{3}$/.test(given.currency)
          ? given.currency.toUpperCase()
          : base.currency,
      commercial_cap: base.commercial_cap,
      quotas,
      technical,
    };
  }
  return out;
}

export function sanitizeAi(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    enabled: bool(source.enabled, DEFAULT_AI.enabled),
    credits_per_generation: int(source.credits_per_generation, DEFAULT_AI.credits_per_generation, 1, 100),
    global_monthly_budget_credits: int(
      source.global_monthly_budget_credits,
      DEFAULT_AI.global_monthly_budget_credits,
      0,
      1000000,
    ),
    rate_limit_per_minute: int(source.rate_limit_per_minute, DEFAULT_AI.rate_limit_per_minute, 0, 120),
    stop_when_budget_reached: bool(source.stop_when_budget_reached, DEFAULT_AI.stop_when_budget_reached),
    guest_generative_allowed: false,
    count_recorded_answers: false,
  };
}

export function sanitizeBilling(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    sandbox_checkout_enabled: bool(source.sandbox_checkout_enabled, DEFAULT_BILLING.sandbox_checkout_enabled),
  };
}

const asList = (page) => (Array.isArray(page) ? page : page?.items || []);

export async function loadConfig(base44) {
  const page = await base44.asServiceRole.entities.PlatformConfig.filter({ key: CONFIG_KEY }, { limit: 1 });
  const record = asList(page)[0] || null;
  return {
    record,
    plans: sanitizePlans(record?.plans),
    ai: sanitizeAi(record?.ai),
    billing: sanitizeBilling(record?.billing),
    updated_at: record?.updated_date || null,
  };
}

export const periodKey = (date = new Date()) => date.toISOString().slice(0, 7);
export const minuteKey = (date = new Date()) => date.toISOString().slice(0, 16);

/**
 * Une offre sans abonnement en cours retombe sur Free : l'accès n'est jamais coupé.
 * Une période échue (résiliation programmée ou renouvellement non confirmé)
 * ramène aussi à Free : les quotas Plus ne restent pas ouverts indéfiniment.
 */
export function resolvePlan(subscription, { sandboxEnabled = false, now = Date.now() } = {}) {
  if (!subscription) return "free";
  const status = String(subscription.status || "");
  if (status !== "active" && status !== "trialing") return "free";
  if (subscription.plan !== "plus") return "free";
  // Un abonnement de test n'accorde l'offre que tant que le paiement simulé est
  // ouvert. Un droit posé par un administrateur reste valable.
  if (subscription.sandbox === true && !sandboxEnabled && subscription.provider !== "manual") return "free";
  const end = subscription.current_period_end ? new Date(subscription.current_period_end).getTime() : null;
  if (!Number.isFinite(end) || end <= now) return "free";
  return "plus";
}

// Les anciens paiements simulés des comptes ordinaires n’accordent plus de droits.
async function canUseSandbox(base44, userId, subscription, enabled) {
  if (!enabled) return false;
  if (!subscription || subscription.sandbox !== true || subscription.provider === "manual") return true;
  try {
    const user = await base44.asServiceRole.entities.User.get(userId);
    return user?.role === "admin";
  } catch {
    return false;
  }
}

export async function getSubscription(base44, userId) {
  const page = await base44.asServiceRole.entities.Subscription.filter({ user_id: userId }, { limit: 1 });
  return checkedRows(page,{user_id:userId})[0] || null;
}

async function getCounter(base44, { scope, userId, period }) {
  const page = await base44.asServiceRole.entities.UsageCounter.filter(
    { scope, user_id: scope === "global" ? GLOBAL_SCOPE_ID : userId, period },
    { limit: 1 },
  );
  return checkedRows(page,{scope,user_id:scope==="global"?GLOBAL_SCOPE_ID:userId,period})[0] || null;
}

export async function projectCount(base44, userId) {
  return base44.asServiceRole.entities.Project.count({
    $and: [ownedProjectQuery(userId), activeProjectQuery()],
  });
}

export async function folderCount(base44, userId) {
  try {
    const result = await base44.asServiceRole.entities.Project.aggregate({
      query: { $and: [ownedProjectQuery(userId), activeProjectQuery()] },
      groupBy: "folder",
    });
    const rows = result?.rows || [];
    return rows.filter((row) => String(row?.folder || "").trim()).length;
  } catch {
    // Un regroupement indisponible ne doit pas bloquer l'accès aux supports.
    return 0;
  }
}

function publicSubscription(subscription) {
  if (!subscription) return null;
  return {
    plan: subscription.plan || "free",
    status: subscription.status || "inactive",
    sandbox: subscription.sandbox !== false,
    price_cents: Number(subscription.price_cents || 0),
    currency: subscription.currency || "EUR",
    current_period_start: subscription.current_period_start || null,
    current_period_end: subscription.current_period_end || null,
    cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
    started_at: subscription.started_at || null,
    canceled_at: subscription.canceled_at || null,
    last_payment_status: subscription.last_payment_status || null,
    payment_method: subscription.payment_method || null,
  };
}

function limitsForPlan(plan) {
  return {
      projects: effectiveLimit(plan, "projects"),
      pages_per_project: effectiveLimit(plan, "pages_per_project"),
      objects_per_project: effectiveLimit(plan, "objects_per_project"),
      folders: effectiveLimit(plan, "folders"),
      layers_per_project: effectiveLimit(plan, "layers_per_project"),
      ai_generations_per_month: Number(plan.quotas.ai_generations_per_month || 0),
      storage_mb: Number(plan.quotas.storage_mb || 0),
    };
}

// Saving content needs current plan limits, not AI counters or project/folder usage.
export async function getProjectWriteLimits(base44, userId) {
  const [config, subscription] = await Promise.all([loadConfig(base44), getSubscription(base44, userId)]);
  const planId = resolvePlan(subscription, { sandboxEnabled: await canUseSandbox(base44, userId, subscription, config.billing.sandbox_checkout_enabled) });
  return { plan: planId, limits: limitsForPlan(config.plans[planId]) };
}

export async function buildEntitlements(base44, userId) {
  const config = await loadConfig(base44);
  const subscription = await getSubscription(base44, userId);
  const planId = resolvePlan(subscription, { sandboxEnabled: await canUseSandbox(base44, userId, subscription, config.billing.sandbox_checkout_enabled) });
  const plan = config.plans[planId];
  const period = periodKey();

  const [userCounter, globalCounter, projects, folders] = await Promise.all([
    getCounter(base44, { scope: "user", userId, period }),
    getCounter(base44, { scope: "global", period }),
    projectCount(base44, userId),
    folderCount(base44, userId),
  ]);

  const aiLimit = Number(plan.quotas.ai_generations_per_month || 0);
  const aiUsed = Number(userCounter?.ai_generations || 0);
  const budgetLimit = Number(config.ai.global_monthly_budget_credits || 0);
  const budgetUsed = Number(globalCounter?.ai_credits || 0);

  return {
    plan: planId,
    planLabel: plan.label,
    commercial_cap: plan.commercial_cap,
    limits: limitsForPlan(plan),
    technical: plan.technical,
    price_cents: plan.price_cents,
    currency: plan.currency,
    usage: {
      period,
      projects,
      folders,
      ai_generations: aiUsed,
      ai_credits: Number(userCounter?.ai_credits || 0),
      ai_remaining: Math.max(0, aiLimit - aiUsed),
      ai_blocked: Number(userCounter?.blocked || 0),
    },
    ai: {
      enabled: config.ai.enabled,
      rate_limit_per_minute: config.ai.rate_limit_per_minute,
      budget: {
        used: budgetUsed,
        limit: budgetLimit,
        reached: budgetLimit > 0 && budgetUsed >= budgetLimit,
      },
    },
    subscription: publicSubscription(subscription),
    config_updated_at: config.updated_at,
  };
}

/**
 * Décide si un appel génératif est autorisé, avant toute dépense de crédits.
 * Les réponses enregistrées ne passent jamais par ici.
 */
export async function aiDecision(base44, { userId, config }) {
  if (!config.ai.enabled) return { allowed: false, reason: "disabled" };

  const subscription = await getSubscription(base44, userId);
  const planId = resolvePlan(subscription, { sandboxEnabled: await canUseSandbox(base44, userId, subscription, config.billing.sandbox_checkout_enabled) });
  const plan = config.plans[planId];
  const limit = Number(plan.quotas.ai_generations_per_month || 0);
  const period = periodKey();

  const [userCounter, globalCounter] = await Promise.all([
    getCounter(base44, { scope: "user", userId, period }),
    getCounter(base44, { scope: "global", period }),
  ]);

  const used = Number(userCounter?.ai_generations || 0);
  const budgetUsed = Number(globalCounter?.ai_credits || 0);
  const budgetLimit = Number(config.ai.global_monthly_budget_credits || 0);

  const nextCost = Math.max(1, Number(config.ai.credits_per_generation) || 1);
  if (config.ai.stop_when_budget_reached && budgetLimit > 0 && budgetUsed + nextCost > budgetLimit) {
    return { allowed: false, reason: "budget", planId, limit, used, remaining: 0 };
  }
  if (limit <= 0) return { allowed: false, reason: "no_quota", planId, limit, used, remaining: 0 };
  if (used >= limit) return { allowed: false, reason: "user_quota", planId, limit, used, remaining: 0 };

  const currentMinute = minuteKey();
  const minuteCount = userCounter?.minute_key === currentMinute ? Number(userCounter.minute_count || 0) : 0;
  if (config.ai.rate_limit_per_minute > 0 && minuteCount >= config.ai.rate_limit_per_minute) {
    return { allowed: false, reason: "rate", planId, limit, used, remaining: Math.max(0, limit - used) };
  }

  return { allowed: true, reason: "ok", planId, limit, used, remaining: Math.max(0, limit - used) };
}

async function bumpCounter(base44, { scope, userId, period, credits }) {
  const admin = base44.asServiceRole;
  const owner = scope === "global" ? GLOBAL_SCOPE_ID : userId;
  const now = new Date().toISOString();
  const currentMinute = minuteKey();
  const existing = await getCounter(base44, { scope, userId, period });

  if (!existing) {
    await admin.entities.UsageCounter.create({
      scope,
      user_id: owner,
      period,
      ai_generations: 1,
      ai_credits: credits,
      blocked: 0,
      minute_key: currentMinute,
      minute_count: 1,
      last_call_at: now,
    });
    return;
  }

  const sameMinute = existing.minute_key === currentMinute;
  const update = sameMinute
    ? {
        $inc: { ai_generations: 1, ai_credits: credits, minute_count: 1 },
        $set: { last_call_at: now },
      }
    : {
        $inc: { ai_generations: 1, ai_credits: credits },
        $set: { minute_key: currentMinute, minute_count: 1, last_call_at: now },
      };
  await admin.entities.UsageCounter.update(existing.id, update);
}

/** Compte une réservation avant génération, pour l'utilisateur et au global. */
export async function recordAiGeneration(base44, { userId, config }) {
  const credits = Math.max(1, Number(config.ai.credits_per_generation) || 1);
  const period = periodKey();
  await Promise.all([
    bumpCounter(base44, { scope: "user", userId, period, credits }),
    bumpCounter(base44, { scope: "global", userId: GLOBAL_SCOPE_ID, period, credits }),
  ]);
  return { credits };
}

/** Trace un refus : utile pour l'administrateur, sans consommer de crédit. */
export async function recordAiBlocked(base44, { userId }) {
  const period = periodKey();
  const existing = await getCounter(base44, { scope: "user", userId, period });
  const admin = base44.asServiceRole;
  if (!existing) {
    await admin.entities.UsageCounter.create({
      scope: "user",
      user_id: userId,
      period,
      ai_generations: 0,
      ai_credits: 0,
      blocked: 1,
      minute_count: 0,
    });
    return;
  }
  await admin.entities.UsageCounter.update(existing.id, { $inc: { blocked: 1 } });
}