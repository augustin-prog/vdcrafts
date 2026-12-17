import test from "node:test";
import assert from "node:assert/strict";
import { parsePresentationReply, hasCompleteLayout, layoutResponseSchema, isLayoutEditable, safeLayoutGeometry } from "../src/lib/ai-presentation-response.js";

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

test("layout excludes objects on locked and invisible layers", () => {
  const page={id:"p",layers:[{id:"l",locked:true},{id:"h",visible:false}],elements:[{id:"a",layerId:"l"},{id:"b",layerId:"h"},{id:"c"}]};
  assert.equal(isLayoutEditable(page.elements[0],page),false);
  assert.equal(isLayoutEditable(page.elements[1],page),false);
  assert.equal(hasCompleteLayout({pages:[{id:"p",elements:[{...element,id:"c"}]}]},[page]),true);
});
test("image proportions and rotated bounds are preserved", () => {
  const g=safeLayoutGeometry({type:"image",w:400,h:200,rotation:45},{x:900,y:900,w:300,h:300},320,240);
  assert.ok(Math.abs(g.w/g.h-2)<1e-8);
  const half=(g.w+g.h)/Math.sqrt(8);
  assert.ok(g.x+g.w/2+half<=320+1e-8);
  assert.ok(g.y+g.h/2+half<=240+1e-8);
});
test("resizing a drawn line rescales local path points", () => {
  const g=safeLayoutGeometry({type:"line",w:100,h:50,points:[{x:100,y:50}]},{x:0,y:0,w:200,h:100},500,500);
  assert.deepEqual(g.points,[{x:200,y:100}]);
});
