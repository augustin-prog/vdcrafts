import test from 'node:test';
import assert from 'node:assert/strict';
import {writeOwnedSupabaseShare} from '../src/lib/supabase-share-write.server.js';
const uid='12345678-0000-4000-8000-000000000001',sid='12345678-0000-4000-8000-000000000002',other='12345678-0000-4000-8000-000000000003';
const jwt='Bearer header.'+Buffer.from(JSON.stringify({sub:uid,session_id:sid,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.signature';
const config={url:'https://syntheticproject.supabase.co',publishableKey:'sb_publishable_'+'x'.repeat(24),secretKey:'sb_secret_'+'z'.repeat(24)};
const command={id:'fiction',revision:'2026-01-01T00:00:00.123456Z',mode:'present',viewers:[other],expiresAt:'2099-01-01T00:00:00Z'};
function fixture({account=true,project=true,active=true,status=200,override={}}={}){
  const sent=[];
  const fetchImpl=async(url,o)=>{
    assert.equal(o.redirect,'error');assert.equal(o.cache,'no-store');
    if(url.endsWith('/auth/v1/user'))return Response.json({id:uid,email:'test@example.com',email_confirmed_at:'2026-01-01T00:00:00Z'});
    assert.equal(o.headers.apikey,config.secretKey);assert.equal(o.headers.Authorization,undefined);
    if(url.endsWith('/vdcrafts_active_session'))return Response.json(active);
    assert.equal(url,config.url+'/rest/v1/rpc/vdcrafts_write_share');
    const p=JSON.parse(o.body);sent.push(p);
    return Response.json({id:p.p_project_id,updated_date:'2026-01-01T00:00:00.123457Z',
      share_mode:p.p_mode,share_viewers:p.p_viewers,share_expires_at:p.p_expires_at,
      share_token:p.p_mode==='none'?null:'a'.repeat(64),...override},{status});
  };
  return {sent,call:(c=command,auth=jwt,opts={})=>writeOwnedSupabaseShare(auth,config,c,{fetchImpl,
    allowAccount:s=>s.id===uid&&account,allowProject:(s,id)=>s.id===uid&&id===command.id&&project,...opts})};
}
test('owner/session server-derived; revision preserved; returns only share fields',async()=>{
  const s=fixture({override:{owner_id:uid,secret:'not returned'}}),r=await s.call();
  assert.deepEqual(s.sent,[{p_user_id:uid,p_session_id:sid,p_project_id:'fiction',p_revision:command.revision,
    p_mode:'present',p_viewers:[other],p_expires_at:command.expiresAt}]);
  assert.equal(r.share_token,'a'.repeat(64));assert.equal(r.updated_date,'2026-01-01T00:00:00.123457Z');
  assert.equal(r.owner_id,undefined);assert.equal(r.secret,undefined);
});
test('revocation returns a cleared token',async()=>{
  const r=await fixture().call({...command,mode:'none',viewers:[],expiresAt:null});
  assert.equal(r.share_token,null);assert.deepEqual(r.share_viewers,[]);
});
test('refuses caller overrides, edit, duplicate or unverified identifiers, expired or inconsistent options',async()=>{
  const s=fixture();
  for(const c of [{...command,owner_id:other},{...command,share_token:'forged'},{...command,mode:'edit'},
    {...command,viewers:[other,other]},{...command,viewers:['email@example.com']},{...command,expiresAt:'2000-01-01T00:00:00Z'},
    {...command,mode:'none'},{...command,revision:'bad'}, {...command,id:'foo,bar'}])
    await assert.rejects(s.call(c),e=>e.status===400);
  assert.equal(s.sent.length,0);
});
test('requires live identity and explicit admission before mutation',async()=>{
  for(const [opts,status] of [[{account:false},403],[{project:false},403],[{active:false},401]]){
    const s=fixture(opts);await assert.rejects(s.call(),e=>e.status===status);assert.equal(s.sent.length,0);
  }
  const s=fixture();await assert.rejects(s.call(command,null),e=>e.status===401);
  await assert.rejects(s.call(command,jwt,{allowProject:null}),e=>e.status===503);assert.equal(s.sent.length,0);
});
test('bounded errors and malformed response fail closed',async()=>{
  for(const [status,override,expected] of [[409,{code:'PT409',message:'STALE_REVISION'},409],
    [403,{code:'42501'},403],[401,{code:'PT401'},401],[400,{code:'22023'},400],
    [500,{message:'upstream-secret'},503],[200,{id:'wrong'},503],[200,{share_token:'weak'},503],
    [200,{share_viewers:[]},503],[200,{share_expires_at:null},503]])
    await assert.rejects(fixture({status,override}).call(),e=>e.status===expected&&!e.message.includes('upstream-secret'));
});
