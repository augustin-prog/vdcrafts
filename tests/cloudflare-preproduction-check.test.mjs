import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { publicConfig } from "../preproduction/cloudflare-check/worker.mjs";

const testEnv={
  SUPABASE_URL:"https://syntheticproject.supabase.co",
  SUPABASE_PUBLISHABLE_KEY:["sb","publishable","x".repeat(24)].join("_"),
  SUPABASE_SECRET_KEY:"z".repeat(32),
};
const get=(path,env=testEnv,method="GET")=>worker.fetch(new Request("https://worker.example.test"+path,{method}),env);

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
  assert.equal((elements.result.textContent.match(/accès refusé/g)||[]).length,6);
  assert.ok(!elements.result.textContent.includes("t".repeat(20)));
  assert.equal(requests.filter(r=>r.options.body?.includes("p".repeat(20))).length,1);
  assert.ok(requests.find(r=>r.options.body?.includes("p".repeat(20))).url.startsWith(testEnv.SUPABASE_URL+"/auth/v1/token"));
});
