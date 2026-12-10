import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { projectCount } from "@/lib/billing/entitlements.server";
import { boundedContentBytes } from "./project-security.js";
import { createOwnedProject, getOwnedProject, listOwnedProjects, updateOwnedContent, updateOwnedMetadata, purgeOwnedProject } from "@/lib/project-access.server";

const id = z.string().min(1).max(80);
const title = z.string().trim().min(1).max(200);
const folder = z.string().trim().max(120);
const tags = z.array(z.string().max(60)).max(30);
// Reject oversized nested data at validation, before database access.
// The shared service independently checks internal callers.
const content = z.custom(value => {
  try { boundedContentBytes(value); return true; } catch { return false; }
}, { message: "Contenu invalide ou trop volumineux (maximum 10 Mo par support)." });
const ProjectInput = z.object({
  title,
  description: z.string().max(2000).optional(),
  subject: z.string().max(120).optional(),
  level: z.string().max(120).optional(),
  chapter: z.string().max(200).optional(),
  folder: folder.optional(),
  tags: tags.optional(),
  content: content.optional(),
  page_count: z.number().int().min(0).max(2000).optional(),
  cover_color: z.string().max(40).optional(),
  allow_copy: z.boolean().optional(),
}).strict();

export const createProject = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(ProjectInput)
  .handler(async ({ data, context }) => {
    const created = await createOwnedProject(context.getBase44(), context.user.id, data);
    return { id: created.id };
  });

export const saveProjectContent = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ id, title: title.optional(), content, page_count: z.number().int().min(0).max(2000).optional() }).strict())
  .handler(({ data, context }) => updateOwnedContent(context.getBase44(), context.user.id, data));

export const getMyProject = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ id }).strict())
  .handler(({ data, context }) => getOwnedProject(context.getBase44(), context.user.id, data.id));

export const listMyProjects = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ skip: z.number().int().min(0).max(100000), limit: z.number().int().min(1).max(100) }).strict())
  .handler(({ data, context }) => listOwnedProjects(context.getBase44(), context.user.id, data));

export const getMyProjectCount = createServerFn({ method: "POST" }).middleware([requireUser])
  .handler(({ context }) => projectCount(context.getBase44(), context.user.id));

const MetadataPatch = z.object({
  title: title.optional(),
  subject: z.string().max(120).optional(),
  folder: folder.optional(),
  tags: tags.optional(),
  favorite: z.boolean().optional(),
  allow_copy: z.boolean().optional(),
  share_mode: z.enum(["none", "view", "present", "edit"]).optional(),
  share_token: z.string().max(80).optional(),
  share_expires_at: z.union([z.literal(""), z.string().datetime()]).optional(),
  share_viewers: z.array(z.string().trim().email().max(254)).max(20).optional(),
  deleted_at: z.union([z.literal(""), z.string().datetime()]).optional(),
}).strict();

export const updateProjectMetadata = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ id, patch: MetadataPatch }).strict())
  .handler(({ data, context }) => updateOwnedMetadata(context.getBase44(), context.user.id, data.id, data.patch));

export const purgeProject = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ id }).strict())
  .handler(({ data, context }) => purgeOwnedProject(context.getBase44(), context.user.id, data.id));
