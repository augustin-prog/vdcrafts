import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const admin={user_condition:{role:"admin"}};
const ownOrAdmin={$or:[{"data.user_id":"{{user.id}}"},admin]};
function rls(name){return JSON.parse(readFileSync(new URL("../base44/entities/"+name+".jsonc",import.meta.url),"utf8")).rls;}
test("sensitive entities cannot be read or changed directly by ordinary clients",()=>{
  for(const name of ["Project","PersonalComponent","LearningProgress","CommunityProfile","CommunityTemplate","CommunityReaction","ContactMessage","PlatformConfig","BillingEvent"]){
    const rules=rls(name);
    for(const action of ["read","create","update","delete"])assert.deepEqual(rules[action],admin,name+" "+action);
  }
});
test("billing entities allow owner reads and administrator-only writes",()=>{
  for(const name of ["Subscription","Invoice","UsageCounter"]){
    const rules=rls(name);
    assert.deepEqual(rules.read,ownOrAdmin,name+" read");
    for(const action of ["create","update","delete"])assert.deepEqual(rules[action],admin,name+" "+action);
  }
});
test("public resource catalog cannot be edited by ordinary clients",()=>{
  const rules=rls("Ressource");assert.deepEqual(rules.read,{});
  for(const action of ["create","update","delete"])assert.deepEqual(rules[action],admin,action);
});
