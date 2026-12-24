import test from 'node:test';
import assert from 'node:assert/strict';
const uid='12345678-0000-4000-8000-000000000001',sid='12345678-0000-4000-8000-000000000002',other='12345678-0000-4000-8000-000000000003';
const jwt='Bearer header.'+Buffer.from(JSON.stringify({sub:uid,session_id:sid,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.signature';
const config={url:'https://syntheticproject.supabase.co',publishableKey:'sb_publishable_'+'x'.repeat(24),secretKey:'sb_secret_'+'z'.repeat(24)};
import {previewAssistant} from '../src/lib/supabase-preview-assistant.server.js';
const data={messages:[{role:'user',content:'private prompt'}],requestId:'12345678-0000-4000-8000-000000000022'};
function fixture(result={reason:'ok',limit:2,remaining:1},allowed=true){
 const calls=[];
 async function fetchImpl(url,o){
  calls.push(url);assert.equal(o.redirect,'error');assert.equal(o.cache,'no-store');
  if(url===config.url+'/auth/v1/user')return Response.json({id:uid,email:'test@example.com',email_confirmed_at:'2026-01-01T00:00:00Z'});
  assert.equal(o.headers.Authorization,undefined);assert.equal(o.headers.apikey,config.secretKey);
  if(url.endsWith('/vdcrafts_active_session'))return Response.json(true);
  assert.equal(url,config.url+'/rest/v1/rpc/vdcrafts_preview_ai_reserve');
  assert.deepEqual(JSON.parse(o.body),{p_user_id:uid,p_session_id:sid,p_request_id:data.requestId});
  return Response.json(result);
 }
 return {calls,run:(input=data,auth=jwt)=>previewAssistant(auth,config,input,{fetchImpl,allowAccount:()=>allowed})};
}
test('synthetic FR/EN only, RPC never receives the conversation',async()=>{
 for(const lang of ['fr','en']){
  const f=fixture(),r=await f.run({...data,lang});assert.equal(r.synthetic,true);assert.equal(r.blocked,null);
  assert.match(r.answer,lang==='fr'?/Réponse de test/:/Test response/);assert.equal(f.calls.length,3);
 }
});
test('refusals never generate or retry',async()=>{
 for(const reason of ['rate','budget','duplicate','user_quota','no_quota']){
  const f=fixture({reason,limit:2,remaining:0});assert.equal((await f.run()).blocked,reason);assert.equal(f.calls.length,3);
 }
});
test('invalid input and unapproved accounts cannot reserve',async()=>{
 const f=fixture();for(const extra of [{userId:uid},{cost:0},{requestId:'bad'},{messages:[]},{messages:[{role:'assistant',content:'x'}]},{lang:'bad'}])
  await assert.rejects(f.run({...data,...extra}),e=>e.status===400);
 assert.equal(f.calls.length,0);await assert.rejects(f.run(data,null),e=>e.status===401);
 const denied=fixture(null,false);await assert.rejects(denied.run(),e=>e.status===403);assert.equal(denied.calls.length,2);
});
test('unverified reservation blocks the response',async()=>{
 for(const value of [null,{reason:'ok',remaining:2,limit:2},{reason:'unknown',remaining:0,limit:2}])
  await assert.rejects(fixture(value).run(),e=>e.status===503);
});
