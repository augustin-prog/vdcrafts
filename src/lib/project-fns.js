import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { buildEntitlements } from "@/lib/billing/entitlements.server";
import { isTrashed } from "@/lib/trash";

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
    const layers = layersOf(data.content);
    if (limits.layers_per_project >= 0 && layers > limits.layers_per_project) {
      throw refuse(`Ce support dépasse les ${limits.layers_per_project} calques autorisés par l’offre ${plan}.`);
    }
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
      page_count: pages.length,
      cover_color: data.cover_color || "#2475ED",
      deleted_at: "",
      share_mode: "none",
      allow_copy: data.allow_copy !== false,
    });

    return { id: created.id };
  });

/* ------------------------------- enregistrement ------------------------------ */

const UpdateInput = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(200).optional(),
  content: z.any(),
  page_count: z.number().int().min(0).max(2000).optional(),
});

const layersOf = (content) =>
  pagesOf(content).reduce((sum, page) => sum + (Array.isArray(page?.layers) ? page.layers.length : 0), 0);

/**
 * Enregistrement du contenu d'un support — mêmes quotas que la création.
 *
 * Le contenu envoyé par l'éditeur est revalidé ici : une augmentation au-delà
 * de l'offre est refusée. Un support déjà au-delà de la limite (créé avant son
 * application) reste modifiable tant qu'il ne grossit pas : aucun contenu
 * existant n'est supprimé ni rendu inaccessible.
 */
export const saveProjectContent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(UpdateInput)
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const entitlements = await buildEntitlements(base44, context.user.id);
    const { limits, plan } = entitlements;

    // Lecture avec le client de l'utilisateur : seuls ses propres supports passent.
    const project = await base44.entities.Project.get(data.id);
    if (!project || project.created_by_id !== context.user.id || isTrashed(project)) {
      throw refuse("Ce support n’est pas accessible à l’enregistrement. Restaurez-le depuis la corbeille si nécessaire.");
    }

    const pages = pagesOf(data.content);
    const objects = objectsOf(data.content);
    const layers = layersOf(data.content);
    const before = {
      pages: pagesOf(project.content).length,
      objects: objectsOf(project.content),
      layers: layersOf(project.content),
    };

    // Tolérance : la limite ne bloque que ce qui dépasse à la fois l'offre et
    // le contenu déjà enregistré (pas de perte ni de blocage d'un support existant).
    const over = (limit, next, current) => limit >= 0 && next > Math.max(limit, current);
    const failures = [
      over(limits.pages_per_project, pages.length, before.pages) ? `${limits.pages_per_project} pages` : null,
      over(limits.objects_per_project, objects, before.objects) ? `${limits.objects_per_project} objets` : null,
      over(limits.layers_per_project, layers, before.layers) ? `${limits.layers_per_project} calques` : null,
    ].filter(Boolean);

    if (failures.length) {
      throw refuse(
        `Ce support dépasse l'offre ${plan} (${failures.join(", ")} au maximum). La modification n'a pas été enregistrée.`,
      );
    }

    const patch = { content: data.content, page_count: pages.length };
    if (data.title) patch.title = data.title;

    await base44.entities.Project.update(data.id, patch);
    return { saved: true, page_count: patch.page_count };
  });