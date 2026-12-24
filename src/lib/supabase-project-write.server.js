// Server-only adapter for the transaction RPC. Do not mount directly as a
// generic endpoint. All account/session/owner/quantity fields are server derived.
import {verifyActiveSupabaseSession} from "./supabase-active-session.server.js";
import {boundedContentBytes,contentCounts} from "./project-security.js";

const ID=/^[a-zA-Z0-9_-]{1,80}$(?![\s\S])/;
const REV=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$(?![\s\S])/;
const CREATE=["title","description","subject","level","chapter","folder","tags","cover_color","allow_copy"];
const FIELDS={create:CREATE,save:["title"],metadata:["title","subject","folder","tags","favorite","allow_copy"],trash:[],restore:[]};
const error=(status,code,message)=>Object.assign(new Error(message),{status,code});
const invalid=()=>error(400,"INVALID_INPUT","Invalid project input");
const unavailable=()=>error(503,"WRITE_UNAVAILABLE","Project write unavailable");
const denied=()=>error(403,"FORBIDDEN","Access denied");
const noAuth=()=>error(401,"UNAUTHORIZED","Authentication required");
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const revision=v=>typeof v==="string"&&REV.test(v)&&Number.isFinite(Date.parse(v));
function prepare(command){
  if(!plain(command)||typeof command.action!=="string"||!Object.hasOwn(FIELDS,command.action)||Object.keys(command).some(k=>!["action","id","revision","metadata","content"].includes(k)))throw invalid();
  const action=command.action;
  if(action==="create"){
    if(Object.hasOwn(command,"id")||Object.hasOwn(command,"revision"))throw invalid();
  }else if(typeof command.id!=="string"||!ID.test(command.id)||!revision(command.revision))throw invalid();
  const metadata=Object.hasOwn(command,"metadata")?command.metadata:{};
  if(!plain(metadata)||Object.keys(metadata).some(k=>!FIELDS[action].includes(k)))throw invalid();
  if((action==="create"&&!Object.hasOwn(metadata,"title"))||(action==="metadata"&&!Object.keys(metadata).length))throw invalid();
  const normalized={};
  for(const [key,value] of Object.entries(metadata)){
    if(key==="favorite"||key==="allow_copy"){
      if(typeof value!=="boolean")throw invalid();
      normalized[key]=value;
    }else if(key==="tags"){
      if(!Array.isArray(value)||value.length>30||value.some(v=>typeof v!=="string"||v.length>60))throw invalid();
      normalized[key]=value;
    }else{
      const max={description:2000,title:200,chapter:200,cover_color:40}[key]??120;
      if(typeof value!=="string")throw invalid();
      const text=key==="title"||key==="folder"?value.trim():value;
      if(text.length>max||key==="title"&&!text)throw invalid();
      normalized[key]=text;
    }
  }
  let contentJson=null;
  if(action==="create"||action==="save"){
    const content=Object.hasOwn(command,"content")?command.content:action==="create"?{}:null;
    try{boundedContentBytes(content);contentCounts(content);contentJson=JSON.stringify(content);}
    catch{throw invalid();}
  }else if(Object.hasOwn(command,"content"))throw invalid();
  return {p_action:action,p_project_id:action==="create"?null:command.id,p_revision:action==="create"?null:command.revision,p_metadata:normalized,p_content_json:contentJson};
}
const quotaCodes=new Set(["PROJECT_QUOTA","FOLDER_QUOTA","CONTENT_QUOTA","STORAGE_QUOTA","TRASH_STATE"]);
export async function writeOwnedSupabaseProject(authorization,config,command,fetchImpl=globalThis.fetch){
  if(!authorization)throw noAuth();
  const payload=prepare(command);
  const session=await verifyActiveSupabaseSession(authorization,config,fetchImpl);
  if(!session)throw noAuth();
  let response;
  try{
    response=await fetchImpl(config.url+"/rest/v1/rpc/vdcrafts_write_project",{
      method:"POST",headers:{apikey:config.secretKey,"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify({p_user_id:session.id,p_session_id:session.sessionId,...payload}),
      redirect:"error",cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(20000)
    });
  }catch{throw unavailable();}
  let body;
  try{body=await response.json();}catch{throw unavailable();}
  if(!response.ok){
    if(response.status===401&&body?.code==="PT401")throw noAuth();
    if(response.status===409&&body?.code==="PT409"&&body?.message==="STALE_REVISION")throw error(409,"STALE_REVISION","Project changed; reload before saving");
    if(response.status===403&&body?.code==="42501"){
      if(quotaCodes.has(body.message))throw error(403,body.message,"Project operation refused");
      throw denied();
    }
    if(response.status===400&&["22023","22P02"].includes(body?.code))throw invalid();
    throw unavailable();
  }
  if(!plain(body)||typeof body.id!=="string"||!ID.test(body.id)||!revision(body.updated_date)||
     (payload.p_project_id!==null&&body.id!==payload.p_project_id)||
     (body.page_count!==null&&(!Number.isSafeInteger(body.page_count)||body.page_count<0)))throw unavailable();
  return {id:body.id,updated_date:body.updated_date,page_count:body.page_count};
}
