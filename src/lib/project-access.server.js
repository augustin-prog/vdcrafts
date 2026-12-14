import { buildEntitlements, getProjectWriteLimits } from "@/lib/billing/entitlements.server";
import { activeProjectQuery, isTrashed } from "@/lib/trash";
import { ownsProject, ownedProjectQuery, contentCounts, contentViolations, contentBytes, boundedContentBytes, storageLimitBytes, canIncreaseStorage, measureOtherProjectBytes } from "./project-security.js";

const rows = page => Array.isArray(page) ? page : page?.items || [];
export const refuse = message => Object.assign(new Error(message), { status: 403 });
const entity = base44 => base44.asServiceRole.entities.Project;

// A refused service operation is never retried with browser/user permissions.
// The stage identifier distinguishes an outdated deployment from a live RLS refusal.
async function creationStage(stage, operation) {
  try {
    return await operation();
  } catch (error) {
    const status = Number(error?.status ?? error?.statusCode ?? error?.response?.status);
    const permissionDenied = /permission denied|forbidden|not authorized/i.test(String(error?.message ?? ""));
    const sdkDenied = status === 403 && (error?.name === "Base44Error" || error?.response?.status === 403);
    if (!permissionDenied && !sdkDenied) throw error;
    const code = "PROJECT-V3-" + stage;
    console.warn(code, 403);
    throw Object.assign(new Error("La configuration des permissions du serveur bloque la création. (" + code + ")"), { status: 403, code });
  }
}


// L'identifiant de compte vient exclusivement de requireUser. Ne jamais le lire dans data.
export async function getOwnedProject(base44, userId, id) {
  const project = await entity(base44).get(id);
  if (project?.id !== id || !ownsProject(project, userId)) throw refuse("Ce support ne vous appartient pas.");
  return project;
}
export async function listOwnedProjects(base44, userId, { skip = 0, limit = 100 } = {}) {
  const page = await entity(base44).filter(ownedProjectQuery(userId), { sort: "-updated_date", skip, limit });
  return rows(page).filter(project => ownsProject(project, userId));
}
export async function checkFolderQuota(base44, userId, folder, limit, excludedId) {
  if (!folder || limit < 0) return;
  const clauses = [ownedProjectQuery(userId), activeProjectQuery()];
  if (excludedId) clauses.push({ id: { $ne: excludedId } });
  // Un dossier déjà utilisé ne consomme aucun nouveau quota.
  const existing = await entity(base44).count({ $and: [...clauses, { folder }] });
  if (existing > 0) return;
  const result = await entity(base44).aggregate({ query: { $and: clauses }, groupBy: "folder", limit: Math.min(1000, Math.max(10, limit + 2)) });
  if (!Array.isArray(result?.rows)) throw new Error("Impossible de vérifier le quota des dossiers.");
  const folders = new Set(result.rows.map(row => String(row?.folder || "").trim()).filter(Boolean));
  if (folders.size >= limit) throw refuse(`Limite de dossiers atteinte (${limit}).`);
  if (result.truncated) throw new Error("Impossible de vérifier complètement le quota des dossiers.");
}
// Every content write, including community copies, shares this quota check.
async function assertStorageQuota(base44, userId, limits, nextBytes, previousBytes = 0, projectId) {
  const limit = storageLimitBytes(limits.storage_mb);
  if (projectId && nextBytes <= previousBytes) return;
  const others = await measureOtherProjectBytes(entity(base44), userId, projectId);
  if (!canIncreaseStorage(others, previousBytes, nextBytes, limit)) {
    throw refuse(`Quota de stockage atteint (${limits.storage_mb} Mo). Réduisez vos supports ou libérez de la place dans la corbeille.`);
  }
}
export async function createOwnedProject(base44, userId, data) {
  const { limits, usage, plan } = await creationStage("QUOTA", () => buildEntitlements(base44, userId));
  if (limits.projects >= 0 && usage.projects >= limits.projects) throw refuse(`Limite de supports atteinte : l'offre ${plan} permet ${limits.projects} supports en ligne.`);
  const content = data.content || {};
  const bytes = boundedContentBytes(content);
  const counts = contentCounts(content);
  const violations = contentViolations(limits, counts);
  if (violations.length) throw refuse(`Ce support dépasse l'offre ${plan} (${violations.join(", ")} au maximum).`);
  const folder = String(data.folder || "").trim();
  await creationStage("FOLDER", () => checkFolderQuota(base44, userId, folder, limits.folders));
  await assertStorageQuota(base44, userId, limits, bytes);
  return creationStage("WRITE", () => entity(base44).create({
    owner_id: userId,
    title: data.title,
    description: data.description || "",
    subject: data.subject || "",
    level: data.level || "",
    chapter: data.chapter || "",
    folder,
    tags: data.tags || [],
    content,
    content_bytes: bytes,
    page_count: counts.pages,
    cover_color: data.cover_color || "#2475ED",
    deleted_at: "",
    share_mode: "none",
    allow_copy: data.allow_copy !== false,
  }));
}
export async function updateOwnedContent(base44, userId, data) {
  const project = await getOwnedProject(base44, userId, data.id);
  if (isTrashed(project)) throw refuse("Restaurez ce support depuis la corbeille avant de le modifier.");
  const { limits, plan } = await getProjectWriteLimits(base44, userId);
  const bytes = boundedContentBytes(data.content);
  const counts = contentCounts(data.content);
  const before = contentCounts(project.content || {});
  const violations = contentViolations(limits, counts, before);
  if (violations.length) throw refuse(`Ce support dépasse l'offre ${plan} (${violations.join(", ")} au maximum). La modification n'a pas été enregistrée.`);
  await assertStorageQuota(base44, userId, limits, bytes, contentBytes(project.content ?? {}), project.id);
  const patch = { content: data.content, content_bytes: bytes, page_count: counts.pages };
  if (data.title !== undefined) patch.title = data.title;
  await entity(base44).update(data.id, patch);
  return { saved: true, page_count: counts.pages };
}
export async function updateOwnedMetadata(base44, userId, id, patch) {
  const project = await getOwnedProject(base44, userId, id);
  const trashed = isTrashed(project);
  const restoring = trashed && patch.deleted_at === "";
  if (trashed && (!restoring || Object.keys(patch).length !== 1)) throw refuse("Restaurez d'abord ce support.");
  if (!trashed && patch.deleted_at === "") throw refuse("Ce support n'est pas dans la corbeille.");
  if (restoring || (patch.folder !== undefined && patch.folder !== project.folder)) {
    const { limits, usage } = await buildEntitlements(base44, userId);
    if (restoring && limits.projects >= 0 && usage.projects >= limits.projects) throw refuse(`Limite de supports atteinte (${limits.projects}). Libérez une place avant de restaurer.`);
    await checkFolderQuota(base44, userId, patch.folder ?? project.folder, limits.folders, id);
  }
  const next = { ...patch };
  if(next.share_mode==="none")next.share_token="";
  if(next.share_token!==undefined && next.share_mode!=="none" && (next.share_mode??project.share_mode)==="none")next.share_token="";
  // La date de suppression est fixée par le serveur et révoque le partage.
  if (next.deleted_at) {
    next.deleted_at = new Date().toISOString();
    next.share_mode = "none";
    next.share_token = "";
  }
  const mode = next.share_mode ?? project.share_mode;
  const token = next.share_token ?? project.share_token;
  // Les anciennes URL valides restent utilisables. Seuls les nouveaux jetons
  // doivent suivre le format cryptographique actuel ; renommer un ancien
  // projet partagé ne doit jamais être bloqué par le format de son lien.
  const sharingChanged = next.share_mode !== undefined || next.share_token !== undefined;
  if (sharingChanged && mode && mode !== "none") {
    const existingToken = token === project.share_token && typeof token === "string" && token.length >= 24 && token.length <= 80;
    if (!existingToken && !/^[a-f0-9]{36}$/.test(token || "")) throw refuse("Générez un nouveau lien de partage sécurisé.");
    if (!existingToken && await entity(base44).count({ share_token: token, id: { $ne: id } }) > 0) throw refuse("Ce lien existe déjà. Générez un nouveau lien.");
  }
  await entity(base44).update(id, next);
  return { saved: true };
}
export async function purgeOwnedProject(base44, userId, id) {
  const project = await getOwnedProject(base44, userId, id);
  if (!isTrashed(project)) throw refuse("Ce support n'est plus dans la corbeille.");
  await entity(base44).delete(id);
  return { deleted: true };
}
