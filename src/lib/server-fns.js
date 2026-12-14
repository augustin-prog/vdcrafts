import { sharedDocument } from "./shared-view.js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { contactSiteKey, verifyContactChallenge, checkContactQuota } from "./contact-guard.server.js";

/**
 * Public read of a project shared by link.
 * The token is the only credential: we deliberately use the service role here
 * so visitors without an account can open a shared presentation.
 */
export const getSharedProject = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(24).max(80) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const page = await base44.asServiceRole.entities.Project.filter(
      { share_token: data.token },
      { limit: 2 },
    );
    const items = Array.isArray(page) ? page : page?.items;
    if (!Array.isArray(items) || items.length !== 1) return null;
    const project = items[0];
    if (!project || project.share_token !== data.token) return null;
    if (!["view", "present", "edit"].includes(project.share_mode)) return null;
    if (project.deleted_at) return null;

    // Expiration facultative du lien.
    if (project.share_expires_at) {
      const expires = new Date(project.share_expires_at).getTime();
      if (!Number.isFinite(expires) || Date.now() >= expires) return { error: "expired" };
    }

    // Liste d'adresses autorisées : vérifiée ici, côté serveur, jamais dans le navigateur.
    if (project.share_viewers != null && !Array.isArray(project.share_viewers)) return { error: "restricted" };
    const viewers = Array.isArray(project.share_viewers)
      ? project.share_viewers.map((email) => String(email || "").trim().toLowerCase()).filter(Boolean)
      : [];
    if (Array.isArray(project.share_viewers) && project.share_viewers.length && !viewers.length) return { error: "restricted" };
    if (viewers.length) {
      let user = null;
      try {
        user = await base44.auth.me();
      } catch {
        user = null;
      }
      const email = String(user?.email || "").trim().toLowerCase();
      if (typeof user?.id !== "string" || !user.id || user.email_verified === false || !email || !viewers.includes(email)) return { error: "restricted" };
    }

    const content=sharedDocument(project.content);
    if(!content)return null;
    return {
      title: project.title || "Support partagé",
      content,
      revision: project.updated_date || null,
      share_mode: project.share_mode,
      allow_copy: Boolean(project.allow_copy),
      cover_color: project.cover_color || "#1d4ed8",
      expires_at: project.share_expires_at || null,
    };
  });

/**
 * Public list of the pedagogical resources shown on the /guide page.
 * Read access is open on the entity, so the anonymous server client is enough.
 */
export const listRessources = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const page = await context.getBase44().entities.Ressource.list({ sort: "order", limit: 12 });
  return Array.isArray(page) ? page : page?.items || [];
});

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Prévient les administrateurs par e-mail. Le message est déjà enregistré :
 * un envoi impossible ne fait jamais échouer la soumission du visiteur, l'échec
 * est seulement consigné sur l'enregistrement (visible dans l'espace Admin).
 */
const notifyAdmins = async (base44, message) => {
  try {
    const page = await base44.asServiceRole.entities.User.list();
    const admins = (Array.isArray(page) ? page : page?.items || [])
      .filter((user) => user.role === "admin" && String(user.email || "").includes("@"))
      .map((user) => user.email)
      .slice(0, 5);
    if (!admins.length) throw new Error("Aucun administrateur joignable");

    const variables = {
      name: escapeHtml(message.name || "Non indiqué"),
      email: escapeHtml(message.email),
      topic: escapeHtml(message.topic),
      message: escapeHtml(message.message),
      received_at: new Date().toLocaleString("fr-FR", {
        timeZone: "Europe/Paris",
        dateStyle: "long",
        timeStyle: "short",
      }),
    };

    let sent = 0;
    for (const to of admins) {
      const result = await base44.asServiceRole.integrations.Core.SendEmail({
        to,
        template_name: "ContactMessage",
        category: "transactional",
        variables,
      });
      if (result?.success !== false) sent += 1;
    }
    if (!sent) throw new Error("Envoi refusé par le service d'e-mail");
    return { notified_at: new Date().toISOString() };
  } catch (error) {
    return { notify_error: String(error?.message || "Notification impossible").slice(0, 300) };
  }
};

// Only the public site key is returned, never the verification secret.
export const getContactChallenge = createServerFn({ method: "GET" }).handler(() => ({ siteKey: contactSiteKey() }));

// Public contact: validate and verify the single-use anti-bot token before privileged operations.
// Le message est enregistré d'abord, puis les administrateurs sont prévenus par
// e-mail (envoi côté serveur uniquement, jamais depuis le navigateur).
export const sendContactMessage = createServerFn({ method: "POST" })
  .validator(z.object({
    name: z.string().trim().max(120),
    email: z.string().trim().email().max(254),
    topic: z.enum(["Question", "Signaler un bug", "Suggestion", "Données personnelles"]),
    message: z.string().trim().min(10).max(5000),
    challengeToken: z.string().min(1).max(2048),
  }).strict())
  .handler(async ({ data, context }) => {
    const { challengeToken, ...fields } = data;
    const verification = await verifyContactChallenge(challengeToken);
    if (!verification.verified) return verification;
    const base44 = context.getBase44();
    const messages = base44.asServiceRole.entities.ContactMessage;
    const message = { ...fields, email: fields.email.toLowerCase() };
    if (!await checkContactQuota(messages, message.email)) {
      return { error: "Limite d’envoi atteinte. Réessayez plus tard." };
    }
    const created = await messages.create({
      ...message,
      status: "nouveau",
    });
    const delivery = await notifyAdmins(base44, message);
    await base44.asServiceRole.entities.ContactMessage.update(created.id, delivery).catch(() => null);
    return { sent: true };
  });