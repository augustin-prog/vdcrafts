import test from "node:test";
import assert from "node:assert/strict";
import {assertRecordMatch,checkedRows,assertAdminUser} from "../src/lib/access-checks.js";
test("record ownership and identifier",()=>{assert.equal(assertRecordMatch({id:"r",user_id:"a"},{user_id:"a"}).id,"r");assert.throws(()=>assertRecordMatch({id:"r",user_id:"b"},{user_id:"a"}));assert.throws(()=>assertRecordMatch(null,{user_id:"a"}));assert.throws(()=>assertRecordMatch({user_id:"a"},{user_id:"a"}));});
test("filtered rows fail closed",()=>{assert.deepEqual(checkedRows({items:[]},{user_id:"a"}),[]);assert.throws(()=>checkedRows({items:[{id:"r",user_id:"b"}]},{user_id:"a"}));assert.throws(()=>checkedRows({},{}));});
test("admin requires authenticated identity",()=>{assert.doesNotThrow(()=>assertAdminUser({id:"a",role:"admin"}));assert.throws(()=>assertAdminUser({id:"a",role:"user"}));assert.throws(()=>assertAdminUser({role:"admin"}));assert.throws(()=>assertAdminUser(null));});
