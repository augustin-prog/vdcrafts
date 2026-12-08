import { createFileRoute } from "@tanstack/react-router";
import { Buffer } from "node:buffer";
import { createHmac, timingSafeEqual } from "node:crypto";
import { secrets } from "base44:runtime";

/**
 * Notifications Stripe (mode test).
 *
 * Rien n'est activé sans une signature valide, et chaque événement n'est traité
 * qu'une seule fois (identifiant conservé dans BillingEvent). Aucun appel au
 * prestataire n'est fait ici : ce point d'entrée ne fait qu'appliquer un état
 * déjà confirmé par Stripe.
 *
 * Tant que l'offre Plus n'est pas commercialisée, aucun événement réel n'est
 * attendu : sans secret configuré, la route répond 503 au lieu d'accepter.
 */

const TOLERANCE_SECONDS = 300;

const json = (body, status = 200) => Response.json(body, { status });

function verifySignature(rawBody, header, secret) {
  if (!header) return false;
  const parts = {};
  for (const chunk of header.split(",")) {
    const [key, value] = chunk.split("=");
    if (key && value) parts[key.trim()] = value.trim();
  }
  const timestamp = Number(parts.t);
  const signature = parts.v1;
  if (!Number.isFinite(timestamp) || !signature) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > TOLERANCE_SECONDS) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

const asList = (page) => (Array.isArray(page) ? page : page?.items || []);

const addMonths = (date, months) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
};

const userIdOf = (object = {}) =>
  object?.metadata?.user_id ||
  object?.subscription_details?.metadata?.user_id ||
  object?.client_reference_id ||
  null;

async function findSubscription(base44, userId) {
  if (!userId) return null;
  const page = await base44.asServiceRole.entities.Subscription.filter({ user_id: userId }, { limit: 1 });
  return asList(page)[0] || null;
}

async function upsertSubscription(base44, userId, patch) {
  const existing = await findSubscription(base44, userId);
  const payload = { user_id: userId, sandbox: true, ...patch };
  if (existing) {
    await base44.asServiceRole.entities.Subscription.update(existing.id, payload);
    return existing.id;
  }
  const created = await base44.asServiceRole.entities.Subscription.create(payload);
  return created?.id || null;
}

async function applyEvent(base44, event) {
  const type = String(event.type || "");
  const object = event.data?.object || {};
  const userId = userIdOf(object);
  const now = new Date();

  if (!userId) return { status: "ignored", message: "Événement sans utilisateur identifié" };

  switch (type) {
    case "checkout.session.completed": {
      if (object.mode !== "subscription" || object.payment_status !== "paid") {
        return { status: "ignored", message: "Paiement de souscription non confirmé" };
      }
      const amount = Number(object.amount_total || 0);
      await upsertSubscription(base44, userId, {
        plan: "plus",
        status: "active",
        provider: "stripe_test",
        price_cents: amount,
        currency: String(object.currency || "eur").toUpperCase(),
        current_period_start: now.toISOString(),
        current_period_end: addMonths(now, 1).toISOString(),
        started_at: now.toISOString(),
        cancel_at_period_end: false,
        last_payment_status: "paid",
        checkout_id: String(object.id || ""),
      });
      if (amount > 0) {
        await base44.asServiceRole.entities.Invoice.create({
          user_id: userId,
          number: `VDC-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${String(object.id || "").slice(-6)}`,
          description: "Abonnement Plus",
          amount_cents: amount,
          currency: String(object.currency || "eur").toUpperCase(),
          status: "paid",
          period_start: now.toISOString(),
          period_end: addMonths(now, 1).toISOString(),
          paid_at: now.toISOString(),
          sandbox: true,
        });
      }
      return { status: "processed", user_id: userId };
    }

    case "invoice.paid": {
      const amount = Number(object.amount_paid || 0);
      await upsertSubscription(base44, userId, {
        plan: "plus",
        status: "active",
        last_payment_status: "paid",
        current_period_start: now.toISOString(),
        current_period_end: addMonths(now, 1).toISOString(),
        cancel_at_period_end: false,
      });
      await base44.asServiceRole.entities.Invoice.create({
        user_id: userId,
        number: String(object.number || `VDC-${now.getTime()}`),
        description: "Renouvellement de l'abonnement Plus",
        amount_cents: amount,
        currency: String(object.currency || "eur").toUpperCase(),
        status: "paid",
        period_start: now.toISOString(),
        period_end: addMonths(now, 1).toISOString(),
        paid_at: now.toISOString(),
        sandbox: true,
      });
      return { status: "processed", user_id: userId };
    }

    case "invoice.payment_failed": {
      await upsertSubscription(base44, userId, {
        status: "past_due",
        last_payment_status: "failed",
      });
      await base44.asServiceRole.entities.Invoice.create({
        user_id: userId,
        number: String(object.number || `VDC-${now.getTime()}`),
        description: "Échec de paiement — accès Free conservé",
        amount_cents: Number(object.amount_due || 0),
        currency: String(object.currency || "eur").toUpperCase(),
        status: "failed",
        sandbox: true,
      });
      return { status: "processed", user_id: userId };
    }

    case "customer.subscription.updated": {
      await upsertSubscription(base44, userId, {
        cancel_at_period_end: Boolean(object.cancel_at_period_end),
        status: ["active", "trialing", "past_due", "canceled"].includes(object.status) ? object.status : object.status === "unpaid" ? "past_due" : "incomplete",
      });
      return { status: "processed", user_id: userId };
    }

    case "customer.subscription.deleted": {
      await upsertSubscription(base44, userId, {
        status: "canceled",
        cancel_at_period_end: false,
        canceled_at: now.toISOString(),
      });
      return { status: "processed", user_id: userId };
    }

    case "charge.refunded": {
      await upsertSubscription(base44, userId, {
        status: "refunded",
        last_payment_status: "refunded",
      });
      return { status: "processed", user_id: userId };
    }

    default:
      return { status: "ignored", message: `Type non traité : ${type}` };
  }
}

export const Route = createFileRoute("/api/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const secret = secrets.get("STRIPE_WEBHOOK_SECRET");
        if (!secret) {
          return json(
            {
              error: "webhook_not_configured",
              message:
                "Offre Plus en préparation : aucun secret de notification n'est configuré, les événements sont refusés.",
            },
            503,
          );
        }

        const raw = await request.text();
        if (!verifySignature(raw, request.headers.get("stripe-signature"), secret)) {
          return json({ error: "invalid_signature" }, 400);
        }

        let event;
        try {
          event = JSON.parse(raw);
        } catch {
          return json({ error: "invalid_payload" }, 400);
        }

        if (event?.livemode !== false) return json({ error: "test_events_only" }, 400);
        const eventId = String(event?.id || "");
        if (!eventId) return json({ error: "missing_event_id" }, 400);

        const base44 = context.getBase44();
        const existing = await base44.asServiceRole.entities.BillingEvent.filter(
          { event_id: eventId },
          { limit: 1 },
        ).then(asList);
        if (existing.length) return json({ received: true, duplicate: true });

        const record = await base44.asServiceRole.entities.BillingEvent.create({
          event_id: eventId,
          type: String(event.type || "unknown"),
          status: "received",
          received_at: new Date().toISOString(),
          payload: { id: event.id, type: event.type, data: event.data?.object?.id || null },
        });

        try {
          const result = await applyEvent(base44, event);
          await base44.asServiceRole.entities.BillingEvent.update(record.id, {
            status: result.status,
            user_id: result.user_id || "",
            message: result.message || "",
            processed_at: new Date().toISOString(),
          });
          return json({ received: true, status: result.status });
        } catch (error) {
          await base44.asServiceRole.entities.BillingEvent.update(record.id, {
            status: "failed",
            message: String(error?.message || error).slice(0, 400),
            processed_at: new Date().toISOString(),
          });
          return json({ error: "processing_failed" }, 500);
        }
      },
    },
  },
});