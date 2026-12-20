import {test} from "node:test";
import assert from "node:assert/strict";
import {projectWriteCheck} from "../preproduction/cloudflare-check/project-write-check.mjs";
const env={SUPABASE_URL:"https://rxfioomvggnjixyezfrp.supabase.co",SUPABASE_PUBLISHABLE_KEY:["sb","publishable","x".repeat(24)].join("_"),SUPABASE_SECRET_KEY:["sb","secret","z".repeat(24)].join("_")};
const token="Bearer fake.test.token",a="12345678-0000-4000-8000-000000000001",b="12345678-0000-4000-8000-000000000002";
const req=(opts={})=>new Request("https://worker.example.test/project-write-check",{method:"POST",headers:{Authorization:token},...opts});
const fixture=(id,owner)=>({id,owner_id:owner,title:"Permanent fixture",content:{diagnostic:"owner-isolation-v1"},is_sample:true,share_mode:"none",deleted_at:null,updated_date:"2026-01-01T00:00:00.000Z"});
function upstream({email="test-a@example.com",role="user",leak=false,failInsert=false,ignoreOwner=false,ignoreRevision=false,failDelete=false}={}){
  const identity=email==="test-b@example.com"?b:a;
  const projects=new Map([["vdcrafts-preprod-fixture-a",fixture("vdcrafts-preprod-fixture-a",a)],["vdcrafts-preprod-fixture-b",fixture("vdcrafts-preprod-fixture-b",b)]]);
  const calls=[];
  let inserts=0;
  const fetch=async(url,o)=>{
    const u=new URL(url); calls.push({url,method:o.method,headers:o.headers,body:o.body});
    assert.equal(u.origin,env.SUPABASE_URL);
    assert.equal(o.redirect,"error");
    assert.equal(o.cache,"no-store");
    if(u.pathname==="/auth/v1/user")return Response.json({id:identity,email,email_confirmed_at:"2026-01-01T00:00:00Z"});
    if(u.pathname==="/rest/v1/profiles")return Response.json([{id:identity,role,full_name:null}]);
    assert.equal(u.pathname,"/rest/v1/projects");
    const privileged=o.headers.apikey===env.SUPABASE_SECRET_KEY;
    if(privileged) assert.equal(o.headers.Authorization,undefined);
    else if(!leak)return new Response(null,{status:403});
    if(o.method==="POST"){
      assert.ok(privileged);
      const row={...JSON.parse(o.body),deleted_at:null,updated_date:"2026-01-01T00:00:00.000Z"};
      assert.match(row.id,/^vdcrafts-preprod-write-[a-f0-9-]{36}-[ab]$/);
      assert.ok([a,b].includes(row.owner_id)&&row.is_sample&&row.share_mode==="none");
      projects.set(row.id,row);
      if(failInsert&&++inserts===2)throw Error("ambiguous response");
      return Response.json([row],{status:201});
    }
    const p=u.searchParams,id=p.get("id").slice(3);
    const row=projects.get(id);
    const match=row&&(!p.has("owner_id")||p.get("owner_id")==="eq."+row.owner_id||(ignoreOwner&&o.method==="PATCH"))&&
      (!p.has("updated_date")||p.get("updated_date")==="eq."+row.updated_date||(ignoreRevision&&o.method==="PATCH"));
    if(o.method==="GET")return Response.json(match?[row]:[]);
    assert.match(id,/^vdcrafts-preprod-write-/);
    assert.equal(p.get("is_sample"),"eq.true");
    assert.equal(p.get("share_mode"),"eq.none");
    assert.ok(p.has("owner_id"));
    if(o.method==="PATCH"){
      if(!match)return Response.json([]);
      Object.assign(row,JSON.parse(o.body));
      return Response.json([row]);
    }
    assert.equal(o.method,"DELETE");
    if(failDelete)return new Response(null,{status:500});
    if(match)projects.delete(id);
    return Response.json(match?[row]:[]);
  };
  return {fetch,projects,calls};
}
test("a and b complete a scoped write lifecycle and only diagnostic rows are deleted",async()=>{
  for(const email of ["test-a@example.com","test-b@example.com"]){
    const u=upstream({email});
    const outcome=await projectWriteCheck(req(),env,u.fetch);
    assert.equal(outcome.status,200);
    assert.equal(Object.keys(outcome.body.checks).length,10);
    assert.ok(Object.values(outcome.body.checks).every(Boolean));
    assert.equal(u.projects.size,2);
    assert.ok([...u.projects.values()].every(x=>x.title==="Permanent fixture"));
    assert.ok(!JSON.stringify(outcome).includes("vdcrafts-preprod"));
  }
});
test("no arbitrary or untrusted mutation reaches database",async()=>{
  const u=upstream();
  assert.equal((await projectWriteCheck(req({headers:{}}),env,u.fetch)).status,401);
  assert.equal((await projectWriteCheck(req({body:"arbitrary"}),env,u.fetch)).status,400);
  assert.equal((await projectWriteCheck(req(),{...env,SUPABASE_URL:"https://other.supabase.co"},u.fetch)).status,503);
  assert.equal(u.calls.length,0);
  for(const opts of [{email:"not-a-test@example.com"},{role:"admin"}]){
    const v=upstream(opts);
    assert.equal((await projectWriteCheck(req(),env,v.fetch)).status,403);
    assert.ok(v.calls.every(c=>c.method==="GET"));
  }
});
test("direct write leaks, cross-owner changes and stale writes fail the diagnostic",async()=>{
  for(const opts of [{leak:true},{ignoreOwner:true},{ignoreRevision:true}]){
    const u=upstream(opts);
    const outcome=await projectWriteCheck(req(),env,u.fetch);
    assert.equal(outcome.body.ok,false);
    assert.equal(u.projects.size,2);
    if(opts.leak)assert.equal(outcome.body.checks.userWriteDenied,false);
    if(opts.ignoreOwner)assert.equal(outcome.body.checks.foreignIntact,false);
    if(opts.ignoreRevision)assert.equal(outcome.body.checks.staleWriteDenied,false);
  }
});
test("ambiguous insert outcome is cleaned; failed cleanup is detected",async()=>{
  for(const opts of [{failInsert:true},{failDelete:true}]){
    const u=upstream(opts);
    const outcome=await projectWriteCheck(req(),env,u.fetch);
    assert.equal(outcome.body.ok,false);
    assert.equal(outcome.body.checks.cleaned,!opts.failDelete);
    if(!opts.failDelete)assert.equal(u.projects.size,2);
  }
});
