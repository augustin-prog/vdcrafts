/* global URL, Request, Response, Blob, Headers, crypto */
import test from "node:test";
import assert from "node:assert/strict";
import {rasterDimensions} from "../src/lib/supabase-project-upload.server.js";
import {PROJECT_API_PATH,serveSupabaseProjectApi} from "../src/lib/supabase-project-api.server.js";
import {createSupabaseProjectClient} from "../src/lib/supabase-project-client.js";
import {previewAccount,previewScope} from "../preproduction/cloudflare-check/editor-preview.mjs";
const owner="196b6c0f-5554-4385-aa13-0a89d3641ffa",foreign="828b2856-d98a-4ccc-adc3-186fe8d1f1f5";
const id="c3dcd992-7748-46ae-b1a3-4ccc1acdeafc",other="c3dcd992-7748-46ae-b1a3-4ccc1acdeafd",sid="aaaaaaaa-1111-2222-3333-444444444444";
const config={url:"https://preview.supabase.co",publishableKey:"sb_publishable_"+"X".repeat(24),secretKey:"sb_secret_"+"X".repeat(24)};
const token="header."+Buffer.from(JSON.stringify({sub:owner,session_id:sid,role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".signature";
const origin="https://preview.example";
const fixtures=Object.fromEntries([
  ["image/png","iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAIAAADkharWAAAAF0lEQVR4nGOUq3nAQApgIkn1qIYRpAEAfosBkomfPOkAAAAASUVORK5CYII="],
  ["image/jpeg","/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAMABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDKooor7s+OP//Z"],
  ["image/webp","UklGRjwAAABXRUJQVlA4IDAAAAAwAgCdASoQAAwAAUAmJaACdLoB+AH4AAShAAD+645f/YOmDLn+K9/6nBg58/H+AAA="]
].map(([mime,b64])=>[mime,Uint8Array.from(Buffer.from(b64,"base64"))]));
const png=fixtures["image/png"],project={id,owner_id:owner,title:"[PRÉPROD] Image",share_mode:"none",deleted_at:null};
function fixture({revokedAt=Infinity,quota=false,failStorage=false,row=project}={}){
  const calls=[],objects=new Map();let sessions=0,reserve;
  const fetchImpl=async(url,o)=>{
    const u=new URL(url);assert.equal(u.origin,config.url);assert.equal(o.redirect,"error");assert.equal(o.cache,"no-store");
    calls.push(u.pathname);
    if(u.pathname==="/auth/v1/user")return Response.json({id:owner,email:"test-a@example.com",email_confirmed_at:"2026-01-01T00:00:00Z"});
    assert.equal(o.headers.apikey,config.secretKey);assert.equal(o.headers.Authorization,undefined);
    if(u.pathname.endsWith("/vdcrafts_active_session"))return Response.json(++sessions<revokedAt);
    if(u.pathname.endsWith("/profiles"))return Response.json([{id:owner,role:"user",full_name:null}]);
    if(u.pathname.endsWith("/projects"))return Response.json(u.searchParams.get("id")==="eq."+id&&u.searchParams.get("owner_id")==="eq."+owner?[row]:[]);
    if(u.pathname.endsWith("/vdcrafts_reserve_preview_file")){
      reserve=JSON.parse(o.body);assert.equal(reserve.p_user_id,owner);assert.equal(reserve.p_session_id,sid);assert.equal(reserve.p_project_id,id);
      if(quota)return Response.json({code:"42501",message:"STORAGE_QUOTA"},{status:403});
      return Response.json(true);
    }
    const prefix="/storage/v1/object/";
    if(u.pathname.startsWith(prefix+"project-files/projects/")){
      assert.equal(o.method,"POST");assert.equal(o.headers["x-upsert"],"false");
      assert.equal(u.pathname,prefix+"project-files/projects/"+id+"/"+reserve.p_file_id);
      assert.equal(o.body.length,reserve.p_bytes);
      if(failStorage)return Response.json({secret:"not exposed"},{status:500});
      objects.set(u.pathname.slice(prefix.length),{bytes:o.body,mime:o.headers["Content-Type"]});
      return Response.json({Key:"ignored"});
    }
    if(u.pathname.startsWith(prefix+"authenticated/")){
      const file=objects.get(u.pathname.slice((prefix+"authenticated/").length));
      return file?new Response(file.bytes,{headers:{"Content-Type":file.mime}}):new Response("",{status:404});
    }
    throw Error("Unexpected route "+u.pathname);
  };
  const serve=(req,scope=previewScope,allowAccount=previewAccount)=>serveSupabaseProjectApi(req,config,{fetchImpl,scope,allowAccount});
  const api=createSupabaseProjectClient({getAccessToken:()=>token,fetchImpl:(path,o)=>serve(new Request(origin+path,o))});
  return {calls,objects,serve,api};
}
function request({bytes=png,mime="image/png",projectId=id,headers={}}={}){
  return new Request(origin+PROJECT_API_PATH,{method:"POST",headers:{Authorization:"Bearer "+token,Origin:origin,"Content-Type":mime,"X-VDCrafts-Project-Id":projectId,...headers},body:bytes});
}
const hasReservation=s=>s.calls.some(p=>p.endsWith("/vdcrafts_reserve_preview_file"));
const hasStorage=s=>s.calls.some(p=>p.startsWith("/storage/"));

test("three actual raster formats and dimensions; malformed, spoofed, oversized raster headers denied",()=>{
  for(const [mime,bytes] of Object.entries(fixtures)){
    assert.deepEqual(rasterDimensions(bytes,mime),{width:16,height:12},mime);
    assert.equal(rasterDimensions(bytes.slice(0,12),mime),null);
  }
  assert.equal(rasterDimensions(png,"image/jpeg"),null);
  const large=png.slice();new DataView(large.buffer).setUint32(16,100000);
  assert.equal(rasterDimensions(large,"image/png"),null);
});
test("same-origin browser upload, opaque scoped reference, exact byte roundtrip without signed URL",async()=>{
  for(const [mime,bytes] of Object.entries(fixtures)){
    const s=fixture(),{file_uri}=await s.api.upload(id,new Blob([bytes],{type:mime}));
    assert.match(file_uri,new RegExp("^vdcrafts-file:"+id+"/"));
    assert.equal(s.objects.size,1);
    const copy=await s.api.file(id,file_uri);
    assert.equal(copy.type,mime);
    assert.deepEqual(new Uint8Array(await copy.arrayBuffer()),bytes);
    await assert.rejects(s.api.file(other,file_uri),e=>e.status===403||e.status===400);
  }
});
test("bad MIME, spoofed signature, content encoding, oversize, wrong length, and cross-origin fail before reservation",async()=>{
  for(const [opts,status] of [
    [{mime:"image/svg+xml"},400],[{mime:"image/jpeg"},400],[{bytes:png.slice(0,8)},400],
    [{headers:{"Content-Encoding":"gzip"}},400],[{headers:{"Content-Length":"10000001"}},413],
    [{headers:{"Content-Length":"1"}},400],[{headers:{Origin:"https://evil.example"}},403],
    [{headers:{Authorization:""}},401],[{projectId:"../../x"},400]
  ]){
    const s=fixture(),r=await s.serve(request(opts));
    assert.equal(r.status,status,await r.text());assert.equal(hasReservation(s),false);assert.equal(hasStorage(s),false);
  }
});
test("disabled feature, non-admitted account, foreign project, shared or trashed project fail closed",async()=>{
  for(const [row,opts,scope,gate] of [
    [project,{}, {...previewScope,allowsUpload:false},previewAccount],
    [project,{},previewScope,()=>false],
    [project,{projectId:other},previewScope,previewAccount],
    [{...project,share_mode:"view"},{},previewScope,previewAccount],
    [{...project,deleted_at:"2026-01-01"},{},previewScope,previewAccount],
    [{...project,owner_id:foreign},{},previewScope,previewAccount],
  ]){
    const s=fixture({row}),r=await s.serve(request(opts),scope,gate);
    assert.ok([403,503].includes(r.status));assert.equal(hasReservation(s),false);assert.equal(hasStorage(s),false);
  }
});
test("quota failure does not reach Storage; ambiguous failure yields no reference or secret",async()=>{
  const q=fixture({quota:true}),r=await q.serve(request());
  assert.equal(r.status,403);assert.deepEqual(await r.json(),{code:"STORAGE_QUOTA"});assert.equal(hasStorage(q),false);
  const s=fixture({failStorage:true}),f=await s.serve(request());
  assert.equal(f.status,503);assert.deepEqual(await f.json(),{code:"FILE_UNAVAILABLE"});
});
test("revoked session before reservation, before storage or before returning reference",async()=>{
  for(const [revokedAt,reservation,stored] of [[1,false,false],[2,false,false],[3,true,false],[4,true,true]]){
    const s=fixture({revokedAt}),r=await s.serve(request());
    assert.equal(r.status,401);assert.equal(hasReservation(s),reservation);assert.equal(hasStorage(s),stored);
    assert.deepEqual(await r.json(),{code:"UNAUTHORIZED"});
  }
});
test("client refuses oversized or invalid files and a forged returned reference",async()=>{
  let hit=0;
  const api=createSupabaseProjectClient({getAccessToken:()=>token,fetchImpl:async()=>{
    hit++;return Response.json({data:{file_uri:"vdcrafts-file:"+id+"/extra/12345678-0000-4000-8000-000000000004.png"}});
  }});
  await assert.rejects(api.upload(id,new Blob([new Uint8Array(10000001)],{type:"image/png"})),e=>e.status===413);
  await assert.rejects(api.upload(id,new Blob([png],{type:"image/svg+xml"})),e=>e.status===400);
  assert.equal(hit,0);
  await assert.rejects(api.upload(id,new Blob([png],{type:"image/png"})),e=>e.status===503);
  assert.equal(hit,1);
});
