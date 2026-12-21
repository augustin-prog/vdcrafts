/* global Request, Response, URL */
import test from "node:test";
import assert from "node:assert/strict";
import {serveSupabaseProjectApi,PROJECT_API_PATH} from "../src/lib/supabase-project-api.server.js";
import {createSupabaseProjectClient} from "../src/lib/supabase-project-client.js";
import {previewAccount,previewScope} from "../preproduction/cloudflare-check/editor-preview.mjs";
const owner="196b6c0f-5554-4385-aa13-0a89d3641ffa",id="c3dcd992-7748-46ae-b1a3-4ccc1acdeafc",sid="aaaaaaaa-1111-2222-3333-444444444444";
const config={url:"https://preview.supabase.co",publishableKey:"sb_publishable_"+"X".repeat(24),secretKey:"sb_secret_"+"X".repeat(24)};
const token="header."+Buffer.from(JSON.stringify({sub:owner,session_id:sid,role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".signature";
const origin="https://preview.example";
const shape={type:"shape",id:"shape-a",x:0,y:0,w:50,h:30,style:{fill:"#eee"},layerId:"old-layer",interactions:[{action:"old"}],animations:[{type:"old"}]};
function fixture({scope=previewScope,active=true,revoke=false,quota=false}={}){
  const calls=[];let item,checks=0;
  const fetchImpl=async(url,o)=>{
    const u=new URL(url);assert.equal(u.origin,config.url);
    if(u.pathname==="/auth/v1/user")return Response.json({id:owner,email:"test-a@example.com",email_confirmed_at:"2026-01-01T00:00:00Z"});
    assert.equal(o.headers.apikey,config.secretKey);assert.equal(o.headers.Authorization,undefined);assert.equal(o.redirect,"error");
    if(u.pathname.endsWith("/vdcrafts_active_session"))return Response.json(active&&(!revoke||checks++===0));
    assert.ok(u.pathname.endsWith("/vdcrafts_preview_library"));
    const p=JSON.parse(o.body);calls.push(p);
    assert.equal(p.p_user_id,owner);assert.equal(p.p_session_id,sid);
    switch(p.p_action){
      case "save":
        if(quota)return Response.json({code:"42501",message:"LIBRARY_QUOTA"},{status:403});
        item={id,title:p.p_title,objectCount:p.p_content.elements.length,content:p.p_content};return Response.json(true);
      case "list":return Response.json(item?[{id,title:item.title,objectCount:item.objectCount}]:[]);
      case "read":case "delete":
        if(!item||p.p_id!==id)return Response.json({code:"42501",message:"FORBIDDEN"},{status:403});
        if(p.p_action==="read")return Response.json(item.content);
        item=null;return Response.json(true);
      default:throw Error("Unexpected action");
    }
  };
  const server=req=>serveSupabaseProjectApi(req,config,{fetchImpl,scope,allowAccount:previewAccount});
  const api=createSupabaseProjectClient({getAccessToken:()=>token,fetchImpl:(path,o)=>server(new Request(origin+path,o))});
  return {api,calls,server};
}
test("owner-scoped library save, list metadata, read cleaned snapshot and delete",async()=>{
  const {api,calls}=fixture();
  assert.deepEqual(await api.library({action:"list"}),[]);
  assert.equal(await api.library({action:"save",title:" My shape ",elements:[shape]}),true);
  assert.deepEqual(await api.library({action:"list"}),[{id,title:"My shape",objectCount:1}]);
  const data=await api.library({action:"read",id});
  assert.equal(data.elements[0].layerId,undefined);
  assert.deepEqual(data.elements[0].interactions,[]);
  assert.deepEqual(data.elements[0].animations,[]);
  assert.equal(calls[1].p_content.elements[0].id,"shape-a");
  await assert.rejects(api.library({action:"read",id:"c3dcd992-7748-46ae-b1a3-4ccc1acdeafd"}),e=>e.status===403);
  assert.equal(await api.library({action:"delete",id}),true);
  assert.deepEqual(await api.library({action:"list"}),[]);
});
test("reject file references, owner spoofing, large snapshot, unsupported actions before RPC",async()=>{
  const {api,calls}=fixture();
  for(const cmd of [
    {action:"save",title:"x",elements:[{...shape,fileUri:"vdcrafts-file:foreign/a.png"}]},
    {action:"save",title:"x",elements:[{...shape,type:"image"}]},
    {action:"save",title:"x",elements:[{...shape,text:"x".repeat(100001)}]},
    {action:"save",title:"x",elements:[],owner_id:"other"},
    {action:"read",id:"../other"},{action:"list",owner_id:"other"},{action:"purge"},
  ])await assert.rejects(api.library(cmd),e=>e.status===400);
  assert.equal(calls.length,0);
});
test("preview feature gate and active session are required; revoked response withheld",async()=>{
  for(const [opts,status,calls] of [[{scope:{...previewScope,allowsLibrary:false}},403,0],[{active:false},401,0],[{revoke:true},401,1]]){
    const s=fixture(opts);
    await assert.rejects(s.api.library({action:"list"}),e=>e.status===status);
    assert.equal(s.calls.length,calls);
  }
});
test("quota failure is reported without exposing service details",async()=>{
  const s=fixture({quota:true});
  await assert.rejects(s.api.library({action:"save",title:"x",elements:[shape]}),e=>e.status===403&&e.code==="LIBRARY_QUOTA");
});
