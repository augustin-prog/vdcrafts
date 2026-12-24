import {test} from "node:test";
import assert from "node:assert/strict";
import worker from "../preproduction/cloudflare-check/worker.mjs";
import {storageCheck} from "../preproduction/cloudflare-check/storage-check.mjs";
const env={SUPABASE_URL:"https://rxfioomvggnjixyezfrp.supabase.co",SUPABASE_PUBLISHABLE_KEY:["sb","publishable","x".repeat(24)].join("_"),SUPABASE_SECRET_KEY:["sb","secret","z".repeat(24)].join("_")};
const bearer="Bearer fake.test.token";
const id="12345678-0000-4000-8000-000000000001";
const request=(options={})=>new Request("https://worker.example.test/storage-check",{method:"POST",headers:{Authorization:bearer},...options});
const missing=()=>Response.json({code:"NoSuchKey",message:"Object not found"},{status:404});
function upstream({email="test-a@example.com",role="user",leak=false,failUpload=false,badLink=false,failDelete=false,foreignAllowed=false,arbitraryError=false,expiredAllowed=false}={}){
  const files=new Map(),calls=[];
  let uploads=0;
  const own=email==="test-b@example.com"?"vdcrafts-preprod-fixture-b":"vdcrafts-preprod-fixture-a";
  const fetch=async (url,options)=>{
    const u=new URL(url),p=u.pathname;
    calls.push({url,method:options.method,headers:options.headers,body:options.body});
    assert.equal(u.origin,env.SUPABASE_URL);
    assert.equal(options.redirect,"error");
    assert.equal(options.cache,"no-store");
    if(p==="/auth/v1/user"){
      assert.equal(options.headers.Authorization,bearer);
      assert.equal(options.headers.apikey,env.SUPABASE_PUBLISHABLE_KEY);
      return Response.json({id,email,email_confirmed_at:"2026-01-01T00:00:00Z"});
    }
    if(p.startsWith("/rest/v1/")){
      assert.equal(options.headers.apikey,env.SUPABASE_SECRET_KEY);
      assert.equal(options.headers.Authorization,undefined);
      if(p.endsWith("/profiles")) return Response.json([{id,role,full_name:null}]);
      assert.equal(u.searchParams.get("owner_id"),"eq."+id);
      const projectId=u.searchParams.get("id").slice(3);
      return Response.json(projectId===own||foreignAllowed?[{id:projectId,owner_id:id,content:{diagnostic:"owner-isolation-v1"}}]:[]);
    }
    assert.ok(p.startsWith("/storage/v1/object/"));
    const key=p.split("/project-files/")[1];
    if(key) assert.match(key,/^diagnostic-v1\/vdcrafts-preprod-fixture-[ab]\/[a-f0-9-]{36}\.png$/);
    if(options.method==="POST"&&!p.includes("/sign/")){
      assert.equal(options.headers.apikey,env.SUPABASE_SECRET_KEY);
      assert.equal(options.headers["x-upsert"],"false");
      assert.equal(options.headers["Content-Type"],"image/png");
      assert.equal(options.body.length,69);
      assert.equal(options.body[0],137);
      uploads++;
      files.set(key,options.body);
      if(failUpload&&uploads===2) throw Error("synthetic lost response");
      return Response.json({Key:"project-files/"+key});
    }
    if(options.method==="DELETE"){
      assert.equal(options.headers.apikey,env.SUPABASE_SECRET_KEY);
      const {prefixes}=JSON.parse(options.body);
      assert.ok(prefixes.length<=2);
      if(failDelete)return new Response(null,{status:500});
      for(const path of prefixes)files.delete(path);
      return Response.json([]);
    }
    if(p.includes("/sign/")&&options.method==="POST"){
      assert.equal(options.headers.apikey,env.SUPABASE_SECRET_KEY);
      const expires=JSON.parse(options.body).expiresIn;
      assert.ok([60,10].includes(expires));
      assert.ok(files.has(key));
      return Response.json({signedURL:badLink?"/object/sign/../../evil?token=fake":"/object/sign/project-files/"+key+"?token=fake"+expires});
    }
    if(p.includes("/sign/")){
      assert.deepEqual(options.headers,{});
      assert.ok(["fake60","fake10"].includes(u.searchParams.get("token")));
      if(u.searchParams.get("token")==="fake10"&&!expiredAllowed)return Response.json({code:"InvalidJWT",message:"JWT expired"},{status:401});
      return files.has(key)?new Response(files.get(key)):missing();
    }
    if(!files.has(key))return missing();
    if(options.headers.apikey===env.SUPABASE_SECRET_KEY){
      assert.equal(options.headers.Authorization,undefined);
      return new Response(files.get(key));
    }
    if(leak)return new Response(files.get(key));
    if(arbitraryError)return Response.json({message:"bad request"},{status:400});
    if(p.includes("/public/"))return Response.json({statusCode:"404",message:"Bucket not found"},{status:400});
    if(options.headers.Authorization)assert.equal(options.headers.Authorization,bearer);
    return missing();
  };
  return {fetch,files,calls};
}
test("both test accounts upload two distinct PNGs, read only own signed file and clean up",async()=>{
  for(const email of ["test-a@example.com","test-b@example.com"]){
    const u=upstream({email});
    const result=await storageCheck(request(),env,u.fetch,async ms=>assert.equal(ms,12000));
    assert.equal(result.status,200);
    assert.ok(Object.values(result.body.checks).every(Boolean));
    assert.equal(Object.keys(result.body.checks).length,11);
    assert.equal(u.files.size,0);
    const signatures=u.calls.filter(c=>c.method==="POST"&&c.url.includes("/object/sign/"));
    assert.equal(signatures.length,2);
    assert.match(signatures[0].url,email.startsWith("test-a")?/fixture-a\//:/fixture-b\//);
    const resultText=JSON.stringify(result);
    assert.ok(!resultText.includes("token")&&!resultText.includes(env.SUPABASE_SECRET_KEY)&&!resultText.includes("diagnostic-v1"));
  }
});
test("no storage access by visitors, non-test accounts, admins or arbitrary input/config",async()=>{
  const u=upstream();
  assert.equal((await storageCheck(request({headers:{}}),env,u.fetch)).status,401);
  assert.equal((await storageCheck(request({body:"arbitrary"}),env,u.fetch)).status,400);
  assert.equal((await storageCheck(new Request("https://worker.example.test/storage-check?path=anything",{method:"POST",headers:{Authorization:bearer}}),env,u.fetch)).status,400);
  assert.equal((await storageCheck(request(),{...env,SUPABASE_URL:"https://another.supabase.co"},u.fetch)).status,503);
  assert.equal(u.calls.length,0);
  for(const options of [{email:"real@example.com"},{role:"admin"}]){
    const v=upstream(options);
    assert.equal((await storageCheck(request(),env,v.fetch)).status,403);
    assert.ok(v.calls.every(c=>!c.url.includes("/storage/v1/")));
  }
  assert.equal((await worker.fetch(new Request("https://worker.example.test/storage-check"),env)).status,405);
});
test("open storage or unexpected HTTP 400 is never counted as a valid denial",async()=>{
  for(const options of [{leak:true},{arbitraryError:true}]){
    const u=upstream(options);
    const result=await storageCheck(request(),env,u.fetch,async ms=>assert.equal(ms,12000));
    assert.equal(result.status,409);
    assert.equal(result.body.checks.publicDenied,false);
    assert.equal(result.body.checks.visitorDenied,false);
    assert.equal(result.body.checks.directUserDenied,false);
    assert.equal(result.body.checks.foreignDirectDenied,false);
    assert.equal(u.files.size,0);
  }
});
test("cleanup is attempted after ambiguous upload error, unsafe signed URL and unexpected foreign access",async()=>{
  for(const options of [{failUpload:true},{badLink:true},{foreignAllowed:true}]){
    const u=upstream(options);
    const result=await storageCheck(request(),env,u.fetch,async ms=>assert.equal(ms,12000));
    assert.equal(result.body.ok,false);
    assert.equal(result.body.checks.cleaned,true);
    assert.equal(u.files.size,0);
    assert.equal(result.body.checks.foreignSignDenied,false);
  }
});
test("failed cleanup prevents success",async()=>{
  const u=upstream({failDelete:true});
  const result=await storageCheck(request(),env,u.fetch,async ms=>assert.equal(ms,12000));
  assert.equal(result.body.ok,false);
  assert.equal(result.body.checks.cleaned,false);
});

test("network-style empty POST streams are accepted for both visitor rejection and authenticated checks",async()=>{
  for(const length of [null,"0"]){
    for(const authorization of [null,bearer]){
      const u=upstream();
      const headers=new Headers();
      if(length!==null)headers.set("Content-Length",length);
      if(authorization)headers.set("Authorization",authorization);
      const r=request({headers,duplex:"half",body:new ReadableStream({start(c){c.close();}})});
      assert.notEqual(r.body,null);
      const result=await storageCheck(r,env,u.fetch,async ms=>assert.equal(ms,12000));
      assert.equal(result.status,authorization?200:401);
      if(authorization)assert.ok(Object.values(result.body.checks).every(Boolean));
      else assert.equal(u.calls.length,0);
      assert.equal(u.files.size,0);
    }
  }
});

test("zero length buffer and zero-byte stream are accepted, including the Worker route",async()=>{
  for(const body of [new Uint8Array(0),new ReadableStream({start(c){c.enqueue(new Uint8Array(0));c.close();}})]){
    const r=request({headers:{},body,duplex:"half"});
    assert.notEqual(r.body,null);
    assert.equal((await worker.fetch(r,env)).status,401);
  }
});

test("streamed payloads are rejected even with a claimed zero Content-Length",async()=>{
  for(const headers of [{Authorization:bearer},{Authorization:bearer,"Content-Length":"0"},{Authorization:bearer,"Content-Length":"1"}]){
    const u=upstream();
    const r=request({headers,duplex:"half",body:new ReadableStream({start(c){c.enqueue(new Uint8Array([0]));c.close();}})});
    assert.equal((await storageCheck(r,env,u.fetch,async ms=>assert.equal(ms,12000))).status,400);
    assert.equal(u.calls.length,0);
  }
});

test("failed, locked and stalled request streams fail closed without contacting Supabase",async()=>{
  const u=upstream();
  const broken=request({duplex:"half",body:new ReadableStream({start(c){c.error(new Error("synthetic read failure"));}})});
  assert.equal((await storageCheck(broken,env,u.fetch)).status,400);
  const locked=request({duplex:"half",body:new ReadableStream({start(c){c.close();}})});
  const reader=locked.body.getReader();
  assert.equal((await storageCheck(locked,env,u.fetch)).status,400);
  reader.releaseLock();
  let cancelled=false;
  const stalled=request({duplex:"half",body:new ReadableStream({cancel(){cancelled=true;}})});
  const start=Date.now();
  assert.equal((await storageCheck(stalled,env,u.fetch)).status,400);
  assert.ok(Date.now()-start<5000);
  assert.equal(cancelled,true);
  assert.equal(u.calls.length,0);
});

test("an expired link that still serves the file cannot pass",async()=>{
  const u=upstream({expiredAllowed:true});
  const result=await storageCheck(request(),env,u.fetch,async ms=>assert.equal(ms,12000));
  assert.equal(result.body.ok,false);
  assert.equal(result.body.checks.expiredDenied,false);
  assert.equal(u.files.size,0);
});
