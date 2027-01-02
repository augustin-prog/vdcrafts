import test from 'node:test';
import assert from 'node:assert/strict';
import {sharePreview,SHARE_PREVIEW_PREFIX,allowSyntheticShareCommand,allowSyntheticShareProject} from '../preproduction/cloudflare-check/share-preview.mjs';
import {SHARE_WRITE_API_PATH,SHARE_STATUS_API_PATH} from '../src/lib/supabase-share-write-api.server.js';
import {SHARED_PROJECT_API_PATH} from '../src/lib/supabase-shared-project-api.server.js';
const origin='https://vdcrafts-preproduction-check.synthetic.workers.dev',a='196b6c0f-5554-4385-aa13-0a89d3641ffa',b='828b2856-d98a-4ccc-adc3-186fe8d1f1f5',pid='12345678-0000-4000-8000-000000000003',sid='12345678-0000-4000-8000-000000000002',token='a'.repeat(64),revision='2026-01-01T00:00:00.123456Z';
const pub={url:'https://rxfioomvggnjixyezfrp.supabase.co',key:'sb_publishable_'+'x'.repeat(24)};
const bearer=id=>'Bearer header.'+Buffer.from(JSON.stringify({sub:id,session_id:sid,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.signature';
const initial={id:pid,owner_id:a,title:SHARE_PREVIEW_PREFIX+'Fiction',content:{settings:{width:800,height:450},pages:[{elements:[],layers:[]}]},share_mode:'none',share_token:null,share_viewers:[],share_expires_at:null,deleted_at:null,updated_date:revision};
const cmd={id:pid,revision,mode:'view',viewers:[b],expiresAt:null};
function fixture({enabled=true,limit=true,project=initial}={}){
 let row=structuredClone(project),writes=0,reads=0,checks=0;
 const env={SHARE_PREVIEW_ENABLED:enabled?'true':'false',SHARE_PREVIEW_ORIGIN:origin,SHARE_PREVIEW_RATE_SECRET:'x'.repeat(40),
   SUPABASE_SECRET_KEY:'sb_secret_'+'z'.repeat(24),SHARE_CLIENT_LIMIT:{limit:async({key})=>{assert.match(key,/^shared-read-[a-f0-9]{64}$/);checks++;return {success:limit};}},SHARE_LOCATION_LIMIT:{limit:async()=>({success:limit})}};
 let user=a;
 const fetchImpl=async(url,o)=>{
   const u=new URL(url);assert.equal(u.origin,pub.url);assert.equal(o.redirect,'error');
   if(u.pathname==='/auth/v1/user')return Response.json({id:user,email:user===a?'test-a@example.com':'test-b@example.com',email_confirmed_at:'2026-01-01T00:00:00Z'});
   assert.equal(o.headers.apikey,env.SUPABASE_SECRET_KEY);assert.equal(o.headers.Authorization,undefined);
   if(u.pathname.endsWith('/vdcrafts_active_session'))return Response.json(true);
   if(u.pathname.endsWith('/profiles'))return Response.json([{id:user,role:'user',full_name:null}]);
   if(u.pathname.endsWith('/projects'))return Response.json(row.owner_id===user?[row]:[]);
   if(u.pathname.endsWith('/vdcrafts_read_share')){reads++;return Response.json(row.share_token===JSON.parse(o.body).p_token?[row]:[]);}
   if(u.pathname.endsWith('/vdcrafts_write_share')){
     writes++;const p=JSON.parse(o.body);assert.equal(p.p_user_id,a);assert.equal(p.p_session_id,sid);
     if(p.p_revision!==row.updated_date)return Response.json({code:'PT409',message:'STALE_REVISION'},{status:409});
     row={...row,share_mode:p.p_mode,share_viewers:p.p_viewers,share_token:p.p_mode==='none'?null:token,updated_date:'2026-01-01T00:00:00.123457Z'};
     return Response.json(row);
   }
   throw Error('unexpected upstream');
 };
 const call=(path,payload,who=a,opts={})=>{
   user=who;
   const request=new Request(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1',...(who?{Authorization:bearer(who)}:{}),...opts.headers},body:JSON.stringify(payload)});
   if(opts.cf!==false)Object.defineProperty(request,'cf',{value:{colo:'TEST'}});
   return sharePreview(request,{...env,...opts.env},pub,fetchImpl);
 };
 return {call,counts:()=>({writes,reads,checks})};
}
test('disabled deployment, untrusted origin metadata or missing rate binding fails closed',async()=>{
 const s=fixture({enabled:false});assert.equal((await s.call(SHARE_WRITE_API_PATH,cmd)).status,503);assert.equal(s.counts().writes,0);
 const t=fixture();assert.equal((await t.call(SHARE_WRITE_API_PATH,cmd,a,{cf:false})).status,503);
 assert.equal((await t.call(SHARE_WRITE_API_PATH,cmd,a,{env:{SHARE_CLIENT_LIMIT:null}})).status,503);
 assert.equal((await t.call(SHARE_WRITE_API_PATH,cmd,a,{headers:{Origin:'https://evil.example'}})).status,403);
 assert.equal(t.counts().writes,0);
});
test('synthetic owner can share only designated project with the other synthetic account, then revoke',async()=>{
 const s=fixture();const create=await s.call(SHARE_WRITE_API_PATH,cmd);assert.equal(create.status,200);const share=await create.json();
 assert.equal(share.share_token,token);assert.equal((await s.call(SHARED_PROJECT_API_PATH,{token},null)).status,404);
 assert.equal((await s.call(SHARED_PROJECT_API_PATH,{token},a)).status,404);
 assert.equal((await s.call(SHARED_PROJECT_API_PATH,{token},b)).status,200);
 assert.equal((await s.call(SHARE_WRITE_API_PATH,{...cmd,revision:share.updated_date,mode:'none',viewers:[]},b)).status,403);
 assert.equal((await s.call(SHARE_WRITE_API_PATH,{...cmd,mode:'none',viewers:[]})).status,409);
 assert.equal((await s.call(SHARE_WRITE_API_PATH,{...cmd,revision:share.updated_date,mode:'none',viewers:[]})).status,200);
 assert.equal((await s.call(SHARED_PROJECT_API_PATH,{token},b)).status,404);
});
test('outside scope, anonymous write, unknown recipient, unrestricted share or exhausted guard cannot mutate',async()=>{
 const s=fixture({project:{...initial,title:'Real project'}});assert.equal((await s.call(SHARE_WRITE_API_PATH,cmd)).status,403);assert.equal(s.counts().writes,0);
 const t=fixture();assert.equal((await t.call(SHARE_WRITE_API_PATH,cmd,null)).status,401);
 for(const viewers of [[],[pid]])assert.equal((await t.call(SHARE_WRITE_API_PATH,{...cmd,viewers})).status,403);
 assert.equal(t.counts().writes,0);
 assert.equal((await fixture({limit:false}).call(SHARE_WRITE_API_PATH,cmd)).status,429);
 assert.equal(allowSyntheticShareProject({...initial,deleted_at:revision}),false);
 assert.equal(allowSyntheticShareCommand({...cmd,mode:'edit'}),false);
});

test('lost response recovery uses owner status only; no token or revision leaks to recipient',async()=>{
 const s=fixture();assert.equal((await s.call(SHARE_WRITE_API_PATH,cmd)).status,200);
 const r=await s.call(SHARE_STATUS_API_PATH,{id:pid});assert.equal(r.status,200);
 assert.equal((await r.json()).share_token,token);
 assert.equal((await s.call(SHARE_STATUS_API_PATH,{id:pid},b)).status,403);
 assert.equal((await s.call(SHARE_STATUS_API_PATH,{id:pid},null)).status,401);
 assert.equal((await s.call(SHARE_STATUS_API_PATH,{id:pid,extra:1})).status,400);
 assert.equal(s.counts().writes,1);
});
test('diagnostic page and script remain gated, no-store and secret-free',async()=>{
 const env={SHARE_PREVIEW_ENABLED:'true',SHARE_PREVIEW_ORIGIN:origin,SHARE_PREVIEW_RATE_SECRET:'secret'.repeat(8),SUPABASE_SECRET_KEY:'sb_secret_'+'z'.repeat(24),SHARE_CLIENT_LIMIT:{limit:async()=>({success:true})},SHARE_LOCATION_LIMIT:{limit:async()=>({success:true})}};
 const req=new Request(origin+'/share-preview/');
 assert.equal((await sharePreview(req,{...env,SHARE_PREVIEW_ENABLED:'false'},pub)).status,503);
 const page=await sharePreview(req,env,pub);assert.equal(page.status,200);assert.equal(page.headers.get('cache-control'),'no-store');assert.equal(page.headers.get('x-robots-tag'),'noindex, nofollow');
 assert.match(await page.text(),/Test de partage privé/);
 const script=await sharePreview(new Request(origin+'/share-preview/check.js'),env,pub);
 const src=await script.text();assert.doesNotThrow(()=>new Function(src));assert.ok(!src.includes(env.SHARE_PREVIEW_RATE_SECRET)&&!src.includes(env.SUPABASE_SECRET_KEY));
 assert.ok(!src.includes('localStorage')&&!src.includes('sessionStorage'));
});

test('lost creation response never revokes an unconfirmed link',async()=>{
 const {SHARE_SCRIPT}=await import('../preproduction/cloudflare-check/share-preview-page.mjs');
 const nodes={project:{value:pid},a:{value:'fake'},b:{value:'fake'}};
 const document={getElementById:id=>nodes[id]??={addEventListener(){}}};
 let writes=0,reads=0;
 const fetch=async(path,options)=>{
   if(path==='/config')return Response.json(pub);
   if(path.includes('/token?'))return Response.json({user:{email:JSON.parse(options.body).email},access_token:'test'});
   if(path.endsWith('/share-status'))return Response.json(++reads===1?{share_mode:'none',updated_date:revision}:
     {share_mode:'view',share_token:token,share_viewers:[b],updated_date:revision});
   if(path.endsWith('/share-write')){writes++;throw Error('offline');}
   return new Response();
 };
 await new Function('document','fetch',SHARE_SCRIPT+'\nreturn execute();')(document,fetch);
 assert.equal(reads,2);assert.equal(writes,1);
 assert.match(nodes.result.textContent,/Nettoyage non confirmé/);
});
