import {checkedRows,assertAdminUser} from "./access-checks.js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  buildEntitlements,
  getSubscription,
  loadConfig,
  periodKey,
  projectCount,
  sanitizeAi,
  sanitizeBilling,
  sanitizePlans,
} from "@/lib/billing/entitlements.server";

/**
 * Abonnements et droits — opérations serveur.
 *
 * Mode test uniquement : aucun prestataire de paiement n'est appelé, aucune
 * carte réelle n'est reçue. L'activation se fait après une confirmation
 * simulée côté serveur, et non depuis le navigateur.
 */

const asList = (page) => (Array.isArray(page) ? page : page?.items || []);


const conflict = (message) => Object.assign(new Error(message), { status: 409 });

/**
 * Le parcours de paiement simulé est un interrupteur serveur, fermé par défaut.
 * Seule une valeur explicitement vraie, posée par un administrateur, ouvre
 * l'activation : sans cela, aucun droit Plus n'est accordé sans prestataire.
 * Fermé, l'interrupteur retire aussi les abonnements de test déjà enregistrés
 * (voir resolvePlan).
 */
const assertSandboxEnabled = (config) => {
  if (config?.billing?.sandbox_checkout_enabled !== true) {
    throw Object.assign(new Error("Le paiement test est désactivé"), { status: 403 });
  }
};

const assertAdmin = context => assertAdminUser(context.user);

const addMonths = (date, months) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
};

const invoiceNumber = (date, id) =>
  `VDC-TEST-${date.toISOString().slice(0, 10).replace(/-/g, "")}-${String(id || "")
    .slice(-4)
    .toUpperCase()}`;

/* ---------------------------------- lecture --------------------------------- */

export const getMyBilling = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [entitlements, invoices] = await Promise.all([
      buildEntitlements(base44, context.user.id),
      base44.asServiceRole.entities.Invoice.filter(
        { user_id: context.user.id },
        { sort: "-created_date", limit: 24 },
      ).then(page=>checkedRows(page,{user_id:context.user.id})),
    ]);
    return { entitlements, invoices };
  });

/** Lecture ciblée des quotas pour Mon espace, indépendante des factures. */
export const getMyPlanUsage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { plan, planLabel, commercial_cap, limits, usage } = await buildEntitlements(context.getBase44(), context.user.id);
    return {
      plan, planLabel, commercial_cap,
      limits: { projects: limits.projects, ai_generations_per_month: limits.ai_generations_per_month },
      usage: { projects: usage.projects, ai_generations: usage.ai_generations, ai_remaining: usage.ai_remaining },
    };
  });

/** Vérification serveur avant de créer un support en ligne. */
export const checkProjectQuota = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const entitlements = await buildEntitlements(base44, context.user.id);
    const limit = entitlements.limits.projects;
    const used = entitlements.usage.projects;
    return {
      allowed: limit < 0 || used < limit,
      used,
      limit,
      plan: entitlements.plan,
      commercial_cap: entitlements.commercial_cap,
    };
  });

/* ------------------------------ abonnement test ----------------------------- */

export const startSandboxSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const config = await loadConfig(base44);
    assertSandboxEnabled(config);
    const plan = config.plans.plus;
    const existing = await getSubscription(base44, context.user.id);
    if (existing && (existing.sandbox !== true || existing.provider === "manual")) {
      throw conflict("Un abonnement non simulé existe déjà");
    }

    // Une seule période de test à la fois : on ne peut pas empiler les échéances
    // ni multiplier les factures en relançant le parcours tant que l'offre est active.
    const periodEnd = existing?.current_period_end ? new Date(existing.current_period_end).getTime() : null;
    const alreadyPlus =
      existing?.plan === "plus" &&
      (existing.status === "active" || existing.status === "trialing") &&
      (Number.isFinite(periodEnd) && periodEnd > Date.now());
    // Déjà abonné : ni nouvelle échéance ni nouvelle facture. On renvoie un
    // résultat explicite au lieu d'une erreur technique.
    if (alreadyPlus) {
      return { status: "already_active", entitlements: await buildEntitlements(base44, context.user.id) };
    }

    const checkoutId = `sbx_${crypto.randomUUID()}`;

    const payload = {
      user_id: context.user.id,
      plan: "plus",
      status: "incomplete",
      provider: "stripe_test",
      sandbox: true,
      price_cents: plan.price_cents,
      currency: plan.currency,
      checkout_id: checkoutId,
      cancel_at_period_end: false,
      last_payment_status: "pending",
      notes: "Abonnement de test — aucun paiement réel",
    };

    if (existing) {
      await base44.asServiceRole.entities.Subscription.update(existing.id, payload);
    } else {
      await base44.asServiceRole.entities.Subscription.create(payload);
    }

    return { checkout_id: checkoutId, amount_cents: plan.price_cents, currency: plan.currency };
  });

export const confirmSandboxPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ checkout_id: z.string().min(8).max(80) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const config = await loadConfig(base44);
    assertSandboxEnabled(config);
    const subscription = await getSubscription(base44, context.user.id);
    // Seul un parcours ouvert par startSandboxSubscription, encore en attente et
    // non consommé, peut être confirmé : l'identifiant ne sert qu'une fois.
    const validCheckout =
      subscription &&
      subscription.sandbox === true &&
      subscription.status === "incomplete" &&
      subscription.last_payment_status === "pending" &&
      Boolean(subscription.checkout_id) &&
      subscription.checkout_id === data.checkout_id;
    if (!validCheckout) {
      throw conflict("Paiement de test introuvable");
    }

    const now = new Date();
    const end = addMonths(now, 1);
    const amount = Number(subscription.price_cents || 0);
    const currency = subscription.currency || "EUR";

    await base44.asServiceRole.entities.Subscription.update(subscription.id, {
      status: "active",
      // Le jeton de paiement est consommé : une seconde confirmation échoue.
      checkout_id: "",
      current_period_start: now.toISOString(),
      current_period_end: end.toISOString(),
      started_at: subscription.started_at || now.toISOString(),
      cancel_at_period_end: false,
      canceled_at: "",
      last_payment_status: "paid",
      payment_method: { brand: "Visa test", last4: "4242", exp: "12/30", simulated: true },
    });

    await base44.asServiceRole.entities.Invoice.create({
      user_id: context.user.id,
      number: invoiceNumber(now, subscription.id),
      description: "Abonnement Pro — paiement simulé (mode test)",
      amount_cents: amount,
      currency,
      status: "paid",
      period_start: now.toISOString(),
      period_end: end.toISOString(),
      paid_at: now.toISOString(),
      sandbox: true,
    });

    return buildEntitlements(base44, context.user.id);
  });

export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const subscription = await getSubscription(base44, context.user.id);
    if (!subscription) {
      throw conflict("Aucun abonnement");
    }
    await base44.asServiceRole.entities.Subscription.update(subscription.id, {
      cancel_at_period_end: true,
      canceled_at: new Date().toISOString(),
    });
    return buildEntitlements(base44, context.user.id);
  });

export const resumeSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const subscription = await getSubscription(base44, context.user.id);
    if (!subscription) {
      throw conflict("Aucun abonnement");
    }
    await base44.asServiceRole.entities.Subscription.update(subscription.id, {
      cancel_at_period_end: false,
      canceled_at: "",
    });
    return buildEntitlements(base44, context.user.id);
  });

/** Remboursement simulé : retour immédiat à l'offre Free, sans toucher aux supports. */
export const refundSandboxInvoice = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    assertSandboxEnabled(await loadConfig(base44));
    const subscription = await getSubscription(base44, context.user.id);
    if (!subscription || subscription.sandbox !== true || subscription.provider === "manual") {
      throw conflict("Aucun abonnement");
    }

    const invoices = await base44.asServiceRole.entities.Invoice.filter(
      { user_id: context.user.id, status: "paid", sandbox: true },
      { sort: "-created_date", limit: 1 },
    ).then(page=>checkedRows(page,{user_id:context.user.id,status:"paid",sandbox:true}));
    const invoice = invoices[0];
    if (invoice) {
      await base44.asServiceRole.entities.Invoice.update(invoice.id, {
        status: "refunded",
        description: "Remboursement simulé (mode test)",
      });
    }

    await base44.asServiceRole.entities.Subscription.update(subscription.id, {
      status: "refunded",
      cancel_at_period_end: false,
      last_payment_status: "refunded",
    });

    return buildEntitlements(base44, context.user.id);
  });

/** Carte de test : seuls quatre chiffres et une date sont conservés, jamais un numéro complet. */
export const updateSandboxCard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      last4: z.string().regex(/^\d{4}$/),
      brand: z.enum(["Visa test", "Mastercard test"]).optional(),
      exp: z.string().regex(/^\d{2}\/\d{2}$/).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    assertSandboxEnabled(await loadConfig(base44));
    const subscription = await getSubscription(base44, context.user.id);
    if (!subscription || subscription.sandbox !== true || subscription.provider === "manual") {
      throw conflict("Aucun abonnement");
    }
    const payment_method = {
      brand: data.brand || "Visa test",
      last4: data.last4,
      exp: data.exp || "12/30",
      simulated: true,
    };
    await base44.asServiceRole.entities.Subscription.update(subscription.id, { payment_method });
    return { payment_method };
  });

/* -------------------------------- administration ---------------------------- */

export const adminGetOverview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const period = periodKey();

    const [users, subscriptions, counters, config, projectTotal, samplePage, events, invoiceTotal] =
      await Promise.all([
        base44.asServiceRole.entities.User.list(),
        base44.asServiceRole.entities.Subscription.list({ sort: "-updated_date", limit: 500 }),
        base44.asServiceRole.entities.UsageCounter.filter({ period }, { sort: "-ai_credits", limit: 500 }),
        loadConfig(base44),
        base44.asServiceRole.entities.Project.count({}),
        base44.asServiceRole.entities.Project.list({ sort: "-updated_date", limit: 40 }),
        base44.asServiceRole.entities.BillingEvent.list({ sort: "-created_date", limit: 20 }),
        base44.asServiceRole.entities.Invoice.list({ sort: "-created_date", limit: 100 }),
      ]);

    const sample = asList(samplePage);
    const sampledBytes = sample.reduce((sum, project) => sum + JSON.stringify(project.content || {}).length, 0);
    const estimatedBytes = sample.length ? Math.round((sampledBytes / sample.length) * projectTotal) : 0;

    return {
      period,
      users: asList(users).map((user) => ({
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        created_date: user.created_date,
      })),
      subscriptions: asList(subscriptions),
      counters: asList(counters),
      invoices: asList(invoiceTotal),
      events: asList(events),
      config: { plans: config.plans, ai: config.ai, billing: config.billing, updated_at: config.updated_at },
      stats: {
        project_total: projectTotal,
        storage: { sampled: sample.length, total_projects: projectTotal, estimated_bytes: estimatedBytes },
      },
    };
  });

export const adminUpdateConfig = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({ plans: z.any().optional(), ai: z.any().optional(), billing: z.any().optional() }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const existing = await base44.asServiceRole.entities.PlatformConfig.filter(
      { key: "quotas" },
      { limit: 1 },
    ).then(asList);

    const plans = sanitizePlans(data.plans);
    const ai = sanitizeAi(data.ai);
    // Un appel qui ne parle pas du paiement test ne doit pas le réactiver.
    const billing =
      data.billing === undefined ? sanitizeBilling(existing[0]?.billing) : sanitizeBilling(data.billing);

    const payload = { key: "quotas", plans, ai, billing, updated_by: context.user.id };
    if (existing[0]) {
      await base44.asServiceRole.entities.PlatformConfig.update(existing[0].id, payload);
    } else {
      await base44.asServiceRole.entities.PlatformConfig.create(payload);
    }

    return { plans, ai, billing };
  });

export const adminSetUserPlan = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      user_id: z.string().min(1).max(80),
      plan: z.enum(["free", "plus"]),
      status: z.enum(["active", "past_due", "canceled", "refunded"]),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const config = await loadConfig(base44);
    const existing = await getSubscription(base44, data.user_id);
    const now = new Date();

    const payload = {
      user_id: data.user_id,
      plan: data.plan,
      status: data.status,
      provider: "manual",
      sandbox: true,
      price_cents: data.plan === "plus" ? config.plans.plus.price_cents : 0,
      currency: config.plans.plus.currency,
      current_period_start: now.toISOString(),
      current_period_end: addMonths(now, 1).toISOString(),
      cancel_at_period_end: false,
      notes: "Modifié par un administrateur",
    };

    if (existing) {
      await base44.asServiceRole.entities.Subscription.update(existing.id, payload);
    } else {
      await base44.asServiceRole.entities.Subscription.create(payload);
    }

    await base44.asServiceRole.entities.BillingEvent.create({
      event_id: `admin_${crypto.randomUUID()}`,
      type: "admin.plan_change",
      status: "processed",
      user_id: data.user_id,
      message: `Offre fixée à ${data.plan} (${data.status}) par ${context.user.email || context.user.id}`,
      received_at: now.toISOString(),
      processed_at: now.toISOString(),
    });

    return { ok: true };
  });

/** Comptage rapide pour l'affichage du quota de supports (sans lire les contenus). */
export const getProjectUsage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const used = await projectCount(context.getBase44(), context.user.id);
    return { used };
  });

/** Offres publiques : quotas réellement appliqués par le serveur, sans donnée personnelle. */
export const getPublicPlans = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const config = await loadConfig(context.getBase44());
  return {
    plans: config.plans,
    ai: {
      enabled: config.ai.enabled,
      global_monthly_budget_credits: config.ai.global_monthly_budget_credits,
    },
    billing: { sandbox_checkout_enabled: config.billing.sandbox_checkout_enabled },
    updated_at: config.updated_at,
  };
});