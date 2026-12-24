import {test} from "node:test";
import assert from "node:assert/strict";
import worker from "../preproduction/cloudflare-check/worker.mjs";
import {transactionCheck} from "../preproduction/cloudflare-check/transaction-check.mjs";
const env={SUPABASE_URL:"https://rxfioomvggnjixyezfrp.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_"+"x".repeat(24),SUPABASE_SECRET_KEY:"sb_secret_"+"z".repeat(24)};
const ids=["12345678-0000-4000-8000-000000000001","12345678-0000-4000-8000-000000000002"],sid="12345678-0000-4000-8000-000000000003";
const fx=["vdcrafts-preprod-fixture-a","vdcrafts-preprod-fixture-b"];
const bearer=i=>"Bearer h."+Buffer.from(JSON.stringify({sub:ids[i],session_id:sid,role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".s";
const req=(token,path="/transaction-check",body)=>new Request("https://worker.example.test"+path,{method:"POST",headers:token?{Authorization:token}:{},body});
function stub({index=0,invalidUser=false,leakRpc=false,cleanupFailure=false}={}){
  const calls=[],rows=fx.map((id,i)=>({id,owner_id:ids[i],is_sample:true,title:"Fixture",content:{diagnostic:"owner-isolation-v1"},content_bytes:34,deleted_at:null,share_mode:"none",updated_date:"2026-12-21T00:00:00.000001+00:00"}));
  let n=1;
  const stamp=()=>`2026-12-21T00:00:00.${String(++n).padStart(6,"0")}+00:00`;
  const email=invalidUser?"other@example.com":`test-${index===0?"a":"b"}@example.com`;
  const fail=(status,code,message)=>Response.json({code,message},{status});
  const fetch=async(url,o)=>{
    calls.push({url,o});if(calls.length>50)throw Error("Cloudflare Free subrequest limit exceeded");const u=new URL(url);assert.equal(u.origin,env.SUPABASE_URL);assert.equal(o.cache,"no-store");assert.equal(o.redirect,"error");
    if(u.pathname==="/auth/v1/user")return Response.json({id:ids[index],email,email_confirmed_at:"2026-01-01T00:00:00Z"});
    if(u.pathname==="/rest/v1/rpc/vdcrafts_active_session")return Response.json(true);
    if(u.pathname==="/rest/v1/rpc/vdcrafts_write_project"){
      const p=JSON.parse(o.body);assert.equal(p.p_user_id,ids[index]);assert.equal(p.p_session_id,sid);
      if(o.headers.apikey!==env.SUPABASE_SECRET_KEY&&!leakRpc)return fail(o.headers.Authorization?403:401,"42501","permission denied");
      if(p.p_action==="create"){
        const c=JSON.parse(p.p_content_json);
        if(c.pages?.length>20)return fail(403,"42501","CONTENT_QUOTA");
        const r={id:crypto.randomUUID(),title:p.p_metadata.title,owner_id:ids[index],content:c,content_bytes:new TextEncoder().encode(p.p_content_json).length,page_count:c.pages?.length??0,updated_date:stamp(),deleted_at:null,share_mode:"none",is_sample:false};rows.push(r);
        return Response.json({id:r.id,updated_date:r.updated_date,page_count:r.page_count});
      }
      const r=rows.find(x=>x.id===p.p_project_id&&x.owner_id===ids[index]);
      if(!r)return fail(403,"42501","FORBIDDEN");
      if(r.updated_date!==p.p_revision)return fail(409,"PT409","STALE_REVISION");
      if(r.deleted_at&&p.p_action!=="restore")return fail(403,"42501","TRASH_STATE");
      if(p.p_action==="save"){r.content=JSON.parse(p.p_content_json);r.content_bytes=new TextEncoder().encode(p.p_content_json).length;r.page_count=r.content.pages?.length??0;}
      if(p.p_action==="metadata")Object.assign(r,p.p_metadata);
      if(p.p_action==="trash")r.deleted_at=stamp();
      if(p.p_action==="restore")r.deleted_at=null;
      r.updated_date=stamp();return Response.json({id:r.id,updated_date:r.updated_date,page_count:r.page_count});
    }
    assert.equal(o.headers.apikey,env.SUPABASE_SECRET_KEY);
    if(u.pathname==="/rest/v1/profiles")return Response.json([{id:ids[index],role:"user",full_name:null}]);
    assert.equal(u.pathname,"/rest/v1/projects");
    const matches=r=>[...u.searchParams].every(([k,v])=>!["owner_id","id","title","share_mode","is_sample"].includes(k)||(v.startsWith("in.(")?v.slice(4,-1).split(",").includes(String(r[k])):String(r[k])===v.slice(3)));
    if(o.method==="POST"){const p=JSON.parse(o.body);const r={...p,id:crypto.randomUUID(),updated_date:stamp(),deleted_at:null};rows.push(r);return Response.json([r]);}
    if(o.method==="DELETE"){if(cleanupFailure)return fail(503,"UNAVAILABLE","unavailable");const deleted=[];for(let i=rows.length-1;i>=0;i--)if(matches(rows[i]))deleted.push(...rows.splice(i,1));return Response.json(deleted);}
    return Response.json(rows.filter(matches));
  };
  return {fetch,calls,rows};
}
test("actual transaction adapter diagnostic exercises all checks for A and B, cleans every temporary row",async()=>{
  for(const index of [0,1]){
    const s=stub({index});const r=await transactionCheck(req(bearer(index)),env,s.fetch);
    assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.ok,true);assert.ok(Object.values(r.body.checks).every(Boolean));assert.deepEqual(s.rows.map(x=>x.id),fx);
    assert.ok(!JSON.stringify(r.body).includes(sid));
    assert.ok(s.calls.length<=48, "leave a safety margin under the 50 external subrequest limit: "+s.calls.length);
    assert.equal(s.calls.filter(c=>c.o.method==="DELETE").length,2);
  }
});
test("rejects visitors, arbitrary body, non-fixture users and other Supabase projects",async()=>{
  const fail=()=>{throw Error("unexpected request");};
  assert.equal((await transactionCheck(req(null),env,fail)).status,401);
  assert.equal((await transactionCheck(req(bearer(0),"/transaction-check?x=1"),env,fail)).status,400);
  assert.equal((await transactionCheck(req(bearer(0),"/transaction-check","{}"),env,fail)).status,400);
  assert.equal((await transactionCheck(req(bearer(0)),{...env,SUPABASE_URL:"https://other.supabase.co"},fail)).status,503);
  const s=stub({invalidUser:true});assert.equal((await transactionCheck(req(bearer(0)),env,s.fetch)).status,403);
  assert.ok(s.calls.every(c=>!c.url.includes("/projects")&&!c.url.endsWith("/vdcrafts_write_project")));
});
test("direct RPC that wrongly succeeds fails the diagnostic and is cleaned",async()=>{
  const s=stub({leakRpc:true});const r=await transactionCheck(req(bearer(0)),env,s.fetch);
  assert.equal(r.status,409,JSON.stringify(r.body));assert.equal(r.body.checks.userRpcDenied,false);assert.equal(r.body.checks.visitorRpcDenied,false);
  assert.deepEqual(s.rows.map(x=>x.id),fx);
});
test("Worker transaction route denies visitor and GET, no-store",async()=>{
  const r=await worker.fetch(req(null),env);assert.equal(r.status,401);assert.equal(r.headers.get("cache-control"),"no-store");
  assert.equal((await worker.fetch(new Request("https://worker.example.test/transaction-check"),env)).status,405);
});

test("cleanup refusal is still reported as failure, never masked",async()=>{
  const s=stub({cleanupFailure:true});const r=await transactionCheck(req(bearer(0)),env,s.fetch);
  assert.equal(r.status,409);assert.equal(r.body.checks.cleaned,false);assert.equal(r.body.ok,false);
  assert.equal(s.rows.length,4);
});
