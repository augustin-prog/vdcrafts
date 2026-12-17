import test from "node:test";
import assert from "node:assert/strict";
import {copyPage, copyElements, preservePageLinks, preserveStepLinks} from "../src/lib/editor/document-edits.js";
import {computeFormatChange, presetBounds} from "../src/lib/editor/formatChange.js";
let n=0; const uid=()=>"new"+(++n);
const page={id:"p",name:"Page",layers:[{id:"l",opacity:.5}],elements:[
{id:"t",type:"table",x:1,y:2,w:30,h:40,layerId:"l",groupId:"g"},
{id:"c",type:"chart",x:2,y:4,w:30,h:40,layerId:"l",groupId:"g",chart:{sourceTableId:"t"},interactions:[{id:"i",trigger:"step",step:1,actions:[{id:"a",type:"show",targets:["t"]},{id:"b",type:"toggleLayer",layerId:"l"}]}]},
],steps:[{id:"s",snapshot:{elements:[{id:"t",x:9}],layers:[{id:"l",visible:true}]}}]};
test("duplicating page remaps chart, groups, interactions and snapshots",()=>{
 const copy=copyPage(page,uid),[t,c]=copy.elements;
 assert.notEqual(copy.id,page.id); assert.notEqual(t.id,"t");
 assert.equal(c.chart.sourceTableId,t.id); assert.equal(c.groupId,t.groupId); assert.notEqual(c.groupId,"g");
 assert.equal(c.interactions[0].actions[0].targets[0],t.id);
 assert.equal(c.interactions[0].actions[1].layerId,copy.layers[0].id);
 assert.equal(copy.steps[0].snapshot.elements[0].id,t.id);
 assert.equal(copy.steps[0].snapshot.layers[0].id,copy.layers[0].id);
 assert.equal(page.elements[1].chart.sourceTableId,"t");
});
test("paste into another page attaches to destination layer and preserves internal chart link",()=>{
 const [t,c]=copyElements(page.elements,{uid,targetLayers:[{id:"dest"}],samePage:false,offset:32});
 assert.equal(t.layerId,"dest");assert.equal(c.chart.sourceTableId,t.id);assert.equal(c.groupId,t.groupId);assert.notEqual(c.groupId,"g");assert.equal(t.x,33);
 const [only]=copyElements([page.elements[1]],{uid,targetLayers:[{id:"dest"}],samePage:false});
 assert.equal(only.chart.sourceTableId,undefined);
});
test("page links follow destination identity on reorder and are cleared on deletion",()=>{
 const a={id:"a",elements:[{quiz:{gotoCorrect:1,gotoWrong:0},interactions:[{actions:[{type:"gotoPage",value:1}]}]}]},b={id:"b",elements:[]};
 const reordered=preservePageLinks([a,b],[b,a])[1].elements[0];
 assert.equal(reordered.quiz.gotoCorrect,0);assert.equal(reordered.quiz.gotoWrong,1);assert.equal(reordered.interactions[0].actions[0].value,0);
 const deleted=preservePageLinks([a,b],[a])[0].elements[0];assert.equal(deleted.quiz.gotoCorrect,null);assert.deepEqual(deleted.interactions[0].actions,[]);
});
test("step deletion adjusts triggers and destinations",()=>{
 const p={steps:[{}, {}, {}],elements:[{interactions:[{trigger:"step",step:2,actions:[{type:"gotoStep",value:1},{type:"gotoStep",value:2}]},{trigger:"step",step:1,actions:[]}]}]};
 const next=preserveStepLinks(p,1);assert.equal(next.steps.length,2);assert.equal(next.elements[0].interactions.length,1);assert.equal(next.elements[0].interactions[0].step,1);assert.equal(next.elements[0].interactions[0].actions[0].value,1);
});
test("format changes move the frame without translating local drawing points twice",()=>{
 const el={x:100,y:100,w:100,h:50,points:[{x:0,y:0},{x:100,y:50}]};
 const doc={settings:{width:400,height:400},pages:[{elements:[el]}]};
 const center=computeFormatChange(doc,{width:800,height:800,mode:"center"}).doc.pages[0].elements[0];
 assert.equal(center.x,300);assert.deepEqual(center.points,el.points);
 const scale=computeFormatChange(doc,{width:800,height:800,mode:"scale"}).doc.pages[0].elements[0];
 assert.deepEqual(scale.points,[{x:0,y:0},{x:200,y:100}]);
 const bounds=presetBounds([{...el,rotation:90}]);assert.ok(Math.abs(bounds.w-50)<1e-8);assert.ok(Math.abs(bounds.h-100)<1e-8);
});
