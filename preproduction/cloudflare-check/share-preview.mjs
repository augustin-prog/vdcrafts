// Only the isolated Worker and two exact synthetic accounts may use this.
// Disabled by default: setting a flag is insufficient without origin, secret,
// rate-limit bindings and trusted Cloudflare metadata. Never use on vdcrafts.com.
import {SHARE_PAGE_PATH,SHARE_SCRIPT_PATH,SHARE_PAGE,SHARE_SCRIPT} from './share-preview-page.mjs';
import {handleSupabaseShareWrite,SHARE_WRITE_API_PATH,SHARE_STATUS_API_PATH} from '../../src/lib/supabase-share-write-api.server.js';
import {handleSupabaseSharedProject,SHARED_PROJECT_API_PATH,SHARED_FILE_API_PATH} from '../../src/lib/supabase-shared-project-api.server.js';
import {createSharedReadEdgeLimiter} from '../../src/lib/supabase-share-rate-limit.server.js';
import {verifyActiveSupabaseSession,assertActiveSupabaseSession} from '../../src/lib/supabase-active-session.server.js';
import {createSupabaseProjectReader} from '../../src/lib/supabase-project-read.server.js';
const URL_EXPECTED='https://rxfioomvggnjixyezfrp.supabase.co';
const ACCOUNTS=Object.freeze({
  'test-a@example.com':'196b6c0f-5554-4385-aa13-0a89d3641ffa',
  'test-b@example.com':'828b2856-d98a-4ccc-adc3-186fe8d1f1f5'
});
const IDS=new Set(Object.values(ACCOUNTS));
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$(?![\s\S])/i;
export const SHARE_PREVIEW_PREFIX='[PRÉPROD] [PARTAGE] ';
export const allowSyntheticShareAccount=identity=>!!identity&&Object.hasOwn(ACCOUNTS,identity.email)&&ACCOUNTS[identity.email]===identity.id;
export const allowSyntheticShareProject=p=>!!p&&typeof p.id==='string'&&UUID.test(p.id)&&IDS.has(p.owner_id)&&
  typeof p.title==='string'&&p.title.startsWith(SHARE_PREVIEW_PREFIX)&&p.title.trim().length>SHARE_PREVIEW_PREFIX.trim().length&&
  p.title.length<=200&&p.deleted_at===null&&['none','view','present'].includes(p.share_mode);
export const allowSyntheticShareCommand=c=>!!c&&Array.isArray(c.viewers)&&c.viewers.every(id=>IDS.has(id))&&
  (c.mode==='none'?c.viewers.length===0:['view','present'].includes(c.mode)&&c.viewers.length>0);
const unavailable=()=>Response.json({code:'DATA_UNAVAILABLE'},{status:503,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
function originAllowed(origin){
  return typeof origin==='string'&&/^https:\/\/vdcrafts-preproduction-check\.[a-z0-9-]+\.workers\.dev$(?![\s\S])/.test(origin);
}
async function trustedKey(request,secret){
  // Must only run on direct Cloudflare ingress; do not trust generic forwarded
  // headers. Refuse requests lacking Cloudflare runtime metadata.
  const ip=request.headers.get('CF-Connecting-IP');
  if(!request.cf||typeof ip!=='string'||!/^([0-9a-f:.]{3,64})$/i.test(ip))throw Error('Rate key unavailable');
  const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const digest=new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(ip)));
  return Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
}
export async function sharePreview(request,env,pub,fetchImpl=globalThis.fetch){
  const url=new URL(request.url);
  const isPage=[SHARE_PAGE_PATH,SHARE_SCRIPT_PATH].includes(url.pathname);
  if(!isPage&&![SHARE_WRITE_API_PATH,SHARE_STATUS_API_PATH,SHARED_PROJECT_API_PATH,SHARED_FILE_API_PATH].includes(url.pathname))return null;
  if(env.SHARE_PREVIEW_ENABLED!=='true'||!originAllowed(env.SHARE_PREVIEW_ORIGIN)||url.origin!==env.SHARE_PREVIEW_ORIGIN||
    pub?.url!==URL_EXPECTED||typeof env.SHARE_PREVIEW_RATE_SECRET!=='string'||env.SHARE_PREVIEW_RATE_SECRET.length<32)return unavailable();
  try{
    const config={url:pub.url,publishableKey:pub.key,secretKey:env.SUPABASE_SECRET_KEY};
    const rateLimit=createSharedReadEdgeLimiter({clientBinding:env.SHARE_CLIENT_LIMIT,locationBinding:env.SHARE_LOCATION_LIMIT,
      resolveTrustedClientKey:r=>trustedKey(r,env.SHARE_PREVIEW_RATE_SECRET)});
    if(isPage){
      if(request.method!=='GET'||url.search||url.hash)return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
      return new Response(url.pathname===SHARE_PAGE_PATH?SHARE_PAGE:SHARE_SCRIPT,{headers:{
        'Content-Type':url.pathname===SHARE_PAGE_PATH?'text/html; charset=utf-8':'text/javascript; charset=utf-8',
        'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow',
        'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self' "+URL_EXPECTED+"; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"
      }});
    }
    const policies={expectedOrigin:env.SHARE_PREVIEW_ORIGIN,rateLimit,allowAccount:allowSyntheticShareAccount,fetchImpl};
    if([SHARE_WRITE_API_PATH,SHARE_STATUS_API_PATH].includes(url.pathname)){
      return handleSupabaseShareWrite(request,config,{...policies,allowCommand:allowSyntheticShareCommand,
        readStatus:async(auth,id)=>{
          const deny=(status,code)=>Object.assign(Error(code),{status,code});
          const session=await verifyActiveSupabaseSession(auth,config,fetchImpl);
          if(!session)throw deny(401,'UNAUTHORIZED');
          if(!allowSyntheticShareAccount(session))throw deny(403,'FORBIDDEN');
          const reader=await createSupabaseProjectReader(auth,config,fetchImpl);
          if(reader.user.id!==session.id||!allowSyntheticShareAccount(reader.user))throw deny(403,'FORBIDDEN');
          const p=await reader.getOwnedProject(id);
          if(!allowSyntheticShareProject(p))throw deny(403,'FORBIDDEN');
          if(!await assertActiveSupabaseSession(auth,config,session.id,fetchImpl))throw deny(401,'UNAUTHORIZED');
          // Return only the owner's share metadata and exact revision, even if
          // an earlier write response was lost. Never auto-replay a mutation.
          if(typeof p.updated_date!=='string'||!Array.isArray(p.share_viewers)||
            !p.share_viewers.every(v=>IDS.has(v))||(p.share_mode==='none'?p.share_token!==null:
              typeof p.share_token!=='string'||!/^[a-f0-9]{64}$(?![\s\S])/.test(p.share_token)))throw Error('Invalid share state');
          return {id:p.id,updated_date:p.updated_date,share_mode:p.share_mode,share_token:p.share_token,
            share_viewers:p.share_viewers,share_expires_at:p.share_expires_at};
        },
        allowProject:async(session,id)=>{
          const reader=await createSupabaseProjectReader(request.headers.get('Authorization'),config,fetchImpl);
          if(reader.user.id!==session.id||!allowSyntheticShareAccount(reader.user))return false;
          try{return allowSyntheticShareProject(await reader.getOwnedProject(id));}catch(e){if(e?.status===403)return false;throw e;}
        }});
    }
    return handleSupabaseSharedProject(request,config,{...policies,allowGuest:false,allowMedia:true,allowProject:p=>allowSyntheticShareProject(p)&&Array.isArray(p.share_viewers)&&p.share_viewers.length>0&&p.share_viewers.every(id=>IDS.has(id))});
  }catch{return unavailable();}
}
