import {test} from "node:test";
import assert from "node:assert/strict";
import {writeOwnedSupabaseProject as write} from "../src/lib/supabase-project-write.server.js";
const cfg={url:"https://syntheticproject.supabase.co",publishableKey:"sb_publishable_"+"x".repeat(24),secretKey:"sb_secret_"+"z".repeat(24)};
const uid="12345678-0000-4000-8000-000000000001",sid="12345678-0000-4000-8000-000000000002";
const bearer="Bearer h."+Buffer.from(JSON.stringify({sub:uid,session_id:sid,role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".s";
const revision="2026-12-21T00:00:00.123456+00:00";
function stub({status=200,active=true,authStatus=200,body={id:"synthetic-project",updated_date:revision,page_count:1},network=false}={}){
  const calls=[];
  const fetch=async(url,o)=>{
    calls.push({url,o});assert.equal(new URL(url).origin,cfg.url);assert.equal(o.redirect,"error");assert.equal(o.cache,"no-store");
    if(url.endsWith("/auth/v1/user")){
      assert.equal(o.headers.apikey,cfg.publishableKey);assert.equal(o.headers.Authorization,bearer);
      return authStatus===200?Response.json({id:uid,email:"test@example.com",email_confirmed_at:"2026-01-01T00:00:00Z"}):new Response(null,{status:authStatus});
    }
    assert.equal(o.headers.apikey,cfg.secretKey);assert.equal(o.headers.Authorization,undefined);
    const data=JSON.parse(o.body);assert.equal(data.p_user_id,uid);assert.equal(data.p_session_id,sid);
    if(url.endsWith("/vdcrafts_active_session"))return Response.json(active);
    assert.ok(url.endsWith("/vdcrafts_write_project"));
    if(network)throw Error("private upstream error "+cfg.secretKey);
    return Response.json(body,{status});
  };
  return {calls,fetch};
}
const create={action:"create",metadata:{title:"  Test été  ",folder:"  Classe ",tags:["A"],allow_copy:false},content:{pages:[{"elements":[{}]}],text:"Été"}};
test("create sends normalized fields and compact UTF8 JSON, derives owner/session only through verified Auth",async()=>{
  const u=stub();assert.deepEqual(await write(bearer,cfg,create,u.fetch),{id:"synthetic-project",updated_date:revision,page_count:1});
  assert.equal(u.calls.length,3);
  assert.deepEqual(JSON.parse(u.calls.at(-1).o.body),{p_user_id:uid,p_session_id:sid,p_action:"create",p_project_id:null,p_revision:null,p_metadata:{title:"Test été",folder:"Classe",tags:["A"],allow_copy:false},p_content_json:JSON.stringify(create.content)});
});
test("save, metadata, trash and restore preserve exact microsecond revision and use allowlisted fields",async()=>{
  for(const [action,extra] of [["save",{content:{pages:[{}]}}],["metadata",{metadata:{favorite:true,folder:"A"}}],["trash",{}],["restore",{}]]){
    const u=stub();
    await write(bearer,cfg,{action,id:"synthetic-project",revision,...extra},u.fetch);
    const payload=JSON.parse(u.calls.at(-1).o.body);assert.equal(payload.p_revision,revision);assert.equal(payload.p_action,action);assert.equal(payload.p_project_id,"synthetic-project");
  }
});
test("rejects attempted owner, session, plan, counts, sharing, purge, input and revision overrides before network",async()=>{
  const u=stub();
  const invalid=[
    {...create,userId:uid},{...create,sessionId:sid},{...create,metadata:{...create.metadata,owner_id:uid}},
    {...create,metadata:{title:"A",content_bytes:0}},{...create,metadata:{title:"A",plan:"plus"}},
    {action:"metadata",id:"synthetic-project",revision,metadata:{share_mode:"edit"}},
    {action:"purge",id:"synthetic-project",revision},{action:["trash"],id:"synthetic-project",revision},
    {...create,metadata:{title:""}},{...create,metadata:{title:"A",tags:[3]}},
    {...create,content:{pages:[null]}},{...create,content:JSON.parse('{"__proto__":{}}')},
    {...create,content:{x:"x".repeat(10000000)}},
    {action:"save",id:"bad/id",revision,content:{}},{action:"save",id:"synthetic-project",revision:"yesterday",content:{}},
    {action:"save",id:"synthetic-project",revision},{action:"restore",id:"synthetic-project",revision,content:{}}
  ];
  for(const command of invalid)await assert.rejects(write(bearer,cfg,command,u.fetch),e=>e.status===400);
  assert.equal(u.calls.length,0);
});
test("visitors and revoked sessions cannot call project RPC",async()=>{
  const u=stub();await assert.rejects(write(null,cfg,create,u.fetch),e=>e.status===401);assert.equal(u.calls.length,0);
  for(const opts of [{active:false},{authStatus:401}]){
    const x=stub(opts);await assert.rejects(write(bearer,cfg,create,x.fetch),e=>e.status===401);assert.ok(x.calls.every(c=>!c.url.endsWith("/vdcrafts_write_project")));
  }
});
test("maps known conflict/quota/session errors without exposing raw upstream data",async()=>{
  for(const [status,body,expected] of [
    [409,{code:"PT409",message:"STALE_REVISION"},"STALE_REVISION"],
    [403,{code:"42501",message:"STORAGE_QUOTA"},"STORAGE_QUOTA"],
    [403,{code:"42501",message:"private data "+cfg.secretKey},"FORBIDDEN"],
    [401,{code:"PT401",message:"SESSION_REQUIRED"},"UNAUTHORIZED"],
    [503,{code:"PT503",message:"private details"},"WRITE_UNAVAILABLE"],
    [400,{code:"22023",message:"private details"},"INVALID_INPUT"]
  ]){const u=stub({status,body});await assert.rejects(write(bearer,cfg,create,u.fetch),e=>e.code===expected&&!e.message.includes(cfg.secretKey)&&!e.message.includes("private details"));}
});
test("wrong ID, invalid revision, malformed responses and upstream outage fail closed",async()=>{
  const command={action:"save",id:"synthetic-project",revision,content:{}};
  for(const options of [{body:{id:"foreign",updated_date:revision,page_count:1}},{body:{id:"synthetic-project",updated_date:"bad",page_count:1}},{body:{id:"synthetic-project",updated_date:revision}},{network:true}]){
    const u=stub(options);await assert.rejects(write(bearer,cfg,command,u.fetch),e=>e.status===503&&!e.message.includes(cfg.secretKey));
  }
});
