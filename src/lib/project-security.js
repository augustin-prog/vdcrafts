import { assertSafeDocumentTree } from "./document-security.js";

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


// Storage is measured in serialized JSON UTF-8 bytes.
export const MAX_PROJECT_CONTENT_BYTES = 10_000_000;

export function utf8Bytes(text) {
  let bytes=0;
  for(let i=0;i<text.length;i++){
    const code=text.charCodeAt(i);
    if(code<0x80)bytes++;
    else if(code<0x800)bytes+=2;
    else if(code>=0xd800&&code<=0xdbff&&i+1<text.length&&text.charCodeAt(i+1)>=0xdc00&&text.charCodeAt(i+1)<=0xdfff){bytes+=4;i++;}
    else bytes+=3;
  }
  return bytes;
}

export function contentBytes(content, max=Infinity) {
  if(!content||typeof content!=="object"||Array.isArray(content))throw new Error("Contenu invalide.");
  const json=JSON.stringify(content);
  if(typeof json!=="string")throw new Error("Contenu invalide.");
  if(json.length>max)throw new Error("Ce support dépasse la limite technique de 10 Mo.");
  const bytes=utf8Bytes(json);
  if(bytes>max)throw new Error("Ce support dépasse la limite technique de 10 Mo.");
  return bytes;
}

export function boundedContentBytes(content){assertSafeDocumentTree(content);return contentBytes(content,MAX_PROJECT_CONTENT_BYTES)}

export function storageLimitBytes(storageMb){
  if(!Number.isFinite(storageMb)||storageMb<0||!Number.isSafeInteger(Math.floor(storageMb*1_000_000)))throw new Error("Quota de stockage invalide.");
  return Math.floor(storageMb*1_000_000);
}

export function canIncreaseStorage(otherBytes,previousBytes,nextBytes,limitBytes){
  if(![otherBytes,previousBytes,nextBytes,limitBytes].every(n=>Number.isSafeInteger(n)&&n>=0)||!Number.isSafeInteger(otherBytes+nextBytes))throw new Error("Mesure du stockage invalide.");
  return nextBytes<=previousBytes||otherBytes+nextBytes<=limitBytes;
}

export async function measureOtherProjectBytes(entity,userId,excludedId){
  const ownerQuery=ownedProjectQuery(userId);
  const query=excludedId?{$and:[ownerQuery,{id:{$ne:excludedId}}]}:ownerQuery;
  // Include all projects, including the application's trash.
  const expected=await entity.count(query);
  if(!Number.isSafeInteger(expected)||expected<0||expected>5000)throw new Error("Impossible de vérifier complètement le stockage.");
  let total=0,cursor;
  const seen=new Set(),cursors=new Set();
  do{
    const page=await entity.filter(query,{sort:"-created_date",limit:100,cursor,fields:["id","owner_id","created_by_id","content_bytes"]});
    if(!Array.isArray(page?.items)||typeof page.has_more!=="boolean")throw new Error("Mesure du stockage indisponible.");
    for(const project of page.items){
      if(!project?.id||seen.has(project.id)||project.id===excludedId||!ownsProject(project,userId))throw new Error("Mesure du stockage incohérente.");
      seen.add(project.id);
      if(seen.size>expected)throw new Error("Le stockage a changé. Réessayez.");
      let bytes=project.content_bytes;
      if(!Number.isSafeInteger(bytes)||bytes<2){
        const original=await entity.get(project.id);
        if(!original||original.id!==project.id||!ownsProject(original,userId))throw new Error("Mesure du stockage incohérente.");
        bytes=contentBytes(original.content??{});
      }
      total+=bytes;
      if(!Number.isSafeInteger(total))throw new Error("Mesure du stockage invalide.");
    }
    if(!page.has_more)break;
    cursor=page.next_cursor;
    if(typeof cursor!=="string"||!cursor||cursors.has(cursor)||!page.items.length)throw new Error("Pagination du stockage indisponible.");
    cursors.add(cursor);
  }while(true);
  if(seen.size!==expected||await entity.count(query)!==expected)throw new Error("Le stockage a changé. Réessayez.");
  return total;
}
