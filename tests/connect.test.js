import test from "node:test";
import assert from "node:assert/strict";
import {sharedDocument} from "../src/lib/shared-view.js";
const doc={settings:{width:100,height:100},pages:[{id:"p",layers:[{id:"l"}],elements:[{id:"e",type:"text",text:"Known",connectSource:{projectId:"private",pageId:"a",elementId:"b"}}]}]};
test("retired Connect metadata is stripped from shared documents without losing text",()=>{const result=sharedDocument(doc);assert.equal(result.pages[0].elements[0].connectSource,undefined);assert.equal(result.pages[0].elements[0].text,"Known");assert.ok(doc.pages[0].elements[0].connectSource);});
