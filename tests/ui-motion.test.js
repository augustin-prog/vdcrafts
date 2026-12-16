import test from "node:test";
import assert from "node:assert/strict";
import {countFrame,COUNT_DURATION,movePage,pageTransitionClass,presentationKey} from "../src/lib/ui-motion.js";
test("decorative counts converge exactly and do not animate fractional values",()=>{
 assert.equal(countFrame(0,20,0),0);
 assert.equal(countFrame(0,20,COUNT_DURATION),20);
 assert.equal(countFrame(20,3,COUNT_DURATION),3);
 assert.equal(countFrame(0,2.5,50),2.5);
 assert.ok(countFrame(0,20,100)>0&&countFrame(0,20,100)<=20);
});
test("slide transitions follow navigation, leaving other choices unchanged",()=>{
 const a={index:0,direction:"forward"},b=movePage(a,2),c=movePage(b,1);
 assert.equal(b.direction,"forward");assert.equal(c.direction,"backward");assert.equal(movePage(c,1),c);
 assert.equal(pageTransitionClass("slide",c.direction),"page-transition page-transition-slide-backward");
 assert.equal(pageTransitionClass("fade",c.direction),"page-transition page-transition-fade");
 assert.equal(pageTransitionClass("none","forward"),"");
});

test("count remains visible through the middle of the animation",()=>{assert.equal(COUNT_DURATION,850);assert.equal(countFrame(0,10,COUNT_DURATION/2),5);assert.equal(countFrame(0,1,COUNT_DURATION/4),0);assert.equal(countFrame(0,1,COUNT_DURATION*3/4),1);assert.equal(countFrame(10,0,COUNT_DURATION/2),5);});

test("presentation arrows work after button focus without stealing input or quiz activation",()=>{assert.equal(presentationKey("ArrowRight",{button:true}),"next-page");assert.equal(presentationKey("ArrowLeft",{button:true}),"previous-page");assert.equal(presentationKey(" ",{button:true}),null);assert.equal(presentationKey(" "),"next-step");assert.equal(presentationKey("ArrowLeft",{editing:true}),null);assert.equal(presentationKey("ArrowRight",{popup:true}),null);assert.equal(presentationKey("ArrowRight",{modified:true}),null);});
