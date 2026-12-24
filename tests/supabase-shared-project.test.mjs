import test from 'node:test';
import assert from 'node:assert/strict';
import {readSupabaseSharedProject} from '../src/lib/supabase-shared-project.server.js';
const uid='12345678-0000-4000-8000-000000000001',sid='12345678-0000-4000-8000-000000000002',other='12345678-0000-4000-8000-000000000003';
const jwt='Bearer header.'+Buffer.from(JSON.stringify({sub:uid,session_id:sid,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.signature';
const token='a'.repeat(36),config={url:'https://syntheticproject.supabase.co',publishableKey:'sb_publishable_'+'x'.repeat(24),secretKey:'sb_secret_'+'z'.repeat(24)};
const doc={settings:{width:800,height:450},styles:[{text:'PRIVATE'}],pages:[{notes:'PRIVATE',layers:[{id:'layer'}],elements:[{id:'element',type:'text',connectSource:'PRIVATE',text:'Fiction'}]}]};
const row={id:'fiction',owner_id:other,title:'Fiction',content:doc,updated_date:'2026-01-01T00:00:00Z',share_mode:'present',share_token:token,share_viewers:[],share_expires_at:null,deleted_at:null};
function fixture(rows=[row],{revoked=false,guest=true,projectAllowed=true,accountAllowed=true,changeAfterRead=false}={}){
 let checks=0,reads=0;const calls=[];
 const fetchImpl=async(url,o)=>{
  calls.push(url);assert.equal(o.cache,'no-store');assert.equal(o.redirect,'error');
  const u=new URL(url);
  if(u.pathname==='/auth/v1/user')return Response.json({id:uid,email:'test@example.com',email_confirmed_at:'2026-01-01T00:00:00Z'});
  assert.equal(o.headers.apikey,config.secretKey);assert.equal(o.headers.Authorization,undefined);
  if(u.pathname.endsWith('/vdcrafts_active_session'))return Response.json(++checks<2||!revoked);
  assert.equal(u.pathname,'/rest/v1/rpc/vdcrafts_read_share');assert.equal(u.search,'');assert.equal(o.method,'POST');assert.deepEqual(JSON.parse(o.body),{p_token:token});return Response.json(changeAfterRead&&++reads>1?[]:rows);
 };
 return {calls,read:(t=token,auth=null)=>readSupabaseSharedProject(t,auth,config,{fetchImpl,allowProject:()=>projectAllowed,allowAccount:()=>accountAllowed,allowGuest:guest})};
}
test('explicit guest policy, strip private notes, style samples and identity fields; copy disabled',async()=>{
 const s=fixture(),result=await s.read();assert.equal(result.title,'Fiction');assert.equal(result.allow_copy,false);assert.equal(result.share_mode,'present');
 const str=JSON.stringify(result);for(const v of ['PRIVATE',uid,other,token,'owner_id','share_viewers'])assert.ok(!str.includes(v));
 assert.equal(await fixture([row],{guest:false}).read(),null);assert.equal(await fixture([row],{projectAllowed:false}).read(),null);
});
test('no share on revoked, expired, malformed, duplicate, non-presentable, missing or mismatched token',async()=>{
 for(const variant of [{...row,deleted_at:'2026-01-01'},{...row,share_expires_at:'2000-01-01T00:00:00Z'},{...row,share_expires_at:'2099-01-01'}, {...row,share_token:'bad'},{...row,share_mode:'edit'},{...row,share_mode:'none'},{...row,share_viewers:['test@example.com']},{...row,share_viewers:null}])assert.equal(await fixture([variant]).read(),null);
 assert.equal(await fixture([]).read(),null);assert.equal(await fixture([row,row]).read(),null);const s=fixture();assert.equal(await s.read('x,y()'),null);assert.equal(s.calls.length,0);
});
test('restricted viewers use verified active UUID, not caller email or supplied IDs',async()=>{
 const restricted={...row,share_viewers:[uid]};assert.equal(await fixture([restricted]).read(),null);assert.ok(await fixture([restricted]).read(token,jwt));
 assert.equal(await fixture([{...restricted,share_viewers:[other]}]).read(token,jwt),null);assert.equal(await fixture([restricted],{revoked:true}).read(token,jwt),null);assert.equal(await fixture([restricted],{accountAllowed:false}).read(token,jwt),null);
});
test('deny private image / malformed content; explicit server policy required',async()=>{
 const media={...doc,pages:[{...doc.pages[0],elements:[{id:'file',type:'image',fileUri:'vdcrafts-file:fiction/anything'}]}]};
 assert.equal(await fixture([{...row,content:media}]).read(),null);assert.equal(await fixture([{...row,content:{}}]).read(),null);
 await assert.rejects(readSupabaseSharedProject(token,null,config),e=>e.status===503);
});

test('deny share revoked during read',async()=>{assert.equal(await fixture([row],{changeAfterRead:true}).read(),null);});
