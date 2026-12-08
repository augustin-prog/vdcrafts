// Fonctions pures : compatibilité avec les projets historiques et quotas.
export function projectOwnerId(project) {
  return typeof project?.owner_id === "string" && project.owner_id !== ""
    ? project.owner_id
    : project?.created_by_id;
}
export function ownsProject(project, userId) {
  return typeof userId === "string" && userId.length > 0 && projectOwnerId(project) === userId;
}
export function ownedProjectQuery(userId) {
  if (typeof userId !== "string" || !userId) throw new Error("Utilisateur requis");
  return { $or: [
    { owner_id: userId },
    { $and: [
      { created_by_id: userId },
      { $or: [{ owner_id: { $exists: false } }, { owner_id: null }, { owner_id: "" }] },
    ] },
  ] };
}
export function contentCounts(content) {
  if (!content || typeof content !== "object" || Array.isArray(content)) throw new Error("Contenu invalide.");
  const pages = content.pages ?? [];
  if (!Array.isArray(pages)) throw new Error("Pages invalides.");
  let objects = 0, layers = 0;
  for (const page of pages) {
    if (!page || typeof page !== "object" || Array.isArray(page)) throw new Error("Page invalide.");
    for (const key of ["elements", "layers"]) {
      if (page[key] != null && !Array.isArray(page[key])) throw new Error("Éléments ou calques invalides.");
    }
    objects += (page.elements || []).length;
    layers += (page.layers || []).length;
  }
  return { pages: pages.length, objects, layers };
}
export function exceedsLimit(limit, next, previous = 0) {
  return limit >= 0 && next > Math.max(limit, previous);
}
export function contentViolations(limits, next, previous = {}) {
  return [
    ["pages", "pages_per_project", "pages"],
    ["objects", "objects_per_project", "objets"],
    ["layers", "layers_per_project", "calques"],
  ].filter(([key, limit]) => exceedsLimit(limits[limit], next[key], previous[key] || 0))
   .map(([, limit, label]) => `${limits[limit]} ${label}`);
}
