import test from "node:test";
import assert from "node:assert/strict";
import { createSaveCoordinator, isSaveRateLimit } from "../src/lib/editor/save-coordinator.js";
function harness({fail=[]}={}){
 let time=0,dirty=true,version=1,errors=0,attempts=0;const writes=[],starts=[];
 const coordinator=createSaveCoordinator({read:()=>dirty?{version}:null,write:async s=>{attempts++;starts.push(time);if(fail.length)throw fail.shift();writes.push(s.version);},onSaving:()=>{},onSaved:s=>{if(s.version===version)dirty=false;},onError:()=>{errors++;},now:()=>time,sleep:async ms=>{time+=ms;}});
 return {coordinator,writes,starts,edit(){version++;dirty=true;},state:()=>({dirty,errors,attempts,time})};
}
test("classifies only rate limit failures",()=>{assert.equal(isSaveRateLimit({status:429}),true);assert.equal(isSaveRateLimit(new Error("Rate limit exceeded: entity_list")),true);assert.equal(isSaveRateLimit({status:403}),false);});
test("coalesces repeated clean saves and spaces writes",async()=>{const h=harness();await Promise.all([h.coordinator.request(),h.coordinator.request(),h.coordinator.request()]);assert.equal(h.writes.length,1);await h.coordinator.request();assert.equal(h.writes.length,1);h.edit();await h.coordinator.request();assert.ok(h.starts[1]-h.starts[0]>=5000);});
test("one retry after 429 and no endless retry",async()=>{const h=harness({fail:[{status:429}]});assert.equal(await h.coordinator.request(),true);assert.equal(h.state().attempts,2);const f=harness({fail:[{status:429},{status:429}]});assert.equal(await f.coordinator.request(),false);assert.equal(f.state().attempts,2);assert.equal(f.state().dirty,true);});
test("permission failure is not retried",async()=>{const h=harness({fail:[{status:403}]});assert.equal(await h.coordinator.request(),false);assert.equal(h.state().attempts,1);assert.equal(h.state().dirty,true);});
test("in-flight edits save only newest requested revision",async()=>{let release,version=1,dirty=true,time=0,writes=[];const pending=new Promise(resolve=>release=resolve);const worker=createSaveCoordinator({read:()=>dirty?{version}:null,write:async s=>{writes.push(s.version);if(s.version===1)await pending;},onSaving:()=>{},onSaved:s=>{if(s.version===version)dirty=false;},onError:()=>{},now:()=>time,sleep:async ms=>{time+=ms;}});const first=worker.request();version=2;dirty=true;const second=worker.request();version=3;worker.request();release();await Promise.all([first,second]);assert.deepEqual(writes,[1,3]);assert.equal(dirty,false);});
