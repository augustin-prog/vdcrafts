// Fixed server-only endpoint. No share writes unless account, project,
// command policy and rate limit are explicitly supplied by the deployment.
import {parseSupabaseBearer} from './supabase-auth.server.js';
import {writeOwnedSupabaseShare} from './supabase-share-write.server.js';
export const SHARE_WRITE_API_PATH='/api/vdcrafts/share-write';
export const SHARE_STATUS_API_PATH='/api/vdcrafts/share-status';
const MAX=2048;
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization, Origin','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"};
const reply=(status,body,extra={})=>Response.json(body,{status,headers:{...headers,...extra}});
const fail=(status,code,extra)=>reply(status,{code},extra);
async function body(request){
  const n=request.headers.get('Content-Length');
  if(n!==null&&(!/^\d+$/.test(n)||Number(n)>MAX)||!request.body)return null;
  let reader,timer,complete=false;
  try{
    reader=request.body.getReader();
    const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),5000);});
    const bytes=new Uint8Array(MAX);let size=0;
    for(let i=0;i<1024;i++){
      const part=await Promise.race([reader.read(),timeout]);
      if(!part)return null;
      if(part.done){complete=true;break;}
      if(!(part.value instanceof Uint8Array)||part.value.length>MAX-size)return null;
      bytes.set(part.value,size);size+=part.value.length;
    }
    if(!complete)return null;
    const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size)));
    return value&&Object.getPrototypeOf(value)===Object.prototype?value:null;
  }catch{return null;}finally{clearTimeout(timer);if(reader){if(!complete){try{void reader.cancel().catch(()=>{});}catch{}}reader.releaseLock();}}
}
export async function handleSupabaseShareWrite(request,config,{
  expectedOrigin,rateLimit,allowAccount,allowProject,allowCommand,readStatus,fetchImpl=globalThis.fetch
}={}){
  try{
    const origin=new URL(expectedOrigin),url=new URL(request.url);
    if(origin.protocol!=='https:'||origin.origin!==expectedOrigin||
      [rateLimit,allowAccount,allowProject,allowCommand].some(fn=>typeof fn!=='function'))return fail(503,'DATA_UNAVAILABLE');
    const isStatus=url.pathname===SHARE_STATUS_API_PATH;
    if(url.origin!==expectedOrigin||(url.pathname!==SHARE_WRITE_API_PATH&&!isStatus)||url.search||url.hash)return fail(404,'NOT_FOUND');
    if(request.method!=='POST')return fail(405,'METHOD_NOT_ALLOWED',{Allow:'POST'});
    if(request.headers.get('Origin')!==expectedOrigin||
      (request.headers.has('Sec-Fetch-Site')&&request.headers.get('Sec-Fetch-Site')!=='same-origin'))return fail(403,'FORBIDDEN');
    const allowed=await rateLimit(request);
    if(allowed===false)return fail(429,'RATE_LIMITED');
    if(allowed!==true)return fail(503,'DATA_UNAVAILABLE');
    const auth=request.headers.get('Authorization');
    if(!parseSupabaseBearer(auth))return fail(401,'UNAUTHORIZED');
    if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')??''))return fail(415,'UNSUPPORTED_MEDIA_TYPE');
    const command=await body(request);
    if(!command)return fail(400,'INVALID_INPUT');
    if(isStatus){
      if(typeof readStatus!=='function')return fail(503,'DATA_UNAVAILABLE');
      if(Object.keys(command).length!==1||typeof command.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$(?![\s\S])/.test(command.id))return fail(400,'INVALID_INPUT');
      return reply(200,await readStatus(auth,command.id));
    }
    if(await allowCommand(command)!==true)return fail(403,'FORBIDDEN');
    const result=await writeOwnedSupabaseShare(auth,config,command,{allowAccount,allowProject,fetchImpl});
    return reply(200,result);
  }catch(e){
    if(e?.status===400&&e.code==='INVALID_INPUT')return fail(400,'INVALID_INPUT');
    if(e?.status===401&&e.code==='UNAUTHORIZED')return fail(401,'UNAUTHORIZED');
    if(e?.status===403&&e.code==='FORBIDDEN')return fail(403,'FORBIDDEN');
    if(e?.status===409&&e.code==='STALE_REVISION')return fail(409,'STALE_REVISION');
    return fail(503,'DATA_UNAVAILABLE');
  }
}
