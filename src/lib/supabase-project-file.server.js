// Server-only preproduction migration building block. No public route yet.
// Reads only a project-owned namespace; browser does not receive a Storage URL.
// Auth access tokens can outlive logout: strict active-session checking must
// be wired in before exposing this reader as a production route.
import { assertSupabaseAuthConfig } from "./supabase-auth.server.js";
import { createSupabaseProjectReader } from "./supabase-project-read.server.js";
import { parseProjectFileReference } from "./supabase-project-file-reference.js";

const MAX_BYTES=10_000_000;
const SECRET=/^sb_secret_[a-zA-Z0-9_-]{16,}$(?![\s\S])/;
const error=(status,code,message)=>Object.assign(new Error(message),{status,code});
const unavailable=()=>error(503,"FILE_UNAVAILABLE","Private file unavailable");
const denied=()=>error(403,"FORBIDDEN","Access denied");
const invalid=()=>error(400,"INVALID_INPUT","Invalid file reference");
const noAuth=()=>error(401,"UNAUTHORIZED","Authentication required");

function sniff(data){
  if(data.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>v===data[i]))return "image/png";
  if(data.length>=3&&data[0]===255&&data[1]===216&&data[2]===255)return "image/jpeg";
  if(data.length>=12&&[82,73,70,70].every((v,i)=>v===data[i])&&
    [87,69,66,80].every((v,i)=>v===data[i+8]))return "image/webp";
  return null;
}
async function boundedBody(response){
  const length=response.headers.get("content-length");
  const expected=length===null?null:Number(length);
  if(expected!==null&&(!/^\d+$/.test(length)||!Number.isSafeInteger(expected)||expected<1||expected>MAX_BYTES)){
    await response.body?.cancel().catch(()=>{});
    throw unavailable();
  }
  if(!response.body)throw unavailable();
  let reader,timer,complete=false;
  try{
    reader=response.body.getReader();
    const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),8000);});
    const chunks=[];
    let size=0;
    for(let i=0;i<100000;i++){
      const part=await Promise.race([reader.read(),deadline]);
      if(!part)throw unavailable();
      if(part.done){complete=true;break;}
      if(!(part.value instanceof Uint8Array)||part.value.byteLength>MAX_BYTES-size)throw unavailable();
      size+=part.value.byteLength;
      if(part.value.byteLength)chunks.push(part.value);
    }
    if(!complete||size===0||(expected!==null&&expected!==size))throw unavailable();
    const data=new Uint8Array(size);
    let offset=0;
    for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.byteLength;}
    return data;
  }catch{throw unavailable();}
  finally{
    clearTimeout(timer);
    if(reader&&!complete){try{void reader.cancel().catch(()=>{});}catch{}}
  }
}

/**
 * Read a raster associated with a currently active project owned by the
 * verified user. The future route must supply its real project ID separately
 * from the file reference, to prevent cross-project substitution. The strict
 * session check is mandatory: a trusted server-only callback must validate
 * the verified user's actual session on every call; never accept a browser
 * boolean. Until such a checker is wired the reader refuses all requests.
 * No sharing, admin bypass, uploads, delete or old Base44 paths.
 */
export async function readOwnedProjectFile(authorization,config,projectId,reference,{
  fetchImpl=globalThis.fetch,assertActiveSession
}={}){
  if(!authorization)throw noAuth();
  const file=parseProjectFileReference(reference);
  if(file.projectId!==projectId)throw invalid();
  if(typeof assertActiveSession!=="function")throw unavailable();
  if(typeof config?.secretKey!=="string"||!SECRET.test(config.secretKey))throw unavailable();
  const reader=await createSupabaseProjectReader(authorization,config,fetchImpl);
  // Callback is trusted server code; it must compare the verified user's
  // signed session ID to a live, unexpired Auth session before any storage hit.
  let active;
  try{active=await assertActiveSession(authorization,reader.user.id);}
  catch{throw unavailable();}
  if(active!==true)throw noAuth();
  const project=await reader.getOwnedProject(projectId);
  if(project.owner_id!==reader.user.id||project.id!==projectId||project.deleted_at!==null)throw denied();
  return readAuthorizedProjectRaster(config,reference,fetchImpl);
}

// Internal server-only byte reader. Caller MUST verify ownership or an active
// share and exact document membership before calling; never mount directly.
export async function readAuthorizedProjectRaster(config,reference,fetchImpl=globalThis.fetch){
  const file=parseProjectFileReference(reference);
  const {url}=assertSupabaseAuthConfig(config);
  if(typeof config.secretKey!=="string"||!SECRET.test(config.secretKey))throw unavailable();
  let response;
  try{
    response=await fetchImpl(url+"/storage/v1/object/authenticated/project-files/"+file.path,{
      method:"GET",headers:{apikey:config.secretKey,Accept:file.mime},
      cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(8000)
    });
  }catch{throw unavailable();}
  if(response.status===404){await response.body?.cancel().catch(()=>{});throw denied();}
  if(!response.ok||response.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!==file.mime){
    await response.body?.cancel().catch(()=>{});
    throw unavailable();
  }
  const bytes=await boundedBody(response);
  if(sniff(bytes)!==file.mime)throw unavailable();
  // No upstream location, cache or cookie headers are forwarded. The route
  // must return this response unchanged, including on error with no-store.
  return new Response(bytes,{status:200,headers:{
    "Content-Type":file.mime,
    "Content-Length":String(bytes.length),
    "Cache-Control":"private, no-store, max-age=0",
    "Vary":"Authorization",
    "X-Content-Type-Options":"nosniff",
    "Cross-Origin-Resource-Policy":"same-origin",
    "Referrer-Policy":"no-referrer",
    "Content-Security-Policy":"default-src 'none'; sandbox",
  }});
}
