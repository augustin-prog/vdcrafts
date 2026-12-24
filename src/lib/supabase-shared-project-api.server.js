// Unmounted server-only HTTP boundary. Requires a distributed, fail-closed
// limiter supplied by the deployment. Never put a share token in the URL.
import {parseSupabaseBearer} from './supabase-auth.server.js';
import {readSupabaseSharedProject} from './supabase-shared-project.server.js';

export const SHARED_PROJECT_API_PATH='/api/vdcrafts/shared-project';
const MAX_BYTES=256;
const TOKEN=/^[A-Za-z0-9_-]{24,80}$(?![\s\S])/;
const HEADERS=Object.freeze({
  'Cache-Control':'private, no-store, max-age=0',
  'Vary':'Authorization, Origin',
  'X-Content-Type-Options':'nosniff',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; sandbox",
});
const reply=(status,body,extra={})=>Response.json(body,{status,headers:{...HEADERS,...extra}});
const fail=(status,code,extra)=>reply(status,{code},extra);

async function readBody(request){
  const length=request.headers.get('Content-Length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BYTES))return null;
  if(!request.body)return null;
  const reader=request.body.getReader();
  const bytes=new Uint8Array(MAX_BYTES);
  let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      if(!(value instanceof Uint8Array)||size+value.length>MAX_BYTES){
        // Do not wait on attacker-controlled stream cancellation.
        void reader.cancel().catch(()=>{});
        return null;
      }
      bytes.set(value,size);size+=value.length;
    }
    const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size)));
    return value&&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).length===1&&
      Object.hasOwn(value,'token')&&typeof value.token==='string'&&TOKEN.test(value.token)?value:null;
  }catch{return null;}finally{reader.releaseLock();}
}

/**
 * expectedOrigin comes from deployment configuration, never a request header.
 * rateLimit(request) must charge each attempt on a trusted client/network key
 * across isolates, return a strict boolean and never log secrets or bodies.
 * allowProject/allowAccount and allowGuest are explicit deployment policies.
 * No sharing of private files, edits or copies until separately implemented.
 */
export async function handleSupabaseSharedProject(request,config,{
  expectedOrigin,rateLimit,allowProject,allowAccount,allowGuest=false,fetchImpl=globalThis.fetch
}={}){
  try{
    const origin=new URL(expectedOrigin);
    if(origin.protocol!=='https:'||origin.origin!==expectedOrigin||
      typeof rateLimit!=='function'||typeof allowProject!=='function'||typeof allowAccount!=='function'||
      typeof allowGuest!=='boolean')return fail(503,'DATA_UNAVAILABLE');
    const url=new URL(request.url);
    if(url.origin!==expectedOrigin||url.pathname!==SHARED_PROJECT_API_PATH||url.search||url.hash)
      return fail(404,'NOT_FOUND');
    if(request.method!=='POST')return fail(405,'METHOD_NOT_ALLOWED',{Allow:'POST'});
    if(request.headers.get('Origin')!==expectedOrigin||
      (request.headers.has('Sec-Fetch-Site')&&request.headers.get('Sec-Fetch-Site')!=='same-origin'))
      return fail(403,'FORBIDDEN');
    // Charge before parsing tokens or making any upstream calls, including
    // unknown tokens and malformed request bodies.
    const allowed=await rateLimit(request);
    if(allowed===false)return fail(429,'RATE_LIMITED');
    if(allowed!==true)return fail(503,'DATA_UNAVAILABLE');
    if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')??''))
      return fail(415,'UNSUPPORTED_MEDIA_TYPE');
    const body=await readBody(request);
    if(!body)return fail(400,'INVALID_INPUT');
    const auth=request.headers.get('Authorization');
    // Never fall back to guest access when an Authorization header was sent.
    if(auth!==null&&!parseSupabaseBearer(auth))return fail(404,'NOT_FOUND');
    const project=await readSupabaseSharedProject(body.token,auth,config,{
      fetchImpl,allowProject,allowAccount,allowGuest
    });
    return project===null?fail(404,'NOT_FOUND'):reply(200,project);
  }catch{return fail(503,'DATA_UNAVAILABLE');}
}
