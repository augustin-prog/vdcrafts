// Preproduction-only private raster upload. The Worker has already verified
// the account and project. The reservation RPC verifies both again under lock.
// No caller-controlled path, overwrite, signed URL or direct Storage credential.
import {makeProjectFileReference,parseProjectFileReference} from "./supabase-project-file-reference.js";
import {rasterKind} from "./editor/import-security.js";
const MAX=10_000_000;
const TYPES=Object.freeze({"image/png":"png","image/jpeg":"jpg","image/webp":"webp"});
const err=(status,code)=>Object.assign(new Error(code),{status,code});
const invalid=()=>err(400,"INVALID_INPUT");
const unavailable=()=>err(503,"FILE_UNAVAILABLE");
const denied=()=>err(403,"FORBIDDEN");
const unauthorized=()=>err(401,"UNAUTHORIZED");
export function uploadHeaders(request){
  const mime=request.headers.get("content-type");
  if(!Object.hasOwn(TYPES,mime)||!request.body)throw invalid();
  const encoding=request.headers.get("content-encoding");
  if(encoding&&encoding.toLowerCase()!=="identity")throw invalid();
  const raw=request.headers.get("content-length"),length=raw===null?null:Number(raw);
  if(raw!==null&&(!/^\d+$/.test(raw)||!Number.isSafeInteger(length)||length<1))throw invalid();
  if(length>MAX)throw err(413,"PAYLOAD_TOO_LARGE");
  return {mime,length};
}

// Reject obviously malformed files and excessive raster dimensions; actual
// decode validation is also done by the editor. Not a full image decoder.
export function rasterDimensions(data,mime){
  if(!(data instanceof Uint8Array)||rasterKind(data)!==mime)return null;
  const v=new DataView(data.buffer,data.byteOffset,data.byteLength);
  const tag=(i,s)=>i+s.length<=data.length&&[...s].every((c,j)=>data[i+j]===c.charCodeAt(0));
  let w=0,h=0;
  if(mime==="image/png"){
    if(data.length<45||v.getUint32(8)!==13||!tag(12,"IHDR")||!tag(data.length-8,"IEND")||v.getUint32(data.length-12)!==0)return null;
    w=v.getUint32(16);h=v.getUint32(20);
    // Disallow APNG and verify chunk boundaries.
    let cursor=8,hasIdat=false;
    while(cursor+12<=data.length){
      const size=v.getUint32(cursor);
      if(size>data.length-cursor-12||tag(cursor+4,"acTL"))return null;
      if(tag(cursor+4,"IDAT"))hasIdat=true;
      cursor+=size+12;
      if(tag(cursor-size-8,"IEND")&&cursor!==data.length)return null;
    }
    if(cursor!==data.length||!hasIdat)return null;
  }else if(mime==="image/jpeg"){
    if(data.length<12||data[data.length-2]!==255||data[data.length-1]!==217)return null;
    let p=2;
    while(p+4<=data.length&&data[p]===255){
      while(p<data.length&&data[p]===255)p++;
      const marker=data[p++];
      if(marker===0xda||marker===0xd9||p+2>data.length)break;
      const len=v.getUint16(p);
      if(len<2||p+len>data.length)return null;
      if([0xc0,0xc1,0xc2].includes(marker)){
        if(len<8)return null;
        h=v.getUint16(p+3);w=v.getUint16(p+5);break;
      }
      p+=len;
    }
  }else{
    if(data.length<30||v.getUint32(4,true)!==data.length-8)return null;
    let p=12,hasImage=false,extended=false;
    while(p+8<=data.length){
      const size=v.getUint32(p+4,true),b=p+8;
      if(size>data.length-b||size+(size&1)>data.length-b||tag(p,"ANIM")||tag(p,"ANMF"))return null;
      if(tag(p,"VP8X")){
        if(p!==12||size!==10||data[b]&2)return null;
        extended=true;w=1+data[b+4]+256*data[b+5]+65536*data[b+6];h=1+data[b+7]+256*data[b+8]+65536*data[b+9];
      }else if(tag(p,"VP8 ")){
        if(hasImage||size<10||data[b]&1||data[b+3]!==157||data[b+4]!==1||data[b+5]!==42)return null;
        const iw=v.getUint16(b+6,true)&0x3fff,ih=v.getUint16(b+8,true)&0x3fff;
        if(extended&&(iw!==w||ih!==h))return null;
        w=iw;h=ih;hasImage=true;
      }else if(tag(p,"VP8L")){
        if(hasImage||size<5||data[b]!==0x2f)return null;
        const n=v.getUint32(b+1,true),iw=1+(n&0x3fff),ih=1+((n>>>14)&0x3fff);
        if(extended&&(iw!==w||ih!==h))return null;
        w=iw;h=ih;hasImage=true;
      }
      p=b+size+(size&1);
    }
    if(p!==data.length||!hasImage)return null;
  }
  return w>0&&h>0&&w<=16384&&h<=16384&&w*h<=40_000_000?{width:w,height:h}:null;
}
async function readRaster(request,{mime,length}){
  const reader=request.body.getReader(),chunks=[];
  let size=0,done=false,timer;
  try{
    const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),12000);});
    for(let i=0;i<100000;i++){
      const part=await Promise.race([reader.read(),deadline]);
      if(!part)throw invalid();
      if(part.done){done=true;break;}
      if(!(part.value instanceof Uint8Array))throw invalid();
      size+=part.value.length;
      if(size>MAX)throw err(413,"PAYLOAD_TOO_LARGE");
      if(part.value.length)chunks.push(part.value);
    }
    if(!done||!size||length!==null&&size!==length)throw invalid();
    const data=new Uint8Array(size);let i=0;for(const c of chunks){data.set(c,i);i+=c.length;}
    if(!rasterDimensions(data,mime))throw invalid();
    return data;
  }finally{
    clearTimeout(timer);
    if(!done){try{void reader.cancel().catch(()=>{});}catch{/* best effort */}}
    else reader.releaseLock();
  }
}
export async function uploadPreviewProjectFile(request,config,project,active,{fetchImpl=globalThis.fetch,assertActiveSession}={}){
  if(!project||project.owner_id!==active?.id||project.deleted_at!==null||project.share_mode!=="none")throw denied();
  if(typeof assertActiveSession!=="function")throw unavailable();
  const headers=uploadHeaders(request),bytes=await readRaster(request,headers);
  if(!await assertActiveSession())throw unauthorized();
  const file=crypto.randomUUID()+"."+TYPES[headers.mime];
  const ref=makeProjectFileReference(project.id,file),path=parseProjectFileReference(ref).path;
  const call=(route,body,extra)=>fetchImpl(config.url+route,{
    method:"POST",headers:{apikey:config.secretKey,...extra},body,
    redirect:"error",cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(15000)
  });
  // Reservation survives ambiguous uploads. Its fixed account-wide cap bounds
  // both orphan files and repeats, including trashed projects. No unsafe retry.
  let reserved;
  try{
    reserved=await call("/rest/v1/rpc/vdcrafts_reserve_preview_file",
      JSON.stringify({p_user_id:active.id,p_session_id:active.sessionId,p_project_id:project.id,p_file_id:file,p_bytes:bytes.length}),
      {"Content-Type":"application/json",Accept:"application/json"});
  }catch{throw unavailable();}
  if(!reserved.ok){
    const e=await reserved.json().catch(()=>null);
    if(reserved.status===401&&e?.code==="PT401")throw unauthorized();
    if(reserved.status===403&&e?.code==="42501"){
      if(e.message==="STORAGE_QUOTA")throw err(403,"STORAGE_QUOTA");
      throw denied();
    }
    throw unavailable();
  }
  if(await reserved.json().catch(()=>null)!==true)throw unavailable();
  if(!await assertActiveSession())throw unauthorized();
  let stored;
  try{stored=await call("/storage/v1/object/project-files/"+path,bytes,
    {"Content-Type":headers.mime,"x-upsert":"false","Cache-Control":"max-age=0"});}catch{throw unavailable();}
  if(!stored.ok){await stored.body?.cancel().catch(()=>{});throw unavailable();}
  // Do not return an object reference after revocation. A reserved orphan
  // remains private and counted until explicitly reconciled server-side.
  await stored.body?.cancel().catch(()=>{});
  if(!await assertActiveSession())throw unauthorized();
  return {file_uri:ref};
}
