// Server-only, deliberately unmounted until the UI and rate limit are ready.
// No direct anon grants or public bucket.
import {assertSupabaseAuthConfig} from './supabase-auth.server.js';
import {verifyActiveSupabaseSession,assertActiveSupabaseSession} from './supabase-active-session.server.js';
import {sharedDocument} from './shared-view.js';
import {parseProjectFileReference} from './supabase-project-file-reference.js';
import {readAuthorizedProjectRaster} from './supabase-project-file.server.js';
const TOKEN=/^[A-Za-z0-9_-]{24,80}$(?![\s\S])/;
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$(?![\s\S])/i;
const SECRET=/^sb_secret_[a-zA-Z0-9_-]{16,}$(?![\s\S])/;
const unavailable=()=>Object.assign(new Error('Shared project unavailable'),{status:503,code:'DATA_UNAVAILABLE'});

// Only direct image elements in the sanitized viewer document may contain
// canonical private references. No legacy path, nested reference, alias,
// cross-project reference or simultaneous external fallback is accepted.
function documentMedia(doc,projectId,allowMedia){
  const permitted=new Set(),refs=new Set();
  for(const page of doc.pages){
    for(const element of page.elements){
      if(!element.fileUri)continue;
      if(!allowMedia||element.type!=='image'||typeof element.fileUri!=='string'||element.src)return null;
      try{if(parseProjectFileReference(element.fileUri).projectId!==projectId)return null;}catch{return null;}
      permitted.add(element);refs.add(element.fileUri);
    }
  }
  const stack=[doc];
  while(stack.length){
    const value=stack.pop();
    if(!value||typeof value!=='object')continue;
    for(const [key,child] of Object.entries(value)){
      const permittedRef=key==='fileUri'&&permitted.has(value);
      if((key==='fileUri'||key==='file_uri')&&child&&!permittedRef)return null;
      if(typeof child==='string'&&/mp\/private\/|media\.base44\.com\/images\/private\/|vdcrafts-file:/i.test(child)&&!permittedRef)return null;
      if(child&&typeof child==='object')stack.push(child);
    }
  }
  return refs;
}
function validRow(p,token,now){
  if(!p||p.share_token!==token||!['view','present'].includes(p.share_mode)||p.deleted_at!==null||
    typeof p.owner_id!=='string'||!UUID.test(p.owner_id)||typeof p.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$(?![\s\S])/i.test(p.id))return false;
  if(p.share_expires_at!==null){
    if(typeof p.share_expires_at!=='string'||!/(?:Z|[+-]\d\d:\d\d)$/.test(p.share_expires_at))return false;
    const expires=Date.parse(p.share_expires_at);if(!Number.isFinite(expires)||now>=expires)return false;
  }
  return Array.isArray(p.share_viewers)&&p.share_viewers.length<=20&&p.share_viewers.every(v=>typeof v==='string'&&UUID.test(v));
}

// Execute a private read between two checks of the exact authorized snapshot.
// A revoked link, changed content, expiry or revoked session during a Storage
// download causes the bytes to be discarded rather than delivered.
async function withSharedSnapshot(token,authorization,config,{
  fetchImpl=globalThis.fetch,allowProject,allowAccount,allowGuest=false,allowMedia=false
}={},consume){
  if(typeof token!=='string'||!TOKEN.test(token))return null;
  if(typeof allowProject!=='function'||typeof allowAccount!=='function')throw unavailable();
  const {url,publishableKey}=assertSupabaseAuthConfig(config);
  if(typeof config.secretKey!=='string'||!SECRET.test(config.secretKey))throw unavailable();
  const trusted={url,publishableKey,secretKey:config.secretKey};
  let viewer=null;
  if(authorization!=null){
    viewer=await verifyActiveSupabaseSession(authorization,trusted,fetchImpl);
    if(!viewer||await allowAccount(viewer)!==true)return null;
  }else if(allowGuest!==true)return null;
  try{
    const endpoint=url+'/rest/v1/rpc/vdcrafts_read_share';
    const read=async()=>{
      const response=await fetchImpl(endpoint,{method:'POST',headers:{apikey:trusted.secretKey,Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({p_token:token}),cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(8000)});
      if(!response.ok)throw unavailable();
      const rows=await response.json();
      if(!Array.isArray(rows))throw unavailable();
      return rows;
    };
    const rows=await read();
    if(rows.length!==1)return null;
    const p=rows[0];
    if(!validRow(p,token,Date.now())||await allowProject(p)!==true)return null;
    if(p.share_viewers.length&&(!viewer||!p.share_viewers.includes(viewer.id)))return null;
    const doc=sharedDocument(p.content);
    if(!doc)return null;
    const refs=documentMedia(doc,p.id,allowMedia===true);
    if(!refs)return null;
    const result=await consume({p,doc,refs,trusted,fetchImpl});
    if(result===null)return null;
    const current=await read();
    if(current.length!==1||!validRow(current[0],token,Date.now())||JSON.stringify(current[0])!==JSON.stringify(p))return null;
    if(await allowProject(current[0])!==true)return null;
    if(viewer&&(!await assertActiveSupabaseSession(authorization,trusted,viewer.id,fetchImpl)||await allowAccount(viewer)!==true))return null;
    if(!validRow(p,token,Date.now()))return null;
    return result;
  }catch{throw unavailable();}
}

// Private media remains disabled unless the deployment explicitly enables it
// AND mounts the corresponding protected file endpoint.
export async function readSupabaseSharedProject(token,authorization,config,options={}){
  return withSharedSnapshot(token,authorization,config,options,({p,doc})=>({
    title:typeof p.title==='string'?p.title:'Support partagé',content:doc,revision:p.updated_date??null,
    share_mode:p.share_mode,allow_copy:false,cover_color:typeof p.cover_color==='string'?p.cover_color:'#1d4ed8',expires_at:p.share_expires_at
  }));
}

export async function readSupabaseSharedFile(token,authorization,config,reference,options={}){
  if(options.allowMedia!==true)return null;
  try{parseProjectFileReference(reference);}catch{return null;}
  return withSharedSnapshot(token,authorization,config,options,async({refs,trusted,fetchImpl})=>{
    if(!refs.has(reference))return null;
    try{return await readAuthorizedProjectRaster(trusted,reference,fetchImpl);}
    catch(e){if(e?.status===403)return null;throw e;}
  });
}
