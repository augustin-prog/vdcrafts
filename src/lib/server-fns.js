import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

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
      { limit: 1 },
    );
    const items = Array.isArray(page) ? page : page?.items || [];
    const project = items[0];
    if (!project) return null;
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
      if (!email || !viewers.includes(email)) return { error: "restricted" };
    }

    return {
      title: project.title || "Support partagé",
      content: project.content || null,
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

// Public contact: validate and bound input before using service privileges.
export const sendContactMessage = createServerFn({ method: "POST" })
  .validator(z.object({
    name: z.string().trim().max(120),
    email: z.string().trim().email().max(254),
    topic: z.enum(["Question", "Signaler un bug", "Suggestion", "Données personnelles"]),
    message: z.string().trim().min(10).max(5000),
  }).strict())
  .handler(async ({ data, context }) => {
    await context.getBase44().asServiceRole.entities.ContactMessage.create(data);
    return { sent: true };
  });
