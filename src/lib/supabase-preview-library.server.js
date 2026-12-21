// Fixed preproduction library RPC. Account/session are assigned by the verified
// project API, never read from caller input. No file or cross-project references.
import {componentSnapshot,MAX_COMPONENTS,MAX_COMPONENT_BYTES,MAX_COMPONENT_OBJECTS} from "./editor/personalComponents.js";
import {assertSafeDocumentTree} from "./document-security.js";
import {utf8Bytes} from "./project-security.js";
const fail=(status,code)=>Object.assign(Error(code),{status,code});
const invalid=()=>fail(400,"INVALID_INPUT");
const unavailable=()=>fail(503,"DATA_UNAVAILABLE");
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const exact=(x,fields)=>obj(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));
const titleValid=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
function snapshot(elements){
  try{
    assertSafeDocumentTree(elements);
    const value=componentSnapshot(elements);
    if(utf8Bytes(JSON.stringify(value))>MAX_COMPONENT_BYTES)throw invalid();
    return value;
  }catch{throw invalid();}
}
export async function previewLibrary(command,active,config,fetchImpl){
  const action=command?.action;
  let id=null,title=null,content=null;
  if(action==="list"){if(!exact(command,["action"]))throw invalid();}
  else if(action==="read"||action==="delete"){
    if(!exact(command,["action","id"])||typeof command.id!=="string"||!uuid.test(command.id))throw invalid();
    id=command.id;
  }else if(action==="save"){
    if(!exact(command,["action","title","elements"])||!titleValid(command.title))throw invalid();
    title=command.title.trim();content=snapshot(command.elements);
  }else throw invalid();
  let r;
  try{
    r=await fetchImpl(config.url+"/rest/v1/rpc/vdcrafts_preview_library",{
      method:"POST",headers:{apikey:config.secretKey,"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify({p_user_id:active.id,p_session_id:active.sessionId,p_action:action,p_id:id,p_title:title,p_content:content}),
      redirect:"error",cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(10000)
    });
  }catch{throw unavailable();}
  const data=await r.json().catch(()=>null);
  if(!r.ok){
    if(r.status===401&&data?.code==="PT401")throw fail(401,"UNAUTHORIZED");
    if(r.status===403&&data?.code==="42501")throw fail(403,data.message==="LIBRARY_QUOTA"?"LIBRARY_QUOTA":"FORBIDDEN");
    throw unavailable();
  }
  if(action==="list"){
    if(!Array.isArray(data)||data.length>MAX_COMPONENTS||data.some(x=>!exact(x,["id","title","objectCount"])||typeof x.id!=="string"||!uuid.test(x.id)||!titleValid(x.title)||!Number.isInteger(x.objectCount)||x.objectCount<1||x.objectCount>MAX_COMPONENT_OBJECTS))throw unavailable();
    return data;
  }
  if(action==="read"){
    if(!exact(data,["elements"]))throw unavailable();
    try{return snapshot(data.elements);}catch{throw unavailable();}
  }
  if(data!==true)throw unavailable();
  return true;
}
