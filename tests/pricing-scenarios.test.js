import test from "node:test";
import assert from "node:assert/strict";
import { DRAFT_INNOVATIONS } from "../src/lib/billing/pricing-scenarios.js";

test("allocation includes each of 13 remaining innovations with three bilingual scopes",()=>{
 assert.equal(DRAFT_INNOVATIONS.length,13);
 assert.equal(new Set(DRAFT_INNOVATIONS.map(i=>i.id)).size,13);
 assert.ok(!DRAFT_INNOVATIONS.some(i=>i.id==="connect"));
 for(const i of DRAFT_INNOVATIONS){
  assert.equal(i.levels.length,3);
  for(const l of i.levels) assert.ok(l.length===2&&l.every(t=>typeof t==="string"&&t.length>0));
 }
 for(const id of ["transform","zoom","replay","time","story"])assert.match(DRAFT_INNOVATIONS.find(i=>i.id===id).levels[0][0],/gratuit/);
});
