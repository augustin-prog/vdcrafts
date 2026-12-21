import {test} from "node:test";
import assert from "node:assert/strict";
import {serveSupabaseProjectApi,PROJECT_API_PATH} from "../src/lib/supabase-project-api.server.js";
import {createSupabaseProjectClient,createSupabaseEditorSaveSession} from "../src/lib/supabase-project-client.js";

const origin="https://test-worker.example", config={url:"https://preview.supabase.co",publishableKey:"sb_publishable_"+"a".repeat(24),secretKey:"sb_secret_"+"s".repeat(24)};
const ids=["12345678-0000-4000-8000-000000000001","12345678-0000-4000-8000-000000000002"];
const session="12345678-0000-4000-8000-000000000003";
const auth="h."+Buffer.from(JSON.stringify({sub:ids[0],session_id:session,role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".s";
const r0="2026-12-21T00:00:00.000001+00:00",r1="2026-12-21T00:00:00.000002+00:00",r2="2026-12-21T00:00:00.000003+00:00";
const project={id:"owned",owner_id:ids[0],title:"Original",content:{pages:[{}]},page_count:1,deleted_at:null,updated_date:r0};
const ref="vdcrafts-file:owned/12345678-0000-4000-8000-000000000004.png";
function req(body,{headers={},method="POST",path=PROJECT_API_PATH,raw}={}){
  return new Request(origin+path,{method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth,Origin:origin,...headers},body:method==="POST"?raw??JSON.stringify(body):undefined});
}
const envelope=(action,input={})=>({action,input});
function mock({active=true,revokeAfterRead=false}={}){
  let row=structuredClone(project), checks=0;
  const calls=[];
  const fetch=async(url,o)=>{
    const u=new URL(url); calls.push({path:u.pathname,method:o.method,body:o.body,params:u.searchParams});
    assert.equal(u.origin,config.url);assert.equal(o.redirect,"error");assert.equal(o.cache,"no-store");
    if(u.pathname==="/auth/v1/user"){
      assert.equal(o.headers.apikey,config.publishableKey);assert.equal(o.headers.Authorization,"Bearer "+auth);
      return Response.json({id:ids[0],email:"test-a@example.com",email_confirmed_at:"2026-01-01T00:00:00Z"});
    }
    assert.equal(o.headers.apikey,config.secretKey);assert.equal(o.headers.Authorization,undefined);
    if(u.pathname==="/rest/v1/rpc/vdcrafts_active_session"){
      assert.deepEqual(JSON.parse(o.body),{p_session_id:session,p_user_id:ids[0]});
      return Response.json(active&&(!revokeAfterRead||checks++===0));
    }
    if(u.pathname==="/rest/v1/profiles")return Response.json([{id:ids[0],role:"user",full_name:null}]);
    if(u.pathname==="/rest/v1/projects"){
      assert.equal(u.searchParams.get("owner_id"),"eq."+ids[0]);
      const p=u.searchParams.get("id");if(p&&p!=="eq.owned")return Response.json([]);
      return Response.json([row]);
    }
    if(u.pathname==="/rest/v1/rpc/vdcrafts_write_project"){
      const p=JSON.parse(o.body);assert.equal(p.p_user_id,ids[0]);assert.equal(p.p_session_id,session);
      if(p.p_project_id!=="owned")return Response.json({code:"42501",message:"FORBIDDEN"},{status:403});
      if(p.p_revision!==row.updated_date)return Response.json({code:"PT409",message:"STALE_REVISION"},{status:409});
      row={...row,updated_date:r1,content:JSON.parse(p.p_content_json)};
      return Response.json({id:row.id,updated_date:row.updated_date,page_count:1});
    }
    if(u.pathname==="/storage/v1/object/authenticated/project-files/projects/owned/12345678-0000-4000-8000-000000000004.png"){
      const bytes=Uint8Array.of(137,80,78,71,13,10,26,10,1,2);
      return new Response(bytes,{headers:{"Content-Type":"image/png","Content-Length":String(bytes.length)}});
    }
    throw Error("Unexpected request");
  };
  return {fetch,calls};
}
const allowAccount=s=>s.id===ids[0];
function handler(s,request,gate=allowAccount){return serveSupabaseProjectApi(request,config,{fetchImpl:s.fetch,allowAccount:gate});}
function client(s){return createSupabaseProjectClient({getAccessToken:async()=>auth,fetchImpl:(path,o)=>{
  assert.equal(path,PROJECT_API_PATH);assert.equal(o.credentials,"omit");assert.equal(o.redirect,"error");assert.equal(o.referrerPolicy,"no-referrer");
  return handler(s,new Request(origin+path,o));
}});}
test("HTTP boundary denies visitor, cross-origin, other path, wrong method and oversized body before upstream access",async()=>{
  const s=mock();for(const [request,status] of [
    [req(envelope("list"),{headers:{Authorization:""}}),401],
    [req(envelope("list"),{headers:{Origin:"https://foreign.example"}}),403],
    [req(envelope("list"),{headers:{"Sec-Fetch-Site":"cross-site"}}),403],
    [req(envelope("list"),{path:PROJECT_API_PATH+"?x=1"}),404],
    [req(envelope("list"),{method:"GET"}),405],
    [req(envelope("list"),{headers:{"Content-Length":"10050001"}}),413],
    [req(envelope("list"),{headers:{"Content-Encoding":"gzip"}}),400],
    [req(envelope("list"),{headers:{"Content-Type":"text/plain"}}),400],
    [req(envelope("list",{owner_id:ids[1]})),400],
    [req(envelope("list",{limit:101})),400],
    [req(envelope("get",{id:"../other"})),400],
    [req({action:"list",input:{},endpoint:"https://foreign.example"}),400],
    [req(envelope("rpc",{})),400],
    [req(null,{raw:"{"}),400]
  ]){
    const res=await handler(s,request);
    assert.equal(res.status,status,await res.text());assert.match(res.headers.get("cache-control"),/no-store/);
    assert.equal(res.headers.get("access-control-allow-origin"),null);
  }
  assert.equal(s.calls.length,0);
});
test("account admission and session checks are fail-closed, even if revoked during read",async()=>{
  const s=mock();assert.equal((await handler(s,req(envelope("list")),()=>false)).status,403);
  assert.ok(!s.calls.some(c=>c.path.endsWith("/projects")));
  const inactive=mock({active:false});assert.equal((await handler(inactive,req(envelope("list")))).status,401);
  const mid=mock({revokeAfterRead:true});const r=await handler(mid,req(envelope("get",{id:"owned"})));
  assert.equal(r.status,401);assert.deepEqual(await r.json(),{code:"UNAUTHORIZED"});
  assert.ok(mid.calls.some(c=>c.path.endsWith("/projects")));
  assert.equal((await serveSupabaseProjectApi(req(envelope("list")),config,{fetchImpl:s.fetch})).status,503);
});
test("same-origin browser client performs owner-scoped get/list, real adapter save and private raster read",async()=>{
  const s=mock(),api=client(s);
  const own=await api.get("owned");assert.equal(own.content.pages.length,1);
  const list=await api.list();assert.equal(list.length,1);assert.equal(list[0].content,undefined);
  await assert.rejects(api.get("foreign"),e=>e.status===403);
  const editor=createSupabaseEditorSaveSession(api,own);
  const saved=await editor.save({title:"Changed",content:{pages:[{}]},page_count:5000});
  assert.equal(saved.updated_date,r1);assert.equal(editor.revision,r1);
  const rpc=s.calls.find(c=>c.path.endsWith("/vdcrafts_write_project"));
  assert.equal(Object.hasOwn(JSON.parse(rpc.body),"page_count"),false);
  const blob=await api.file("owned",ref);assert.equal(blob.type,"image/png");assert.equal(blob.size,10);
  await assert.rejects(api.file("other",ref),e=>e.status===400);
  await assert.rejects(api.write({action:"save",id:"foreign",revision:r0,content:{}}),e=>e.status===403);
  await assert.rejects(api.write({action:"save",id:"owned",revision:r0,content:{}}),e=>e.status===409&&e.code==="STALE_REVISION");
});
test("client never transmits without token or follows redirect; upstream error text is not surfaced",async()=>{
  const a=createSupabaseProjectClient({getAccessToken:async()=>null,fetchImpl:()=>{throw Error("must not fetch");}});
  await assert.rejects(a.get("x"),e=>e.status===401);
  const b=createSupabaseProjectClient({getAccessToken:async()=>auth,fetchImpl:async(path,o)=>{
    assert.equal(path,PROJECT_API_PATH);assert.equal(o.redirect,"error");
    return Response.json({code:"sb_secret_private",message:"do not expose"},{status:503});
  }});
  await assert.rejects(b.get("x"),e=>e.status===503&&!e.message.includes("private")&&!e.message.includes("expose"));
});
test("serialized editor saves preserve full microseconds and snapshot, conflict never replays automatically",async()=>{
  let resolveFirst;const calls=[];
  const api={write:async command=>{
    calls.push(command);
    if(calls.length===1){await new Promise(r=>resolveFirst=r);return {id:"owned",updated_date:r1};}
    if(calls.length===2)return {id:"owned",updated_date:r2};
    throw Object.assign(Error("stale"),{status:409,code:"STALE_REVISION"});
  }};
  const editor=createSupabaseEditorSaveSession(api,project);
  const patch={title:"first",content:{pages:[{name:"first"}]}};
  const p1=editor.save(patch),p2=editor.save({content:{pages:[{name:"second"}]}});
  patch.content.pages[0].name="mutated later";
  await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);assert.equal(calls[0].revision,r0);assert.equal(calls[0].content.pages[0].name,"first");
  resolveFirst();await Promise.all([p1,p2]);assert.equal(calls[1].revision,r1);assert.equal(editor.revision,r2);
  await assert.rejects(editor.save({content:{pages:[]}}),e=>e.code==="STALE_REVISION");
  await assert.rejects(editor.save({content:{pages:[{}]}}),e=>e.code==="STALE_REVISION");
  assert.equal(calls.length,3);assert.equal(editor.revision,r2);
});
test("a failed ambiguous save retains original revision, never silently overwrites",async()=>{
  const calls=[];
  const editor=createSupabaseEditorSaveSession({write:async c=>{calls.push(c);throw Object.assign(Error("unavailable"),{status:503});}},project);
  for(let i=0;i<2;i++)await assert.rejects(editor.save({content:{pages:[{}]}}),e=>e.status===503);
  assert.deepEqual(calls.map(c=>c.revision),[r0,r0]);
});

test("preview scope denies existing non-preview reads, writes and files before RPC or Storage",async()=>{
  const s=mock(),scope={allowsProject:()=>false,allowsCommand:()=>true};
  const run=(action,input)=>serveSupabaseProjectApi(req(envelope(action,input)),config,{fetchImpl:s.fetch,allowAccount,scope});
  assert.deepEqual(await (await run("list",{})).json(),{data:[]});
  assert.equal((await run("get",{id:"owned"})).status,403);
  assert.equal((await run("file",{id:"owned",reference:ref})).status,403);
  assert.equal((await run("write",{action:"save",id:"owned",revision:r0,metadata:{title:"Changed"},content:{pages:[{}]}})).status,403);
  assert.ok(!s.calls.some(c=>c.path.endsWith("/vdcrafts_write_project")||c.path.startsWith("/storage/")));
});
test("optional preview scope honors the same exact transaction revision",async()=>{
  const s=mock(),scope={allowsProject:p=>p.id==="owned",allowsCommand:c=>c.action==="save"};
  const run=input=>serveSupabaseProjectApi(req(envelope("write",input)),config,{fetchImpl:s.fetch,allowAccount,scope});
  assert.equal((await run({action:"save",id:"owned",revision:r1,content:{pages:[{}]}})).status,409);
  assert.ok(!s.calls.some(c=>c.path.endsWith("/vdcrafts_write_project")));
  assert.equal((await run({action:"save",id:"owned",revision:r0,content:{pages:[{}]}})).status,200);
});
