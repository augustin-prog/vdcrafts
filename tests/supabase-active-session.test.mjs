import {test} from "node:test";
import assert from "node:assert/strict";
import {assertActiveSupabaseSession as check} from "../src/lib/supabase-active-session.server.js";
const config={url:"https://syntheticproject.supabase.co",publishableKey:"sb_publishable_"+"x".repeat(24),secretKey:"sb_secret_"+"z".repeat(24)};
const uid="12345678-0000-4000-8000-000000000001",sid="12345678-0000-4000-8000-000000000002",other="12345678-0000-4000-8000-000000000003";
const jwt=(changes={})=>"Bearer header."+Buffer.from(JSON.stringify({sub:uid,session_id:sid,role:"authenticated",exp:Math.floor(Date.now()/1000)+3600,...changes})).toString("base64url")+".signature";
function stub({status=200,id=uid,active=true,rpcStatus=200,fail=false}={}){
  const calls=[];
  const fetch=async(url,o)=>{
    calls.push({url,o});
    assert.ok(url.startsWith(config.url+"/"));assert.equal(o.redirect,"error");assert.equal(o.cache,"no-store");
    if(url.endsWith("/auth/v1/user")){
      assert.equal(o.headers.apikey,config.publishableKey);
      assert.ok(o.headers.Authorization.startsWith("Bearer "));
      return status===200?Response.json({id,email:"test@example.com",email_confirmed_at:"2026-01-01T00:00:00Z"}):new Response(null,{status});
    }
    assert.equal(url,config.url+"/rest/v1/rpc/vdcrafts_active_session");assert.equal(o.headers.apikey,config.secretKey);
    assert.equal(o.headers.Authorization,undefined);assert.deepEqual(JSON.parse(o.body),{p_session_id:sid,p_user_id:uid});
    if(fail)throw Error("synthetic private detail");
    return rpcStatus===200?Response.json(active):new Response(null,{status:rpcStatus});
  };
  return {calls,fetch};
}
test("verified JWT resolves exact live session through service-only boolean RPC",async()=>{
  for(const active of [true,false]){
    const s=stub({active});
    assert.equal(await check(jwt(),config,uid,s.fetch),active);
    assert.equal(s.calls.length,2);
  }
});
test("no live check when caller, Auth identity or JWT claims are invalid",async()=>{
  for(const token of [null,"Bearer wrong",jwt({sub:other}),jwt({session_id:other+"x"}),jwt({role:"service_role"}),jwt({exp:0}),jwt({is_anonymous:true})]){
    const s=stub();
    assert.equal(await check(token,config,uid,s.fetch),false);
    assert.ok(s.calls.length<=1);
  }
  for(const opts of [{status:403},{id:other}]){
    const s=stub(opts);assert.equal(await check(jwt(),config,uid,s.fetch),false);assert.equal(s.calls.length,1);
  }
});
test("malformed claims cannot reach RPC, even after Auth verification",async()=>{
  const s=stub();assert.equal(await check("Bearer header.a.signature",config,uid,s.fetch),false);assert.equal(s.calls.length,1);
});
test("valid-looking claims do not override the supplied verified reader identity",async()=>{
  const s=stub();assert.equal(await check(jwt(),config,other,s.fetch),false);assert.equal(s.calls.length,1);
});
test("bad server key, RPC outages, and non-boolean results fail closed",async()=>{
  const s=stub();
  await assert.rejects(check(jwt(),{...config,secretKey:config.publishableKey},uid,s.fetch),e=>e.status===503);
  assert.equal(s.calls.length,0);
  for(const opts of [{active:"true"},{active:{active:true}},{rpcStatus:403},{rpcStatus:500},{fail:true}]){
    const t=stub(opts);await assert.rejects(check(jwt(),config,uid,t.fetch),e=>e.status===503&&!e.message.includes("private detail"));
  }
});
