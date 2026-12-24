// Server-only adapter, not mounted. The caller must enforce trusted account
// and project admission (including synthetic-only checks for preproduction).
import {verifyActiveSupabaseSession} from './supabase-active-session.server.js';

const ID=/^[A-Za-z0-9_-]{1,80}$(?![\s\S])/;
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$(?![\s\S])/;
const REV=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$(?![\s\S])/;
const TOKEN=/^[a-f0-9]{64}$(?![\s\S])/;
const validTime=v=>typeof v==='string'&&REV.test(v)&&Number.isFinite(Date.parse(v));
const plain=v=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const error=(status,code)=>Object.assign(new Error(code),{status,code});
const invalid=()=>error(400,'INVALID_INPUT');
const denied=()=>error(403,'FORBIDDEN');
const unavailable=()=>error(503,'SHARE_UNAVAILABLE');
const unauthorized=()=>error(401,'UNAUTHORIZED');
function prepare(command){
  const fields=['id','revision','mode','viewers','expiresAt'];
  if(!plain(command)||Object.keys(command).length!==fields.length||!fields.every(k=>Object.hasOwn(command,k)))throw invalid();
  const {id,revision,mode,viewers,expiresAt}=command;
  if(typeof id!=='string'||!ID.test(id)||!validTime(revision)||!['none','view','present'].includes(mode)||
    !Array.isArray(viewers)||viewers.length>20||viewers.some(v=>typeof v!=='string'||!UUID.test(v))||
    new Set(viewers).size!==viewers.length)throw invalid();
  if(expiresAt!==null&&(!validTime(expiresAt)||Date.parse(expiresAt)<=Date.now()))throw invalid();
  if(mode==='none'&&(viewers.length||expiresAt!==null))throw invalid();
  return {p_project_id:id,p_revision:revision,p_mode:mode,p_viewers:[...viewers],p_expires_at:expiresAt};
}
export async function writeOwnedSupabaseShare(authorization,config,command,{
  fetchImpl=globalThis.fetch,allowAccount,allowProject
}={}){
  if(typeof allowAccount!=='function'||typeof allowProject!=='function')throw unavailable();
  const payload=prepare(command);
  const session=await verifyActiveSupabaseSession(authorization,config,fetchImpl);
  if(!session)throw unauthorized();
  if(await allowAccount(session)!==true||await allowProject(session,payload.p_project_id)!==true)throw denied();
  let response,body;
  try{
    response=await fetchImpl(config.url+'/rest/v1/rpc/vdcrafts_write_share',{
      method:'POST',headers:{apikey:config.secretKey,'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({p_user_id:session.id,p_session_id:session.sessionId,...payload}),
      cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(20000)
    });
    body=await response.json();
  }catch{throw unavailable();}
  if(!response.ok){
    if(response.status===401&&body?.code==='PT401')throw unauthorized();
    if(response.status===403&&body?.code==='42501')throw denied();
    if(response.status===409&&body?.code==='PT409'&&body?.message==='STALE_REVISION')throw error(409,'STALE_REVISION');
    if(response.status===400&&['22023','22P02'].includes(body?.code))throw invalid();
    throw unavailable();
  }
  if(!plain(body)||body.id!==payload.p_project_id||!validTime(body.updated_date)||
    body.share_mode!==payload.p_mode||!Array.isArray(body.share_viewers)||
    JSON.stringify(body.share_viewers)!==JSON.stringify(payload.p_viewers)||
    (payload.p_expires_at===null?body.share_expires_at!==null:
      !validTime(body.share_expires_at)||Date.parse(body.share_expires_at)!==Date.parse(payload.p_expires_at))||
    (payload.p_mode==='none'?body.share_token!==null:typeof body.share_token!=='string'||!TOKEN.test(body.share_token)))
    throw unavailable();
  return {id:body.id,updated_date:body.updated_date,share_mode:body.share_mode,
    share_token:body.share_token,share_viewers:body.share_viewers,share_expires_at:body.share_expires_at};
}
