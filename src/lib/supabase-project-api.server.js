// Server-only HTTP boundary for the future native VDCrafts editor.
// Do not mount on a public host before the complete app/auth migration.
// The caller must explicitly supply the app's account-admission policy.
import { parseSupabaseBearer } from "./supabase-auth.server.js";
import { verifyActiveSupabaseSession, assertActiveSupabaseSession } from "./supabase-active-session.server.js";
import { createSupabaseProjectReader } from "./supabase-project-read.server.js";
import { writeOwnedSupabaseProject } from "./supabase-project-write.server.js";
import { previewLibrary } from "./supabase-preview-library.server.js";
import { uploadPreviewProjectFile, uploadHeaders } from "./supabase-project-upload.server.js";
import { readOwnedProjectFile } from "./supabase-project-file.server.js";

export const PROJECT_API_PATH="/api/vdcrafts/projects";
const MAX_BODY=10_050_000;
const HEADERS=Object.freeze({
  "Cache-Control":"private, no-store, max-age=0", "Vary":"Authorization",
  "X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin",
  "Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; sandbox",
});
const reply=(status,body,extra={})=>Response.json(body,{status,headers:{...HEADERS,...extra}});
const fail=(status,code)=>Object.assign(new Error(code),{status,code});
const invalid=()=>fail(400,"INVALID_INPUT");
const unauth=()=>fail(401,"UNAUTHORIZED");
const denied=()=>fail(403,"FORBIDDEN");
const unavailable=()=>fail(503,"DATA_UNAVAILABLE");
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const exact=(x,allowed,required=allowed)=>obj(x)&&Object.keys(x).every(k=>allowed.includes(k))&&required.every(k=>Object.hasOwn(x,k));
const ID=/^[a-zA-Z0-9_-]{1,80}$(?![\s\S])/;
const validId=x=>typeof x==="string"&&ID.test(x);
const ERRORS=Object.freeze({
  400:new Set(["INVALID_INPUT"]),401:new Set(["UNAUTHORIZED"]),
  403:new Set(["FORBIDDEN","PROJECT_QUOTA","FOLDER_QUOTA","CONTENT_QUOTA","STORAGE_QUOTA","TRASH_STATE","LIBRARY_QUOTA"]),
  409:new Set(["STALE_REVISION"]),413:new Set(["PAYLOAD_TOO_LARGE"]),
  429:new Set(["AUTH_UNAVAILABLE"]),503:new Set(["DATA_UNAVAILABLE","AUTH_UNAVAILABLE","SESSION_UNAVAILABLE","FILE_UNAVAILABLE","WRITE_UNAVAILABLE"]),
});

async function readJson(request){
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json"||!request.body)throw invalid();
  // No compressed body ambiguity; count actual received bytes, not a browser claim.
  if(request.headers.has("content-encoding")&&request.headers.get("content-encoding").toLowerCase()!=="identity")throw invalid();
  const length=request.headers.get("content-length");
  if(length!==null){
    if(!/^\d+$/.test(length)||!Number.isSafeInteger(Number(length)))throw invalid();
    if(Number(length)>MAX_BODY)throw fail(413,"PAYLOAD_TOO_LARGE");
  }
  const reader=request.body.getReader(), chunks=[];
  let size=0, complete=false, timer;
  try{
    const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),8000);});
    for(let i=0;i<100000;i++){
      const part=await Promise.race([reader.read(),deadline]);
      if(!part)throw invalid();
      if(part.done){complete=true;break;}
      if(!(part.value instanceof Uint8Array))throw invalid();
      size+=part.value.byteLength;if(size>MAX_BODY)throw fail(413,"PAYLOAD_TOO_LARGE");
      chunks.push(part.value);
    }
    if(!complete||length!==null&&size!==Number(length))throw invalid();
    const data=new Uint8Array(size);let offset=0;
    for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length;}
    try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(data));}catch{throw invalid();}
  }finally{
    clearTimeout(timer);
    if(!complete){try{void reader.cancel().catch(()=>{});}catch{/* cancellation is best effort */}}
    if(complete)reader.releaseLock();
  }
}

// No arbitrary table, RPC, filter, upstream URL, account or session ID is accepted.
export async function serveSupabaseProjectApi(request,config,{fetchImpl=globalThis.fetch,allowAccount,scope}={}){
  try{
    const url=new URL(request.url);
    if(url.pathname!==PROJECT_API_PATH||url.search||url.hash)return reply(404,{code:"NOT_FOUND"});
    if(request.method!=="POST")return reply(405,{code:"METHOD_NOT_ALLOWED"},{Allow:"POST"});
    const origin=request.headers.get("origin"), site=request.headers.get("sec-fetch-site");
    if(origin!==null&&origin!==url.origin||site&&site!=="same-origin"&&site!=="none")throw denied();
    const authorization=request.headers.get("authorization");
    if(!parseSupabaseBearer(authorization))throw unauth();
    if(typeof allowAccount!=="function")throw unavailable();

    // Raw bounded raster uploads use a distinct content-type, with the
    // project ID in a header, and are explicitly enabled only in preview.
    const rawUpload=request.headers.has("x-vdcrafts-project-id");
    let action,input;
    if(rawUpload){
      if(scope?.allowsUpload!==true)throw denied();
      uploadHeaders(request);
      action="upload";
      input={id:request.headers.get("x-vdcrafts-project-id")};
      if(!validId(input.id))throw invalid();
    }else{
      const body=await readJson(request);
      if(!exact(body,["action","input"])||!obj(body.input))throw invalid();
      ({action,input}=body);
    }
    if(action==="get"){
      if(!exact(input,["id"])||!validId(input.id))throw invalid();
    }else if(action==="list"){
      if(!exact(input,["skip","limit"],[])||
        Object.hasOwn(input,"skip")&&(!Number.isSafeInteger(input.skip)||input.skip<0||input.skip>100000)||
        Object.hasOwn(input,"limit")&&(!Number.isSafeInteger(input.limit)||input.limit<1||input.limit>100))throw invalid();
    }else if(action==="file"){
      if(!exact(input,["id","reference"])||!validId(input.id)||typeof input.reference!=="string"||input.reference.length>140)throw invalid();
    }else if(action==="library"){
      if(scope?.allowsLibrary!==true)throw denied();
    }else if(action!=="write"&&!(rawUpload&&action==="upload"))throw invalid();

    const active=await verifyActiveSupabaseSession(authorization,config,fetchImpl);
    if(!active)throw unauth();
    // Admission may restrict preview accounts. It never gives ownership.
    if(await allowAccount(active)!==true)throw denied();
    if(scope && (typeof scope.allowsProject!=="function"||typeof scope.allowsCommand!=="function"))throw unavailable();
    const scopedReader=async()=>{
      const reader=await createSupabaseProjectReader(authorization,config,fetchImpl);
      if(reader.user.id!==active.id||reader.user.email!==active.email)throw denied();
      return reader;
    };
    const scopedProject=async id=>{
      const project=await (await scopedReader()).getOwnedProject(id);
      if(scope.allowsProject(project)!==true)throw denied();
      return project;
    };
    if(action==="write"){
      if(scope){
        if(scope.allowsCommand(input)!==true)throw denied();
        if(input.action!=="create"){
          const project=await scopedProject(input.id);
          // The transactional RPC checks the exact same revision again under lock.
          if(project.updated_date!==input.revision)throw fail(409,"STALE_REVISION");
        }
      }
      // Revalidates the token and checks the session within the DB transaction.
      return reply(200,{data:await writeOwnedSupabaseProject(authorization,config,input,fetchImpl)});
    }
    const stillActive=async()=>{
      if(!await assertActiveSupabaseSession(authorization,config,active.id,fetchImpl))throw unauth();
    };
    if(action==="library"){
      const result=await previewLibrary(input,active,config,fetchImpl);
      await stillActive();
      return reply(200,{data:result});
    }
    if(action==="upload"){
      const project=await scopedProject(input.id);
      return reply(200,{data:await uploadPreviewProjectFile(request,config,project,active,{
        fetchImpl,assertActiveSession:()=>assertActiveSupabaseSession(authorization,config,active.id,fetchImpl)
      })});
    }
    if(action==="file"){
      if(scope)await scopedProject(input.id);
      const response=await readOwnedProjectFile(authorization,config,input.id,input.reference,{
        fetchImpl,assertActiveSession:(auth,owner)=>owner===active.id&&assertActiveSupabaseSession(auth,config,owner,fetchImpl)
      });
      // Re-check immediately before releasing bytes, not just before Storage.
      try{await stillActive();}catch(e){await response.body?.cancel().catch(()=>{});throw e;}
      return response;
    }
    const reader=await createSupabaseProjectReader(authorization,config,fetchImpl);
    if(reader.user.id!==active.id||reader.user.email!==active.email)throw denied();
    let data=action==="list"?await reader.listOwnedProjects(input):await reader.getOwnedProject(input.id);
    if(scope){
      if(action==="list")data=data.filter(project=>scope.allowsProject(project)===true);
      else if(scope.allowsProject(data)!==true)throw denied();
    }
    // Don't release owner data if the session was revoked during the read.
    await stillActive();
    return reply(200,{data});
  }catch(e){
    const status=e?.status, code=e?.code;
    return ERRORS[status]?.has(code)?reply(status,{code}):reply(503,{code:"DATA_UNAVAILABLE"});
  }
}
