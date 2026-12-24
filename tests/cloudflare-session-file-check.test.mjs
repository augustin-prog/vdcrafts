import {test} from "node:test";
import assert from "node:assert/strict";
import worker from "../preproduction/cloudflare-check/worker.mjs";
import {sessionFileCheck} from "../preproduction/cloudflare-check/session-file-check.mjs";
const env={SUPABASE_URL:"https://rxfioomvggnjixyezfrp.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_"+"x".repeat(24),SUPABASE_SECRET_KEY:"sb_secret_"+"z".repeat(24)};
const uid="12345678-0000-4000-8000-000000000001",sid="12345678-0000-4000-8000-000000000002";
const bearer="Bearer h."+Buffer.from(JSON.stringify({sub:uid,session_id:sid,role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".s";
const makeReq=(authorization=bearer,path="/session-file-check",body)=>new Request("https://worker.example.test"+path,{method:"POST",headers:authorization?{Authorization:authorization}:{},body});
function upstream({email="test-a@example.com",role="user",persistentSession=false,authRejectsAfterLogout=false,failCleanup=false}={}){
  const calls=[],objects=new Map();let loggedOut=false;
  const own=email==="test-b@example.com"?"vdcrafts-preprod-fixture-b":"vdcrafts-preprod-fixture-a";
  const fetch=async(url,o)=>{
    calls.push({url,o,loggedOut});const u=new URL(url);
    assert.equal(u.origin,env.SUPABASE_URL);assert.equal(o.redirect,"error");assert.equal(o.cache,"no-store");
    if(u.pathname.startsWith("/auth/v1/")){
      assert.equal(o.headers.apikey,env.SUPABASE_PUBLISHABLE_KEY);assert.equal(o.headers.Authorization,bearer);
      if(u.pathname.endsWith("/logout")){
        assert.equal(u.searchParams.get("scope"),"local");loggedOut=true;return new Response(null,{status:204});
      }
      if(loggedOut&&authRejectsAfterLogout)return new Response(null,{status:401});
      return Response.json({id:uid,email,email_confirmed_at:"2026-01-01T00:00:00Z"});
    }
    assert.equal(o.headers.apikey,env.SUPABASE_SECRET_KEY);assert.equal(o.headers.Authorization,undefined);
    if(u.pathname==="/rest/v1/rpc/vdcrafts_active_session"){
      assert.deepEqual(JSON.parse(o.body),{p_session_id:sid,p_user_id:uid});
      return Response.json(!loggedOut||persistentSession);
    }
    if(u.pathname==="/rest/v1/profiles")return Response.json([{id:uid,role,full_name:null}]);
    if(u.pathname==="/rest/v1/projects"){
      assert.equal(u.searchParams.get("owner_id"),"eq."+uid);
      return Response.json(u.searchParams.get("id")==="eq."+own?[{id:own,owner_id:uid,deleted_at:null,content:{diagnostic:"owner-isolation-v1"}}]:[]);
    }
    if(o.method==="POST"&&u.pathname.startsWith("/storage/v1/object/project-files/")){
      const path=u.pathname.split("/project-files/")[1];assert.match(path,/^projects\/vdcrafts-preprod-fixture-[ab]\/[a-f0-9-]+\.png$/);assert.equal(o.headers["x-upsert"],"false");
      objects.set(path,o.body);return Response.json({});
    }
    if(o.method==="DELETE"){
      assert.equal(u.pathname,"/storage/v1/object/project-files");
      if(failCleanup)return new Response(null,{status:500});
      const {prefixes}=JSON.parse(o.body);for(const path of prefixes){assert.ok(objects.has(path));objects.delete(path);}
      return Response.json([]);
    }
    assert.ok(u.pathname.startsWith("/storage/v1/object/authenticated/project-files/"));
    const path=u.pathname.split("/project-files/")[1],bytes=objects.get(path);
    return bytes?new Response(bytes,{headers:{"Content-Type":"image/png","Content-Length":String(bytes.length)}}):Response.json({statusCode:"404",message:"Object not found"},{status:400});
  };
  return {fetch,calls,objects};
}
test("fixture session and files validated before logout and refused afterward while file still exists",async()=>{
  for(const email of ["test-a@example.com","test-b@example.com"]){
    for(const authRejectsAfterLogout of [false,true]){
      const u=upstream({email,authRejectsAfterLogout});
      const result=await sessionFileCheck(makeReq(),env,u.fetch);
      assert.equal(result.status,200,JSON.stringify(result.body));assert.equal(result.body.ok,true);assert.ok(Object.values(result.body.checks).every(Boolean));
      assert.equal(u.objects.size,0);
      assert.equal(u.calls.filter(c=>c.loggedOut&&c.url.includes("/storage/v1/object/authenticated/")&&c.o.method==="GET").length,3);
      assert.ok(!JSON.stringify(result.body).includes(sid));
    }
  }
});
test("session diagnostic rejects visitor, arbitrary input, production config and non-fixture users",async()=>{
  const unavailable=()=>{throw Error("unexpected call");};
  assert.equal((await sessionFileCheck(makeReq(null),env,unavailable)).status,401);
  assert.equal((await sessionFileCheck(makeReq(bearer,"/session-file-check?project=bad"),env,unavailable)).status,400);
  assert.equal((await sessionFileCheck(makeReq(bearer,"/session-file-check","{}"),env,unavailable)).status,400);
  assert.equal((await sessionFileCheck(makeReq(),{...env,SUPABASE_URL:"https://different.supabase.co"},unavailable)).status,503);
  for(const options of [{email:"other@example.com"},{role:"admin"}]){
    const u=upstream(options);assert.equal((await sessionFileCheck(makeReq(),env,u.fetch)).status,403);
    assert.ok(u.calls.every(c=>!c.url.includes("/storage/")&&!c.url.includes("/logout")));
  }
});
test("revoked session still active or cleanup failure cannot yield green diagnostic",async()=>{
  const u=upstream({persistentSession:true});
  const result=await sessionFileCheck(makeReq(),env,u.fetch);assert.equal(result.status,409);
  assert.equal(result.body.checks.revokedSessionDenied,false);assert.equal(result.body.checks.revokedFileDenied,false);assert.equal(u.objects.size,0);
  const c=upstream({failCleanup:true});const broken=await sessionFileCheck(makeReq(),env,c.fetch);
  assert.equal(broken.status,409);assert.equal(broken.body.checks.cleaned,false);
});
test("new Worker route denies unauthenticated calls and wrong method, no-store",async()=>{
  const r=await worker.fetch(makeReq(null),env);assert.equal(r.status,401);assert.equal(r.headers.get("cache-control"),"no-store");
  assert.equal((await worker.fetch(new Request("https://worker.example.test/session-file-check"),env)).status,405);
});
test("focused browser suite sends password directly to Auth and skips prior suite",async()=>{
  const {runInNewContext}=await import("node:vm");
  const script=await(await worker.fetch(new Request("https://worker.example.test/check.js"),env)).text();
  let callback;
  const elements={check:{addEventListener:(_,fn)=>callback=fn},run:{disabled:true},result:{textContent:""},password:{value:"FAKE-PASSWORD"},account:{value:"test-a@example.com"},suite:{value:"session"}};
  const calls=[];
  const fetch=async(url,o)=>{
    calls.push({url,o});
    if(url==="/config")return Response.json({url:env.SUPABASE_URL,key:env.SUPABASE_PUBLISHABLE_KEY});
    if(url.includes("/auth/v1/token"))return Response.json({access_token:"FAKE-TOKEN"});
    if(url.includes("/auth/v1/user"))return Response.json({id:uid,email:"test-a@example.com",email_confirmed_at:"2026-01-01"});
    if(url==="/session-file-check"){
      if(!o.headers?.Authorization)return new Response(null,{status:401});
      return Response.json({ok:true,checks:Object.fromEntries(["sessionActive","uploaded","ownBytes","privateResponse","foreignExists","foreignDenied","mismatchDenied","logout","revokedSessionDenied","revokedFileDenied","fileStillPresent","cleaned"].map(k=>[k,true]))});
    }
    throw Error("Unexpected request");
  };
  runInNewContext(script,{document:{getElementById:id=>elements[id]},fetch});
  await new Promise(resolve=>setImmediate(resolve));await callback({preventDefault(){}});
  assert.match(elements.result.textContent,/Bilan : OK/);assert.match(elements.result.textContent,/Image refusée après déconnexion : OK/);
  assert.equal(elements.password.value,"");assert.ok(!elements.result.textContent.includes("FAKE-TOKEN"));
  assert.equal(calls.filter(c=>c.o.body?.includes("FAKE-PASSWORD")).length,1);assert.ok(calls.find(c=>c.o.body?.includes("FAKE-PASSWORD")).url.startsWith(env.SUPABASE_URL+"/auth/v1/token"));
  assert.ok(calls.every(c=>!["/owner-check","/storage-check","/project-write-check"].includes(c.url)));
});
