import test from "node:test";
import assert from "node:assert/strict";
import { animationSequenceStyle, animationEnd, createRuntime, runtimeFromStep, runActions, saveRuntimePage } from "../src/lib/editor/runtime.js";
test("multiple animations keep individual delays, duration and repeat; seek pauses the shared clock",()=>{
 const a=[{kind:"slideIn",delay:800,duration:400,repeat:3},{kind:"fadeIn",delay:0,duration:500}];
 const s=animationSequenceStyle(a,{elapsed:300,paused:true});
 assert.equal(s.animationName,"ec-fadeIn, ec-slideIn");
 assert.equal(s.animationDelay,"-300ms, 500ms");
 assert.equal(s.animationDuration,"500ms, 400ms");
 assert.equal(s.animationFillMode,"both, forwards");
 assert.equal(s.animationPlayState,"paused");
 assert.equal(animationEnd(a[0]),2000);
 assert.equal(animationSequenceStyle([]),undefined);
});
test("saved presentation state includes text colors, layer opacity, visibility and editable annotations",()=>{
 const p={layers:[{id:"l",visible:true,opacity:1}],elements:[{id:"t",type:"text",style:{fill:"red",textColor:"red"},x:0,y:0}]};
 const runtime=runtimeFromStep({snapshot:{layers:[{id:"l",visible:false,opacity:.4}],elements:[]}});
 const next=runActions(runtime,[{type:"setColor",target:"t",value:"blue"}],p).runtime;
 next.extra=[{id:"draw",type:"draw"}];
 const result=saveRuntimePage(p,next,()=>"annotations");
 assert.equal(result.elements[0].style.textColor,"blue");
 assert.equal(result.layers[0].visible,false);
 assert.equal(result.layers[0].opacity,.4);
 assert.equal(result.elements[1].layerId,"annotations");
 assert.equal(result.layers[1].visible,true);
});
test("image popup retains the private reference without storing a signed URL",()=>{
 const p={elements:[{id:"i",type:"image",fileUri:"private-file"}],layers:[]};
 const result=runActions(createRuntime(),[{type:"popup",target:"i"}],p);
 assert.equal(result.runtime.popup.fileUri,"private-file");
 assert.equal(result.runtime.popup.image,undefined);
});
