// Unmounted server-only HTTP boundary. Requires a distributed, fail-closed
// limiter supplied by the deployment. Never put a share token in the URL.
import {parseSupabaseBearer} from './supabase-auth.server.js';
import {readSupabaseSharedProject,readSupabaseSharedFile} from './supabase-shared-project.server.js';

export const SHARED_PROJECT_API_PATH='/api/vdcrafts/shared-project';
export const SHARED_FILE_API_PATH='/api/vdcrafts/shared-file';
const MAX_BYTES=320;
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

async function readBody(request,isFile){
  const length=request.headers.get('Content-Length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BYTES))return null;
  if(!request.body)return null;
  const reader=request.body.getReader();
  const bytes=new Uint8Array(MAX_BYTES);
  let size=0,timer,complete=false;
  try{
    const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),5000);});
    for(let i=0;i<1024;i++){
      const part=await Promise.race([reader.read(),deadline]);
      if(!part)return null;
      const {done,value}=part;
      if(done){complete=true;break;}
      if(!(value instanceof Uint8Array)||size+value.length>MAX_BYTES){
        // Do not wait on attacker-controlled stream cancellation.
        void reader.cancel().catch(()=>{});
        return null;
      }
      bytes.set(value,size);size+=value.length;
    }
    if(!complete)return null;
    const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size)));
    return value&&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).length===(isFile?2:1)&&
      Object.hasOwn(value,'token')&&typeof value.token==='string'&&TOKEN.test(value.token)&&
      (!isFile||(Object.hasOwn(value,'reference')&&typeof value.reference==='string'&&value.reference.length<=140))?value:null;
  }catch{return null;}finally{clearTimeout(timer);if(!complete){try{void reader.cancel().catch(()=>{});}catch{}}reader.releaseLock();}
}

/**
 * expectedOrigin comes from deployment configuration, never a request header.
 * rateLimit(request) must charge each attempt on a trusted client/network key
 * across isolates, return a strict boolean and never log secrets or bodies.
 * allowProject/allowAccount and allowGuest are explicit deployment policies.
 * Private media is opt-in. No edits or copies.
 */
export async function handleSupabaseSharedProject(request,config,{
  expectedOrigin,rateLimit,allowProject,allowAccount,allowGuest=false,allowMedia=false,fetchImpl=globalThis.fetch
}={}){
  try{
    const origin=new URL(expectedOrigin);
    if(origin.protocol!=='https:'||origin.origin!==expectedOrigin||
      typeof rateLimit!=='function'||typeof allowProject!=='function'||typeof allowAccount!=='function'||
      typeof allowGuest!=='boolean'||typeof allowMedia!=='boolean')return fail(503,'DATA_UNAVAILABLE');
    const url=new URL(request.url);
    const isFile=url.pathname===SHARED_FILE_API_PATH;
    if(url.origin!==expectedOrigin||(url.pathname!==SHARED_PROJECT_API_PATH&&(!isFile||!allowMedia))||url.search||url.hash)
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
    const body=await readBody(request,isFile);
    if(!body)return fail(400,'INVALID_INPUT');
    const auth=request.headers.get('Authorization');
    // Never fall back to guest access when an Authorization header was sent.
    if(auth!==null&&!parseSupabaseBearer(auth))return fail(404,'NOT_FOUND');
    const policies={fetchImpl,allowProject,allowAccount,allowGuest,allowMedia};
    if(isFile){
      const file=await readSupabaseSharedFile(body.token,auth,config,body.reference,policies);
      return file===null?fail(404,'NOT_FOUND'):file;
    }
    const project=await readSupabaseSharedProject(body.token,auth,config,policies);
    return project===null?fail(404,'NOT_FOUND'):reply(200,project);
  }catch{return fail(503,'DATA_UNAVAILABLE');}
}
