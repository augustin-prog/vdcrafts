import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { buildEntitlements } from "@/lib/billing/entitlements.server";

/**
 * Création d'un support — contrôle des quotas côté serveur.
 *
 * Le navigateur ne décide plus de la création : cette fonction relit l'offre,
 * les quotas enregistrés par l'administrateur et la consommation réelle, puis
 * refuse la création au-delà de la limite. La création utilise le client de
 * l'utilisateur pour que le support lui appartienne.
 */

const ProjectInput = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  subject: z.string().max(120).optional(),
  level: z.string().max(120).optional(),
  chapter: z.string().max(200).optional(),
  folder: z.string().max(120).optional(),
  tags: z.array(z.string().max(60)).max(30).optional(),
  content: z.any().optional(),
  page_count: z.number().int().min(0).max(2000).optional(),
  cover_color: z.string().max(40).optional(),
  allow_copy: z.boolean().optional(),
});

const refuse = (message) => Object.assign(new Error(message), { status: 403 });

const pagesOf = (content) => (Array.isArray(content?.pages) ? content.pages : []);

const objectsOf = (content) =>
  pagesOf(content).reduce((sum, page) => sum + (Array.isArray(page?.elements) ? page.elements.length : 0), 0);

export const createProject = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(ProjectInput)
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const entitlements = await buildEntitlements(base44, context.user.id);
    const { limits, usage, plan } = entitlements;

    if (limits.projects >= 0 && usage.projects >= limits.projects) {
      throw refuse(
        `Limite de supports atteinte : l'offre ${plan} permet ${limits.projects} supports en ligne. Vos supports restent accessibles, exportables et supprimables.`,
      );
    }

    const pages = pagesOf(data.content);
    const objects = objectsOf(data.content);
    if (limits.pages_per_project >= 0 && pages.length > limits.pages_per_project) {
      throw refuse(`Ce support dépasse les ${limits.pages_per_project} pages autorisées par l'offre ${plan}.`);
    }
    if (limits.objects_per_project >= 0 && objects > limits.objects_per_project) {
      throw refuse(`Ce support dépasse les ${limits.objects_per_project} objets autorisés par l'offre ${plan}.`);
    }

    const created = await base44.entities.Project.create({
      title: data.title,
      description: data.description || "",
      subject: data.subject || "",
      level: data.level || "",
      chapter: data.chapter || "",
      folder: data.folder || "",
      tags: data.tags || [],
      content: data.content || {},
      page_count: data.page_count ?? pages.length,
      cover_color: data.cover_color || "#2475ED",
      share_mode: "none",
      allow_copy: data.allow_copy !== false,
    });

    return { id: created.id };
  });