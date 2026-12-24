/* global URL, Request, Response */
import test from "node:test";
import assert from "node:assert/strict";
import {previewAccount,previewScope,editorPreview} from "../preproduction/cloudflare-check/editor-preview.mjs";
const id="196b6c0f-5554-4385-aa13-0a89d3641ffa",pid="c3dcd992-7748-46ae-b1a3-4ccc1acdeafc";
const allowed={id:pid,title:"[PRÉPROD] Test",share_mode:"none"};
test("isolated preview permits only exact fixture identities and explicitly labeled private UUID projects",()=>{
  assert.equal(previewAccount({id,email:"test-a@example.com"}),true);
  assert.equal(previewAccount({id,email:"test-b@example.com"}),false);
  assert.equal(previewAccount({id:"else",email:"test-a@example.com"}),false);
  assert.equal(previewScope.allowsProject(allowed),true);
  for(const p of [{...allowed,id:"vdcrafts-preprod-fixture-a"},{...allowed,title:"Real project"},{...allowed,share_mode:"view"}])assert.equal(previewScope.allowsProject(p),false);
  assert.equal(previewScope.allowsCommand({action:"create",metadata:{title:allowed.title}}),true);
  assert.equal(previewScope.allowsCommand({action:"save",id:pid,metadata:{title:"Other"}}),false);
  assert.equal(previewScope.allowsCommand({action:"create",metadata:{title:allowed.title,owner_id:id}}),false);
  assert.equal(previewScope.allowsCommand({action:"purge",id:pid}),false);
});
test("static preview assets use a fixed binding path, no caller cookies, no index or cache",async()=>{
  const request=new Request("https://preview.example/editor-preview/?secret=not-forwarded",{headers:{Cookie:"no"}});
  const response=await editorPreview(request,{EDITOR_ASSETS:{fetch:async r=>{
    assert.equal(new URL(r.url).pathname,"/index.html");
    assert.equal(new URL(r.url).search,"");
    assert.equal(r.headers.get("cookie"),null);
    return new Response("html",{headers:{"Content-Type":"text/html"}});
  }}},null);
  assert.equal(response.status,200);
  assert.equal(response.headers.get("x-robots-tag"),"noindex, nofollow");
  assert.equal(response.headers.get("cache-control"),"no-store");
  assert.equal(await editorPreview(new Request("https://preview.example/editor-preview/not-allowed"),{},null),null);
  const api=await editorPreview(new Request("https://preview.example/api/vdcrafts/projects",{method:"POST"}),{},null);
  assert.equal(api.status,503);
});
