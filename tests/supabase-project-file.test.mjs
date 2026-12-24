import {test} from "node:test";
import assert from "node:assert/strict";
import {makeProjectFileReference,parseProjectFileReference} from "../src/lib/supabase-project-file-reference.js";
import {readOwnedProjectFile} from "../src/lib/supabase-project-file.server.js";
const cfg={url:"https://syntheticproject.supabase.co",publishableKey:"sb_publishable_"+"x".repeat(24),secretKey:"sb_secret_"+"z".repeat(24)};
const bearer="Bearer fake.test.token",uid="12345678-0000-4000-8000-000000000001";
const project="project-a",name="12345678-0000-4000-8000-000000000123.png";
const reference=makeProjectFileReference(project,name),png=Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC","base64"));
function upstream({owner=uid,role="user",deleted=null,authStatus=200,storageResponse=()=>new Response(png,{headers:{"Content-Type":"image/png","Content-Length":String(png.length),"Cache-Control":"public,max-age=3600","Set-Cookie":"untrusted=x","Location":"https://unexpected.invalid"}})}={}){
  const calls=[];
  const fetchImpl=async(url,o)=>{
    calls.push({url,o});const u=new URL(url);
    assert.equal(u.origin,cfg.url);
    assert.equal(o.redirect,"error");
    assert.equal(o.cache,"no-store");
    if(u.pathname==="/auth/v1/user"){
      assert.equal(o.headers.Authorization,bearer);
      assert.equal(o.headers.apikey,cfg.publishableKey);
      if(authStatus!==200)return new Response(null,{status:authStatus});
      return Response.json({id:uid,email:"test@example.com",email_confirmed_at:"2026-01-01T00:00:00Z"});
    }
    assert.equal(o.headers.Authorization,undefined);assert.equal(o.headers.apikey,cfg.secretKey);
    if(u.pathname==="/rest/v1/profiles")return Response.json([{id:uid,role,full_name:null}]);
    if(u.pathname==="/rest/v1/projects"){
      assert.equal(u.searchParams.get("id"),"eq."+project);
      assert.equal(u.searchParams.get("owner_id"),"eq."+uid);
      return Response.json(owner===null?[]:[{id:project,owner_id:owner,deleted_at:deleted,content:{}}]);
    }
    assert.equal(u.pathname,"/storage/v1/object/authenticated/project-files/projects/"+project+"/"+name);
    assert.equal(o.headers.Accept,"image/png");
    return storageResponse();
  };
  return {calls,fetchImpl,assertActiveSession:async(token,id)=>{assert.equal(token,bearer);assert.equal(id,uid);return true;}};
}
test("canonical references are opaque, strictly segmented and mime-specific",()=>{
  assert.deepEqual(parseProjectFileReference(reference),{projectId:project,fileId:name,mime:"image/png",path:"projects/"+project+"/"+name});
  for(const value of ["https://evil.invalid/x","../../x","vdcrafts-file:"+project+"/../"+name,reference+"?token=x",reference+"\n",reference.replace(".png",".svg"),reference.replace("project-a","project%2Fa"),reference.replace(".png",".PNG")]){
    assert.throws(()=>parseProjectFileReference(value),e=>e.status===400);
  }
  assert.throws(()=>makeProjectFileReference("x/y",name),e=>e.status===400);
});
test("owned raster streams via backend with strict no-store headers and no credentials",async()=>{
  for(const role of ["user","admin"]){
    const u=upstream({role});
    const r=await readOwnedProjectFile(bearer,cfg,project,reference,u);
    assert.equal(r.status,200);assert.equal(r.headers.get("content-type"),"image/png");
    assert.equal(r.headers.get("cache-control"),"private, no-store, max-age=0");
    assert.equal(r.headers.get("cross-origin-resource-policy"),"same-origin");
    assert.equal(r.headers.get("location"),null);assert.equal(r.headers.get("set-cookie"),null);
    assert.deepEqual(new Uint8Array(await r.arrayBuffer()),png);
    assert.equal(u.calls.filter(c=>c.url.includes("/storage/")).length,1);
  }
});
test("visitor, invalid token, revoked session and missing session checker never reach Storage",async()=>{
  const u=upstream();
  await assert.rejects(readOwnedProjectFile(null,cfg,project,reference,u),e=>e.status===401);
  assert.equal(u.calls.length,0);
  await assert.rejects(readOwnedProjectFile(bearer,cfg,project,reference,{fetchImpl:u.fetchImpl}),e=>e.status===503);
  assert.equal(u.calls.length,0);
  const x=upstream({authStatus:401});
  await assert.rejects(readOwnedProjectFile(bearer,cfg,project,reference,x),e=>e.status===401);
  assert.equal(x.calls.length,1);
  await assert.rejects(readOwnedProjectFile(bearer,cfg,project,reference,{...u,assertActiveSession:async()=>false}),e=>e.status===401);
  assert.ok(u.calls.every(c=>!c.url.includes("/storage/")));
});
test("foreign, missing, trashed and mismatched project cannot read files, even for admin",async()=>{
  for(const options of [{owner:null},{owner:"12345678-0000-4000-8000-000000000002",role:"admin"},{deleted:"2026-01-01T00:00:00Z"}]){
    const u=upstream(options);
    await assert.rejects(readOwnedProjectFile(bearer,cfg,project,reference,u),e=>[403,503].includes(e.status));
    assert.ok(u.calls.every(c=>!c.url.includes("/storage/")));
  }
  const u=upstream();
  await assert.rejects(readOwnedProjectFile(bearer,cfg,"project-b",reference,u),e=>e.status===400);
  assert.equal(u.calls.length,0);
});
test("non-raster, oversized, malformed or failed upstream results fail closed",async()=>{
  for(const storageResponse of [
    ()=>new Response("<svg/>",{headers:{"Content-Type":"image/svg+xml"}}),
    ()=>new Response("<html>",{headers:{"Content-Type":"image/png"}}),
    ()=>new Response(png,{headers:{"Content-Type":"image/png","Content-Length":"10000001"}}),
    ()=>new Response(png,{headers:{"Content-Type":"image/png","Content-Length":"12"}}),
    ()=>new Response(new Uint8Array(10000001),{headers:{"Content-Type":"image/png"}}),
    ()=>new Response(null,{status:500}),
    ()=>new Response(null,{status:404}),
    ()=>{throw Error("synthetic redirect or network failure");},
  ]){
    const u=upstream({storageResponse});
    await assert.rejects(readOwnedProjectFile(bearer,cfg,project,reference,u),e=>[403,503].includes(e.status)&&!e.message.includes(cfg.secretKey));
  }
});
test("non-secret credential and unexpected session checker failure are rejected",async()=>{
  const u=upstream();
  await assert.rejects(readOwnedProjectFile(bearer,{...cfg,secretKey:cfg.publishableKey},project,reference,u),e=>e.status===503);
  assert.equal(u.calls.length,0);
  await assert.rejects(readOwnedProjectFile(bearer,cfg,project,reference,{...u,assertActiveSession:async()=>{throw Error("private diagnostic detail");}}),e=>e.status===503&&!e.message.includes("diagnostic"));
  assert.ok(u.calls.every(c=>!c.url.includes("/storage/")));
});
