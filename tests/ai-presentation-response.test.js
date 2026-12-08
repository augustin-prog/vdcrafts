import test from "node:test";
import assert from "node:assert/strict";
import { parsePresentationReply, hasCompleteLayout, layoutResponseSchema } from "../src/lib/ai-presentation-response.js";

const original = [{id:"p1",elements:[{id:"e1"},{id:"e2",locked:true},{id:"e3",visible:false}]},{id:"p2",elements:[]}];
const element = {id:"e1",x:10,y:20,w:200,h:100};
const result = {pages:[{id:"p1",elements:[element]},{id:"p2",elements:[]}]};
test("Base44 structured object", () => assert.equal(parsePresentationReply(result), result));
test("legacy JSON string", () => assert.deepEqual(parsePresentationReply(JSON.stringify(result)),result));
test("legacy text response", () => assert.deepEqual(parsePresentationReply({text:JSON.stringify(result)}),result));
test("valid layout excludes locked and hidden elements", () => assert.equal(hasCompleteLayout(result,original),true));
test("missing page is rejected", () => assert.equal(hasCompleteLayout({pages:[result.pages[0]]},original),false));
test("wrong element is rejected", () => assert.equal(hasCompleteLayout({pages:[{id:"p1",elements:[{...element,id:"e2"}]},result.pages[1]]},original),false));
test("duplicate page is rejected", () => assert.equal(hasCompleteLayout({pages:[result.pages[0],result.pages[0]]},original),false));
test("invalid size is rejected", () => assert.equal(hasCompleteLayout({pages:[{id:"p1",elements:[{...element,w:0}]},result.pages[1]]},original),false));
test("missing coordinate is rejected", () => assert.equal(hasCompleteLayout({pages:[{id:"p1",elements:[{id:"e1",x:10,y:20,w:200}]},result.pages[1]]},original),false));
test("schema requires geometry and ids", () => assert.deepEqual(layoutResponseSchema.properties.pages.items.properties.elements.items.required,["id","x","y","w","h"]));
