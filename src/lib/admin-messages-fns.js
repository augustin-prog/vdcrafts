import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

/**
 * Messages du formulaire de contact — lecture et suivi réservés aux
 * administrateurs. Les règles de l'entité limitent déjà l'accès au rôle admin ;
 * la vérification serveur est refaite ici pour ne jamais dépendre du navigateur.
 */

const asList = (page) => (Array.isArray(page) ? page : page?.items || []);

const assertAdmin = (context) => {
  if (context.user?.role !== "admin") {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }
};

export const adminListMessages = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const page = await context
      .getBase44()
      .asServiceRole.entities.ContactMessage.list({ sort: "-created_date", limit: 200 });
    return asList(page);
  });

export const adminSetMessageStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), status: z.enum(["nouveau", "traite"]) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const handled = data.status === "traite";
    await context.getBase44().asServiceRole.entities.ContactMessage.update(data.id, {
      status: data.status,
      handled_at: handled ? new Date().toISOString() : "",
      handled_by: handled ? context.user.email || context.user.id : "",
    });
    return { ok: true };
  });