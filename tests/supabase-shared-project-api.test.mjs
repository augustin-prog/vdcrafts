import test from 'node:test';
import assert from 'node:assert/strict';
import {handleSupabaseSharedProject,SHARED_PROJECT_API_PATH} from '../src/lib/supabase-shared-project-api.server.js';

const origin='https://preview.example.com',url=origin+SHARED_PROJECT_API_PATH,token='a'.repeat(36);
const config={url:'https://syntheticproject.supabase.co',publishableKey:'sb_publishable_'+'x'.repeat(24),secretKey:'sb_secret_'+'z'.repeat(24)};
const uid='12345678-0000-4000-8000-000000000001',sid='12345678-0000-4000-8000-000000000002';
const jwt='Bearer header.'+Buffer.from(JSON.stringify({sub:uid,session_id:sid,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.signature';
const row={id:'synthetic',owner_id:'12345678-0000-4000-8000-000000000003',title:'Synthetic',
  content:{settings:{width:800,height:450},pages:[{notes:'private note',elements:[],layers:[]}]},
  updated_date:'2026-01-01T00:00:00Z',share_mode:'view',share_token:token,share_viewers:[],share_expires_at:null,deleted_at:null};
function fixture({rows=[row],rate=true,allowGuest=true,accountAllowed=true,projectAllowed=true,revoked=false}={}){
  let requests=0,charged=0,sessions=0;
  const fetchImpl=async(address,options)=>{
    requests++;
    const path=new URL(address).pathname;
    if(path==='/auth/v1/user')return Response.json({id:uid,email:'test@example.com',email_confirmed_at:'2026-01-01T00:00:00Z'});
    if(path.endsWith('/vdcrafts_active_session'))return Response.json(++sessions===1||!revoked);
    assert.equal(path,'/rest/v1/rpc/vdcrafts_read_share');assert.equal(new URL(address).search,'');assert.deepEqual(JSON.parse(options.body),{p_token:token});
    assert.equal(options.headers.apikey,config.secretKey);
    return Response.json(rows);
  };
  const opts={expectedOrigin:origin,rateLimit:async()=>{charged++;if(rate instanceof Error)throw rate;return rate;},
    allowGuest,allowAccount:()=>accountAllowed,allowProject:()=>projectAllowed,fetchImpl};
  const make=({body=JSON.stringify({token}),headers={},target=url,method='POST',stream=false}={})=>new Request(target,{
    method,headers:{Origin:origin,'Content-Type':'application/json','Sec-Fetch-Site':'same-origin',...headers},
    ...(method==='POST'?{body,...(stream?{duplex:'half'}:{})}:{})
  });
  const call=(req=make(),overrides={})=>handleSupabaseSharedProject(req,config,{...opts,...overrides});
  return {call,make,counts:()=>({requests,charged})};
}
test('guest share is private/no-store, no reference or private notes',async()=>{
  const s=fixture(),r=await s.call();
  assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
  assert.equal(r.headers.get('referrer-policy'),'no-referrer');
  assert.equal(r.headers.get('access-control-allow-origin'),null);
  const body=await r.json();assert.equal(body.title,'Synthetic');assert.equal(body.allow_copy,false);
  assert.ok(!JSON.stringify(body).includes(token));assert.ok(!JSON.stringify(body).includes('private note'));
  assert.deepEqual(s.counts(),{requests:2,charged:1});
});
test('refuses missing, failing or exhausted limiter before upstream request',async()=>{
  for(const [rate,status] of [[false,429],[null,503],[new Error('secret failure'),503]]){
    const s=fixture({rate}),r=await s.call();assert.equal(r.status,status);
    assert.equal(s.counts().requests,0);assert.ok(!(await r.text()).includes('secret failure'));
  }
  const s=fixture();assert.equal((await s.call(s.make(),{rateLimit:null})).status,503);
  assert.deepEqual(s.counts(),{requests:0,charged:0});
});
test('fixed POST endpoint, exact trusted origin, no URL token or CORS',async()=>{
  const s=fixture();
  for(const [opts,status] of [[{method:'GET'},405],[{target:url+'?token='+token},404],
    [{target:'https://other.example.com'+SHARED_PROJECT_API_PATH},404],
    [{headers:{Origin:'https://evil.example.com'}},403],
    [{headers:{'Sec-Fetch-Site':'cross-site'}},403]])assert.equal((await s.call(s.make(opts))).status,status);
  assert.deepEqual(s.counts(),{requests:0,charged:0});
});
test('bounds streamed bytes and rejects malformed, extra fields or wrong media type',async()=>{
  const s=fixture(),stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(180));c.enqueue(new Uint8Array(180));c.close();}});
  for(const body of ['{',JSON.stringify({token,owner_id:uid}),JSON.stringify({token:'bad'}),'x'.repeat(300)])
    assert.equal((await s.call(s.make({body}))).status,400);
  assert.equal((await s.call(s.make({body:stream,stream:true}))).status,400);
  assert.equal((await s.call(s.make({headers:{'Content-Type':'text/plain'}}))).status,415);
  assert.deepEqual(s.counts(),{requests:0,charged:6});
});
test('uniform denial for unknown, guest disabled and malformed authorization',async()=>{
  for(const s of [fixture({rows:[]}),fixture({allowGuest:false}),fixture({projectAllowed:false})]){
    const r=await s.call();assert.equal(r.status,404);assert.deepEqual(await r.json(),{code:'NOT_FOUND'});
    assert.match(r.headers.get('cache-control'),/no-store/);
  }
  const s=fixture();assert.equal((await s.call(s.make({headers:{Authorization:'invalid'}}))).status,404);
  assert.equal(s.counts().requests,0);
});
test('restricted share requires verified active allowed account, no guest fallback',async()=>{
  const restriction={...row,share_viewers:[uid]};
  const s=fixture({rows:[restriction]});
  assert.equal((await s.call()).status,404);
  assert.equal((await s.call(s.make({headers:{Authorization:jwt}}))).status,200);
  for(const opts of [{accountAllowed:false},{revoked:true}]){
    const denied=fixture({rows:[restriction],...opts});
    assert.equal((await denied.call(denied.make({headers:{Authorization:jwt}}))).status,404);
  }
});
