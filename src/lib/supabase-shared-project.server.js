// Server-only, deliberately unmounted until the sharing UI, rate limits, file
// policy and revocation path are ready. No direct anon grants or public bucket.
import {assertSupabaseAuthConfig} from './supabase-auth.server.js';
import {verifyActiveSupabaseSession,assertActiveSupabaseSession} from './supabase-active-session.server.js';
import {sharedDocument} from './shared-view.js';
const TOKEN=/^[A-Za-z0-9_-]{24,80}$(?![\s\S])/;
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$(?![\s\S])/i;
const SECRET=/^sb_secret_[a-zA-Z0-9_-]{16,}$(?![\s\S])/;
const FIELDS='id,owner_id,title,content,updated_date,cover_color,share_mode,share_token,share_viewers,share_expires_at,deleted_at';
const unavailable=()=>Object.assign(new Error('Shared project unavailable'),{status:503,code:'DATA_UNAVAILABLE'});
function noPrivateMedia(doc){
  const stack=[doc];
  while(stack.length){
    const value=stack.pop();
    if(!value||typeof value!=='object')continue;
    for(const [key,child] of Object.entries(value)){
      if((key==='fileUri'||key==='file_uri')&&child)return false;
      if(typeof child==='string'&&/mp\/private\/|media\.base44\.com\/images\/private\/|vdcrafts-file:/i.test(child))return false;
      if(child&&typeof child==='object')stack.push(child);
    }
  }
  return true;
}
function validRow(p,token,now){
  if(!p||p.share_token!==token||!['view','present'].includes(p.share_mode)||p.deleted_at!==null||
    typeof p.owner_id!=='string'||!UUID.test(p.owner_id)||typeof p.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$(?![\s\S])/.test(p.id))return false;
  if(p.share_expires_at!==null){
    if(typeof p.share_expires_at!=='string'||!/(?:Z|[+-]\d\d:\d\d)$/.test(p.share_expires_at))return false;
    const expires=Date.parse(p.share_expires_at);if(!Number.isFinite(expires)||now>=expires)return false;
  }
  return Array.isArray(p.share_viewers)&&p.share_viewers.length<=20&&p.share_viewers.every(v=>typeof v==='string'&&UUID.test(v));
}

// Under the migrated schema, recipients are verified account UUIDs, not emails.
// A token is only sufficient for an unrestricted project and explicit guest
// policy. Return null for all refusal states so existence is not distinguishable.
// Caller must additionally apply rate limits before mounting an HTTP route.
export async function readSupabaseSharedProject(token,authorization,config,{fetchImpl=globalThis.fetch,allowProject,allowAccount,allowGuest=false}={}){
  if(typeof token!=='string'||!TOKEN.test(token))return null;
  if(typeof allowProject!=='function'||typeof allowAccount!=='function')throw unavailable();
  const {url,publishableKey}=assertSupabaseAuthConfig(config);
  if(typeof config.secretKey!=='string'||!SECRET.test(config.secretKey))throw unavailable();
  const trusted={url,publishableKey,secretKey:config.secretKey};
  let viewer=null;
  if(authorization!=null){
    viewer=await verifyActiveSupabaseSession(authorization,trusted,fetchImpl);
    if(!viewer||await allowAccount(viewer)!==true)return null;
  }else if(!allowGuest)return null;
  try{
    const endpoint=new URL(url+'/rest/v1/projects');
    endpoint.search=new URLSearchParams({select:FIELDS,share_token:'eq.'+token,limit:'2'}).toString();
    const read=async()=>{
      const response=await fetchImpl(endpoint.toString(),{method:'GET',headers:{apikey:trusted.secretKey,Accept:'application/json'},cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(8000)});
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
    if(!doc||!noPrivateMedia(doc))return null;
    // Recheck the exact share snapshot and live session before release. The
    // future route must still handle revocation races, rate limits and no-store.
    const current=await read();
    if(current.length!==1||!validRow(current[0],token,Date.now())||JSON.stringify(current[0])!==JSON.stringify(p))return null;
    if(viewer&&!await assertActiveSupabaseSession(authorization,trusted,viewer.id,fetchImpl))return null;
    if(!validRow(p,token,Date.now()))return null;
    return {title:typeof p.title==='string'?p.title:'Support partagé',content:doc,revision:p.updated_date??null,
      share_mode:p.share_mode,allow_copy:false,cover_color:typeof p.cover_color==='string'?p.cover_color:'#1d4ed8',expires_at:p.share_expires_at};
  }catch{throw unavailable();}
}
