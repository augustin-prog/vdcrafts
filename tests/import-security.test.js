import test from "node:test";
import assert from "node:assert/strict";
import { assertSafeDocumentTree, parseSafeJSON } from "../src/lib/document-security.js";
import { boundedContentBytes } from "../src/lib/project-security.js";
import { rasterKind, checkImportSize, readImportedJSON, isStaticSvgAttribute } from "../src/lib/editor/import-security.js";
test("normal nested content and legacy empty project accepted",()=>{const doc={pages:[{elements:[{text:"constructor",style:{fill:"#123456"}}],layers:[]}],settings:{width:1280,height:720}};assert.equal(assertSafeDocumentTree(doc),doc);assert.ok(boundedContentBytes(doc)>0);assert.equal(boundedContentBytes({}),2);});
test("dangerous nested JSON keys refused on import and save",()=>{for(const key of ["__proto__","constructor","prototype"]){const raw='{"pages":[{"'+key+'":{}}]}';assert.throws(()=>parseSafeJSON(raw));assert.throws(()=>boundedContentBytes(JSON.parse(raw)));}});
test("deep and cyclic input refused before serialization",()=>{let doc={};for(let i=0;i<100;i++)doc={nested:doc};assert.throws(()=>boundedContentBytes(doc),/complexe/);const cyclic={};cyclic.self=cyclic;assert.throws(()=>assertSafeDocumentTree(cyclic),/complexe/);});
test("file size checked before reading",()=>{assert.doesNotThrow(()=>checkImportSize({size:100},"svg","fr"));assert.throws(()=>checkImportSize({size:1000001},"svg","fr"));assert.throws(()=>checkImportSize({size:0},"image","en"));});
test("raster signatures only",()=>{assert.equal(rasterKind(Uint8Array.from([137,80,78,71,13,10,26,10])),"image/png");assert.equal(rasterKind(Uint8Array.from([255,216,255])),"image/jpeg");assert.equal(rasterKind(new TextEncoder().encode("<svg>")),null);});
test("SVG attributes fail closed for active and remote references",()=>{assert.equal(isStaticSvgAttribute("fill","url(#gradient)"),true);assert.equal(isStaticSvgAttribute("href","#local"),true);assert.equal(isStaticSvgAttribute("href","https://example.com/image"),false);assert.equal(isStaticSvgAttribute("onload","x"),false);assert.equal(isStaticSvgAttribute("style","fill:red"),false);assert.equal(isStaticSvgAttribute("fill","url(https://example.com/x)"),false);assert.equal(isStaticSvgAttribute("xml:base","https://example.com","http://www.w3.org/XML/1998/namespace"),false);});
test("invalid import structure refused",()=>{assert.throws(()=>readImportedJSON('{"features":[]}',"geojson"));assert.throws(()=>readImportedJSON('{"pages":{}}',"project"));assert.equal(readImportedJSON('{"type":"FeatureCollection","features":[{}]}',"geojson").features.length,1);});

test("raster MIME normalization accepts empty or generic labels, rejects spoofing", async () => {
  const { assertRasterFile } = await import("../src/lib/editor/import-security.js");
  const bytes = Uint8Array.from([137,80,78,71,13,10,26,10]);
  for (const type of ["", "application/octet-stream", "image/png"]) {
    assert.equal(await assertRasterFile(new Blob([bytes], {type}), "fr"), "image/png");
  }
  await assert.rejects(assertRasterFile(new Blob([bytes], {type:"image/jpeg"}), "fr"));
  await assert.rejects(assertRasterFile(new Blob(["<svg>"], {type:"image/png"}), "fr"));
});
test("image insertion preserves portrait, landscape and small images", async () => {
  const { fitImageSize } = await import("../src/lib/editor/image-import.js");
  assert.deepEqual(fitImageSize(1200, 600), {w:480,h:240});
  assert.deepEqual(fitImageSize(600, 1200), {w:180,h:360});
  assert.deepEqual(fitImageSize(100, 50), {w:100,h:50});
  assert.throws(() => fitImageSize(0, 100));
});

test("project import validates dimensions, unique ids, layers and element shape",()=>{
 const valid={settings:{width:1280,height:720},pages:[{id:"p",layers:[{id:"l"}],elements:[{id:"e",type:"shape",x:0,y:0,w:10,h:10,layerId:"l",style:{}}],steps:[]}]};
 assert.equal(readImportedJSON(JSON.stringify(valid),"project").pages.length,1);
 for(const mutate of [
  d=>d.settings.width=0,
  d=>d.pages[0].layers=[],
  d=>d.pages[0].elements[0].layerId="missing",
  d=>d.pages[0].elements[0].style=null,
  d=>d.pages[0].elements.push({...d.pages[0].elements[0]}),
  d=>d.pages.push({...d.pages[0]}),
  d=>d.pages[0].steps=[{}],
 ]){const d=JSON.parse(JSON.stringify(valid));mutate(d);assert.throws(()=>readImportedJSON(JSON.stringify(d),"project"));}
});
