import test from 'node:test';
import assert from 'node:assert/strict';
import {createSharedReadEdgeLimiter} from '../src/lib/supabase-share-rate-limit.server.js';
const key='a'.repeat(64),req=new Request('https://preview.example.com/api/vdcrafts/shared-file');
function fixture({global=true,client=true,identity=key}={}){
 const calls=[];
 const make=(name,value)=>({limit:async args=>{calls.push([name,args]);if(value instanceof Error)throw value;return {success:value};}});
 const guard=createSharedReadEdgeLimiter({clientBinding:make('client',client),locationBinding:make('location',global),resolveTrustedClientKey:()=>identity});
 return{calls,guard};
}
test('checks a shared location budget and one trusted client key',async()=>{
 const s=fixture();assert.equal(await s.guard(req),true);
 assert.deepEqual(s.calls,[['location',{key:'shared-read-all'}],['client',{key:'shared-read-'+key}]]);
});
test('refuses exhausted location and network budgets',async()=>{
 const s=fixture({global:false});assert.equal(await s.guard(req),false);assert.equal(s.calls.length,1);
 assert.equal(await fixture({client:false}).guard(req),false);
});
test('missing configuration, untrusted key and provider failure fail closed',async()=>{
 assert.throws(()=>createSharedReadEdgeLimiter(),/unavailable/);
 for(const opts of [{identity:null},{identity:'192.0.2.1'},{global:undefined,client:null},{client:new Error('failed')}]){
  await assert.rejects(fixture(opts).guard(req));
 }
});
