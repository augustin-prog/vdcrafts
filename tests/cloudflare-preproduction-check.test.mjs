import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker, { publicConfig, ownerCheck } from "../preproduction/cloudflare-check/worker.mjs";

const testEnv={
  SUPABASE_URL:"https://syntheticproject.supabase.co",
  SUPABASE_PUBLISHABLE_KEY:["sb","publishable","x".repeat(24)].join("_"),
  SUPABASE_SECRET_KEY:"z".repeat(32),
};
const get=(path,env=testEnv,method="GET")=>worker.fetch(new Request("https://worker.example.test"+path,{method}),env);

test("preproduction Worker enables fail-closed redirect handling and retains runtime variables",()=>{
  const config=JSON.parse(readFileSync(new URL("../preproduction/cloudflare-check/wrangler.jsonc",import.meta.url),"utf8"));
  assert.ok(config.compatibility_flags?.includes("fetch_redirect_error"));
  assert.equal(config.keep_vars,true);
  assert.equal(config.preview_urls,false);
});

test("only a Supabase HTTPS URL and publishable key are accepted",()=>{
  assert.equal(publicConfig({...testEnv,SUPABASE_URL:"https://evil.example.com"}),null);
  assert.equal(publicConfig({...testEnv,SUPABASE_PUBLISHABLE_KEY:["sb","secret","wrong"].join("_")}),null);
  assert.equal(publicConfig({...testEnv,SUPABASE_URL:"https://syntheticproject.supabase.co/path"}),null);
  assert.deepEqual(publicConfig(testEnv),{url:testEnv.SUPABASE_URL,key:testEnv.SUPABASE_PUBLISHABLE_KEY});
});
test("health and config fail closed without credentials",async()=>{
  assert.deepEqual(await (await get("/health",{})).json(),{ok:true,supabaseConfigured:false});
  assert.equal((await get("/config",{})).status,503);
});
test("config never serializes server secrets",async()=>{
  const response=await get("/config");
  const body=await response.text();
  assert.ok(!body.includes(testEnv.SUPABASE_SECRET_KEY));
  assert.equal(response.headers.get("Cache-Control"),"no-store");
  assert.deepEqual(JSON.parse(body),publicConfig(testEnv));
});
test("password form is browser-only, restricted by CSP, and Worker rejects POST",async()=>{
  const page=await get("/");
  const html=await page.text();
  assert.ok(html.includes('type="password"'));
  assert.ok(html.includes("test-a@example.com"));
  assert.ok(page.headers.get("Content-Security-Policy").includes("connect-src 'self' "+testEnv.SUPABASE_URL));
  assert.ok(page.headers.get("Content-Security-Policy").includes("form-action 'none'"));
  assert.equal((await get("/",testEnv,"POST")).status,405);
  const script=await (await get("/check.js")).text();
  assert.doesNotThrow(()=>new Function(script));
  assert.ok(!script.includes("localStorage"));
  assert.ok(!script.includes("sessionStorage"));
  assert.ok(script.includes("/auth/v1/logout?scope=local"));
  assert.equal((await get("/other")).status,404);
});

test("browser smoke test sends password only to Supabase, validates identity, and logs out",async()=>{
  const {runInNewContext}=await import("node:vm");
  const script=await (await get("/check.js")).text();
  let callback;
  const elements={
    check:{addEventListener:(event,handler)=>{assert.equal(event,"submit");callback=handler;}},
    run:{disabled:true}, result:{textContent:""}, password:{value:"p".repeat(20)},
    account:{value:"test-a@example.com"}
  };
  const requests=[];
  const fetch=async (url,options)=>{
    requests.push({url,options});
    if(url==="/config") return Response.json(publicConfig(testEnv));
    if(url==="/storage-check") return options.headers?.Authorization?Response.json({ok:true,checks:{uploaded:true,ownBytes:true,foreignExists:true,publicDenied:true,visitorDenied:true,directUserDenied:true,foreignDirectDenied:true,signedRead:true,foreignSignDenied:true,expiredDenied:true,cleaned:true}}):new Response(null,{status:401});
    if(url==="/project-write-check") return options.headers?.Authorization?Response.json({ok:true,checks:{created:true,saved:true,visitorWriteDenied:true,userWriteDenied:true,foreignWriteDenied:true,foreignIntact:true,staleWriteDenied:true,trashed:true,restored:true,cleaned:true}}):new Response(null,{status:401});
    if(url==="/owner-check") return options.headers?.Authorization?Response.json({ok:true,checks:{ownDetail:true,ownList:true,foreignDenied:true,missingDenied:true}}):new Response(null,{status:401});
    assert.ok(url.startsWith(testEnv.SUPABASE_URL+"/"));
    if(url.endsWith("?grant_type=password")) return Response.json({access_token:"t".repeat(20)});
    if(url.endsWith("/auth/v1/user")) return Response.json({email:"test-a@example.com",email_confirmed_at:"2026-01-01",id:"fake-id"});
    if(url.includes("/rest/v1/")) return new Response(null,{status:403});
    if(url.endsWith("/auth/v1/logout?scope=local")) return new Response(null,{status:204});
    throw new Error("unexpected request");
  };
  runInNewContext(script,{document:{getElementById:(id)=>elements[id]},fetch});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(elements.run.disabled,false);
  await callback({preventDefault(){}});
  assert.equal(elements.password.value,"");
  assert.match(elements.result.textContent,/Connexion : OK/);
  assert.match(elements.result.textContent,/Identité confirmée : OK/);
  assert.match(elements.result.textContent,/Fin de session : OK/);
  assert.equal((elements.result.textContent.match(/accès refusé/g)||[]).length,9);
  assert.match(elements.result.textContent,/Projet de l’autre compte refusé : OK/);
  assert.match(elements.result.textContent,/Images temporaires supprimées : OK/);
  assert.match(elements.result.textContent,/Signature étrangère refusée : OK/);
  assert.match(elements.result.textContent,/Lien expiré refusé/);
  assert.match(elements.result.textContent,/Restauration intacte : OK/);
  assert.ok(!elements.result.textContent.includes("t".repeat(20)));
  assert.equal(requests.filter(r=>r.options.body?.includes("p".repeat(20))).length,1);
  assert.ok(requests.find(r=>r.options.body?.includes("p".repeat(20))).url.startsWith(testEnv.SUPABASE_URL+"/auth/v1/token"));
});

const diagnosticEnv={...testEnv,SUPABASE_URL:"https://rxfioomvggnjixyezfrp.supabase.co",SUPABASE_SECRET_KEY:["sb","secret","f".repeat(24)].join("_")};
const identityId="12345678-0000-4000-8000-000000000001";
const fakeBearer="Bearer fake.jwt.token";
const req=()=>new Request("https://worker.example.test/owner-check",{headers:{Authorization:fakeBearer}});

function upstream({email="test-a@example.com",role="user",foreign=false,unavailable=false}={}){
  const calls=[];
  const fetch=async (url,options)=>{
    calls.push({url,options});
    const u=new URL(url);
    assert.equal(u.origin,diagnosticEnv.SUPABASE_URL);
    if(u.pathname==="/auth/v1/user"){
      assert.equal(options.headers.Authorization,fakeBearer);
      assert.equal(options.headers.apikey,diagnosticEnv.SUPABASE_PUBLISHABLE_KEY);
      return Response.json({id:identityId,email,email_confirmed_at:"2026-01-01T00:00:00Z"});
    }
    assert.equal(options.headers.apikey,diagnosticEnv.SUPABASE_SECRET_KEY);
    assert.equal(options.headers.Authorization,undefined);
    if(u.pathname==="/rest/v1/profiles")return Response.json([{id:identityId,role,full_name:null}]);
    assert.equal(u.pathname,"/rest/v1/projects");
    assert.equal(u.searchParams.get("owner_id"),"eq."+identityId);
    const own=email==="test-b@example.com"?"vdcrafts-preprod-fixture-b":"vdcrafts-preprod-fixture-a";
    const id=u.searchParams.get("id");
    if(unavailable)return new Response(null,{status:500});
    if(id===null)return Response.json([{id:own,owner_id:identityId,title:"fixture"}]);
    if(id==="eq."+own)return Response.json([{id:own,owner_id:identityId,content:{diagnostic:"owner-isolation-v1"}}]);
    return Response.json(foreign?[{id:id.slice(3),owner_id:identityId}]:[]);
  };
  return {fetch,calls};
}
test("diagnostic checks A and B, returns only booleans and never exposes keys",async()=>{
  for(const email of ["test-a@example.com","test-b@example.com"]){
    const {fetch}=upstream({email});
    assert.deepEqual(await ownerCheck(req(),diagnosticEnv,fetch),{status:200,body:{ok:true,checks:{ownDetail:true,ownList:true,foreignDenied:true,missingDenied:true}}});
  }
});
test("diagnostic rejects visitors, non-test accounts, other projects and missing secret",async()=>{
  const visitor=await ownerCheck(new Request("https://worker.example.test/owner-check"),diagnosticEnv,()=>{throw new Error("must not call")});
  assert.equal(visitor.status,401);
  const denied=upstream({email:"other@example.com"});
  assert.equal((await ownerCheck(req(),diagnosticEnv,denied.fetch)).status,403);
  assert.equal(denied.calls.length,1);
  assert.equal((await ownerCheck(req(),testEnv,()=>{throw new Error("must not call")})).status,503);
  const noSecret=upstream();
  assert.equal((await ownerCheck(req(),{...diagnosticEnv,SUPABASE_SECRET_KEY:undefined},noSecret.fetch)).status,503);
  assert.ok(noSecret.calls.every(c=>c.url.includes("/auth/v1/user")));
  const unexpected=upstream({role:"admin"});
  assert.equal((await ownerCheck(req(),diagnosticEnv,unexpected.fetch)).status,403);
  assert.ok(unexpected.calls.every(c=>!c.url.includes("/rest/v1/projects")));
  assert.equal((await get("/owner-check?id=arbitrary",diagnosticEnv)).status,400);
});
test("diagnostic fails if foreign reads succeed or upstream fails",async()=>{
  const r=await ownerCheck(req(),diagnosticEnv,upstream({foreign:true}).fetch);
  assert.equal(r.status,409);
  assert.equal(r.body.checks.foreignDenied,false);
  assert.equal((await ownerCheck(req(),diagnosticEnv,upstream({unavailable:true}).fetch)).status,503);
});
