// Browser-side same-origin project transport. No Base44 or Supabase secret key.
// The future auth provider supplies an ephemeral access token for this account.
import {parseProjectFileReference} from "./supabase-project-file-reference.js";
const PATH="/api/vdcrafts/projects";
const ID=/^[a-zA-Z0-9_-]{1,80}$(?![\s\S])/;
const REV=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$(?![\s\S])/;
const validRevision=s=>typeof s==="string"&&REV.test(s)&&Number.isFinite(Date.parse(s));
const tokenPattern=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$(?![\s\S])/;
const messages=Object.freeze({
  UNAUTHORIZED:"La session a expiré. Reconnectez-vous avant d’enregistrer.",
  FORBIDDEN:"Accès au support refusé.",
  STALE_REVISION:"Ce support a été modifié ailleurs. Exportez vos modifications avant de recharger.",
  TRASH_STATE:"Ce support est dans la corbeille.",
  PROJECT_QUOTA:"Votre limite de supports est atteinte.",
  FOLDER_QUOTA:"Votre limite de dossiers est atteinte.",
  CONTENT_QUOTA:"Ce support dépasse les limites de votre offre.",
  STORAGE_QUOTA:"Votre espace de stockage est plein.",
  LIBRARY_QUOTA:"La bibliothèque contient déjà 50 composants.",
  PAYLOAD_TOO_LARGE:"Ce support dépasse la limite technique de 10 Mo.",
  INVALID_INPUT:"Les données du support sont invalides.",
});
const statusCodes=Object.freeze({
  400:["INVALID_INPUT"],401:["UNAUTHORIZED"],403:["FORBIDDEN","TRASH_STATE","PROJECT_QUOTA","FOLDER_QUOTA","CONTENT_QUOTA","STORAGE_QUOTA","LIBRARY_QUOTA"],
  409:["STALE_REVISION"],413:["PAYLOAD_TOO_LARGE"]
});
function failure(status=503,code="DATA_UNAVAILABLE"){
  return Object.assign(new Error(messages[code]??"Le service de sauvegarde est indisponible. Vos modifications restent dans l’éditeur."),{status,code});
}
export function createSupabaseProjectClient({getAccessToken,fetchImpl=globalThis.fetch}={}){
  if(typeof getAccessToken!=="function")throw TypeError("Session provider required");
  async function call(action,input,signal,uploadFile){
    const token=await getAccessToken();
    if(typeof token!=="string"||token.length>16384||!tokenPattern.test(token))throw failure(401,"UNAUTHORIZED");
    // Never use a caller-provided origin, URL or bearer in query parameters.
    let response;
    try{response=await fetchImpl(PATH,{
      method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",Accept:action==="file"?"image/png, image/jpeg, image/webp":"application/json"},
      ...(uploadFile?{headers:{Authorization:"Bearer "+token,"Content-Type":uploadFile.type,"X-VDCrafts-Project-Id":input.id,Accept:"application/json"}}:{}),
      credentials:"omit", cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",
      body:uploadFile??JSON.stringify({action,input}),signal,
    });}catch(e){if(signal?.aborted)throw e;throw failure();}
    if(!response.ok){
      const err=await response.json().catch(()=>null);
      const code=statusCodes[response.status]?.includes(err?.code)?err.code:"DATA_UNAVAILABLE";
      throw failure(response.status,code);
    }
    if(action==="file"){
      const mime=response.headers.get("content-type")?.split(";")[0];
      if(!["image/png","image/jpeg","image/webp"].includes(mime)){
        await response.body?.cancel().catch(()=>{});throw failure();
      }
      const blob=await response.blob();
      if(blob.size<1||blob.size>10_000_000)throw failure();
      return blob;
    }
    const data=await response.json().catch(()=>null);
    if(!data||!Object.hasOwn(data,"data"))throw failure();
    return data.data;
  }
  return Object.freeze({
    list:(options={})=>call("list",options),
    get:id=>call("get",{id}),
    write:command=>call("write",command),
    library:command=>call("library",command),
    file:(id,reference,signal)=>call("file",{id,reference},signal),
    async upload(id,file,signal){
      if(typeof id!=="string"||!ID.test(id)||!(file instanceof Blob)||!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size<1)throw failure(400,"INVALID_INPUT");
      if(file.size>10_000_000)throw failure(413,"PAYLOAD_TOO_LARGE");
      const data=await call("upload",{id},signal,file);
      try{
        const reference=parseProjectFileReference(data?.file_uri);
        if(reference.projectId!==id||reference.mime!==file.type)throw failure();
      }catch{throw failure();}
      return data;
    }
  });
}

// Bridges the existing EditorApp's onSave contract to optimistic concurrency.
// The current DB revision is kept exact (including microseconds); never convert
// it into a Date or substitute the latest server revision after a conflict.
export function createSupabaseEditorSaveSession(client,project){
  const id=project?.id;
  let revision=project?.updated_date;
  if(typeof id!=="string"||!ID.test(id)||!validRevision(revision)||typeof client?.write!=="function")throw failure(400,"INVALID_INPUT");
  let queue=Promise.resolve(), blocked=null;
  return Object.freeze({
    get revision(){return revision;},
    save(patch){
      // Capture the dirty document at invocation, including the user title.
      // Ignore the editor's page_count; the database recomputes it.
      let snapshot;
      try{
        snapshot=structuredClone({content:patch.content,metadata:patch.title===undefined?{}:{title:patch.title}});
      }catch{return Promise.reject(failure(400,"INVALID_INPUT"));}
      const operation=queue.then(async()=>{
        if(blocked)throw blocked;
        try{
          const result=await client.write({action:"save",id,revision,...snapshot});
          if(result?.id!==id||!validRevision(result.updated_date)||result.updated_date===revision)throw failure();
          revision=result.updated_date;
          return result;
        }catch(e){
          // Keep the original revision on any failure. A stale write never
          // automatically replays against a fresh server revision.
          if(e?.status===409||e?.code==="STALE_REVISION")blocked=failure(409,"STALE_REVISION");
          throw blocked??e;
        }
      });
      queue=operation.catch(()=>{});
      return operation;
    }
  });
}
