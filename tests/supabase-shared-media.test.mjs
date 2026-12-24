import test from 'node:test';
import assert from 'node:assert/strict';
import {readSupabaseSharedProject,readSupabaseSharedFile} from '../src/lib/supabase-shared-project.server.js';
import {handleSupabaseSharedProject,SHARED_FILE_API_PATH} from '../src/lib/supabase-shared-project-api.server.js';
const origin='https://preview.example.com',token='a'.repeat(64),id='fiction',owner='12345678-0000-4000-8000-000000000003',uid='12345678-0000-4000-8000-000000000001',sid='12345678-0000-4000-8000-000000000002';
const jwt='Bearer header.'+Buffer.from(JSON.stringify({sub:uid,session_id:sid,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.signature';
const config={url:'https://syntheticproject.supabase.co',publishableKey:'sb_publishable_'+'x'.repeat(24),secretKey:'sb_secret_'+'z'.repeat(24)};
const ref='vdcrafts-file:'+id+'/12345678-0000-4000-8000-000000000123.png';
const foreign=ref.replace(id,'foreign'),orphan=ref.replace('123.png','124.png');
const png=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC','base64'));
const image={id:'image1',type:'image',fileUri:ref,src:''};
const doc={settings:{width:800,height:450},styles:[],pages:[{notes:'private note',elements:[image],layers:[]}]};
const row={id,owner_id:owner,title:'Synthetic',content:doc,updated_date:'2026-01-01T00:00:00Z',share_mode:'view',share_token:token,share_viewers:[],share_expires_at:null,deleted_at:null};
function fixture({initial=row,after=initial,sessionRevoked=false,allowed=true,body=()=>new Response(png,{headers:{'Content-Type':'image/png','Cache-Control':'public','Set-Cookie':'untrusted=x'}})}={}){
  let reads=0,files=0,sessions=0,charged=0;
  const fetchImpl=async(url,o)=>{
    const u=new URL(url);assert.equal(u.origin,config.url);assert.equal(o.redirect,'error');assert.equal(o.cache,'no-store');
    if(u.pathname==='/auth/v1/user')return Response.json({id:uid,email:'test@example.com',email_confirmed_at:'2026-01-01T00:00:00Z'});
    assert.equal(o.headers.apikey,config.secretKey);assert.equal(o.headers.Authorization,undefined);
    if(u.pathname.endsWith('/vdcrafts_active_session'))return Response.json(++sessions===1||!sessionRevoked);
    if(u.pathname.endsWith('/vdcrafts_read_share')){
      assert.equal(u.search,'');assert.deepEqual(JSON.parse(o.body),{p_token:token});let p=++reads===1?initial:after;
      return Response.json(p?[p]:[]);
    }
    assert.equal(u.pathname,'/storage/v1/object/authenticated/project-files/projects/'+id+'/'+ref.split('/')[1]);files++;return body();
  };
  const opts={fetchImpl,allowProject:()=>allowed,allowAccount:()=>true,allowGuest:true,allowMedia:true,expectedOrigin:origin,rateLimit:()=>{charged++;return true;}};
  return {opts,counts:()=>({reads,files,sessions,charged}),
    project:(extra={})=>readSupabaseSharedProject(token,null,config,{...opts,...extra}),
    file:(reference=ref,auth=null,extra={})=>readSupabaseSharedFile(token,auth,config,reference,{...opts,...extra}),
    route:(payload={token,reference:ref},extra={},headers={})=>handleSupabaseSharedProject(new Request(origin+SHARED_FILE_API_PATH,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(payload)}),config,{...opts,...extra})};
}
test('media is opt-in; emits only canonical reference and protected blob',async()=>{
  assert.equal(await fixture().project({allowMedia:false}),null);
  const x=fixture();assert.equal(await x.file(ref,null,{allowMedia:false}),null);assert.equal(x.counts().reads,0);
  const p=await fixture().project();assert.equal(p.content.pages[0].elements[0].fileUri,ref);assert.equal(p.content.pages[0].notes,'');assert.equal(p.owner_id,undefined);
  const s=fixture(),r=await s.file();assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('set-cookie'),null);
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()),png);assert.deepEqual(s.counts(),{reads:2,files:1,sessions:0,charged:0});
});
test('unreferenced, foreign, malformed and hidden metadata references never reach Storage',async()=>{
  for(const reference of [foreign,orphan,ref+'?token=bad','https://evil.invalid/x']){
    const s=fixture();assert.equal(await s.file(reference),null);assert.equal(s.counts().files,0);
  }
  for(const bad of [{...image,fileUri:foreign},{...image,type:'text'},{...image,src:'https://evil.invalid/x'},
      {...image,file_uri:ref},{...image,nested:{fileUri:ref}},{...image,text:foreign}]){
    const s=fixture({initial:{...row,content:{...doc,pages:[{...doc.pages[0],elements:[bad]}]}}});
    assert.equal(await s.file(),null);assert.equal(s.counts().files,0);
  }
  const s=fixture({initial:{...row,content:{...doc,pages:[{...doc.pages[0],elements:[],notes:ref}]}}});assert.equal(await s.file(),null);assert.equal(s.counts().files,0);
});
test('revocation, replacement and expired share during download discard bytes',async()=>{
  for(const after of [null,{...row,updated_date:'2026-01-02T00:00:00Z'},{...row,share_expires_at:'2000-01-01T00:00:00Z'},{...row,content:{...doc,pages:[{...doc.pages[0],elements:[]}]}}]){
    const s=fixture({after});assert.equal(await s.file(),null);assert.equal(s.counts().files,1);
  }
});
test('restricted recipients require live sessions before and after the bytes',async()=>{
  const initial={...row,share_viewers:[uid]};const denied=fixture({initial});
  assert.equal(await denied.file(),null);assert.equal(denied.counts().files,0);
  assert.equal((await fixture({initial}).file(ref,jwt)).status,200);
  const s=fixture({initial,sessionRevoked:true});assert.equal(await s.file(ref,jwt),null);assert.equal(s.counts().files,1);
  const other=fixture({initial:{...row,share_viewers:[owner]}});assert.equal(await other.file(ref,jwt),null);assert.equal(other.counts().files,0);
});
test('file route charges attempts, rejects disabled and cross-origin requests, returns only validated bytes',async()=>{
  const s=fixture(),r=await s.route();assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');assert.equal(s.counts().charged,1);
  const a=fixture();assert.equal((await a.route({token,reference:ref},{allowMedia:false})).status,404);assert.equal(a.counts().files,0);
  assert.equal((await a.route({token,reference:ref},{rateLimit:()=>false})).status,429);
  assert.equal((await a.route({token,reference:ref},{},{Origin:'https://evil.invalid'})).status,403);
  assert.equal((await a.route({token,reference:ref,extra:true})).status,400);
  assert.equal((await a.route({token,reference:orphan})).status,404);assert.equal(a.counts().files,0);
});
test('failed or spoofed Storage data cannot be delivered',async()=>{
  for(const body of [()=>new Response('not png',{headers:{'Content-Type':'image/png'}}),()=>new Response(png,{headers:{'Content-Type':'image/svg+xml'}}),()=>new Response(null,{status:500})]){
    const s=fixture({body});await assert.rejects(s.file(),e=>e.status===503);
  }
  assert.equal(await fixture({body:()=>new Response(null,{status:404})}).file(),null);
});
