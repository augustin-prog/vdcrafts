import test from "node:test";
import assert from "node:assert/strict";
import {listConnectTextEntries,connectTextSnapshot,applyConnectText,withoutConnectSource} from "../src/lib/editor/connect.js";
import {sharedDocument} from "../src/lib/shared-view.js";
const ref={projectId:"source",pageId:"p",elementId:"e"};
const doc={settings:{width:100,height:100},pages:[{id:"p",layers:[{id:"l"}],elements:[{id:"e",type:"text",text:"Known",connectSource:{projectId:"private",pageId:"a",elementId:"b"}},{id:"img",type:"image",text:"private"}]}]};
test("text snapshots are explicit and cannot include media or references",()=>{assert.equal(listConnectTextEntries(doc).items.length,1);assert.deepEqual(connectTextSnapshot(doc,ref),{text:"Known"});assert.throws(()=>connectTextSnapshot(doc,{...ref,elementId:"img"}));assert.throws(()=>connectTextSnapshot(doc,{...ref,pageId:"wrong"}));});
test("manual update preserves style and requires unlocked text",()=>{const el={type:"text",text:"old",style:{fontSize:20}};const next=applyConnectText(el,ref,{text:"new"});assert.equal(next.text,"new");assert.equal(next.style,el.style);assert.deepEqual(next.connectSource,ref);assert.equal(el.text,"old");assert.throws(()=>applyConnectText({...el,locked:true},ref,{text:"new"}));});
test("public copy excludes private source metadata",()=>{assert.equal(withoutConnectSource(doc.pages[0].elements[0]).connectSource,undefined);assert.equal(sharedDocument(doc).pages[0].elements[0].connectSource,undefined);assert.equal(sharedDocument(doc).pages[0].elements[0].text,"Known");assert.ok(doc.pages[0].elements[0].connectSource);});
