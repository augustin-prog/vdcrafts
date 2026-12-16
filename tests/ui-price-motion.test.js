import test from "node:test";
import assert from "node:assert/strict";
import {nextPriceCent,priceFrame,formatAnimatedMoney,magneticOffset} from "../src/lib/ui-price-motion.js";
test("EUR prices move exactly one cent in both directions and finish at the target",()=>{
 let p=299;for(let i=0;i<50;i++){const n=nextPriceCent(p,249);assert.equal(n,p-1);p=n;}assert.equal(p,249);for(let i=0;i<50;i++){const n=nextPriceCent(p,299);assert.equal(n,p+1);p=n;}assert.equal(p,299);assert.equal(nextPriceCent(nextPriceCent(277,249),299),277);assert.equal(nextPriceCent(299,299),299);assert.equal(priceFrame(0,299,1100),299);assert.equal(priceFrame(299,0,550),150);
 assert.match(formatAnimatedMoney(280,"EUR","fr"),/2,80/);assert.match(formatAnimatedMoney(299,"EUR","en"),/2\.99/);
});
test("magnetic movement is centered and clamped without affecting the hit target",()=>{assert.deepEqual(magneticOffset(50,20,100,40),{x:0,y:0});assert.deepEqual(magneticOffset(100,40,100,40),{x:10,y:6.5});assert.deepEqual(magneticOffset(-200,200,100,40),{x:-10,y:6.5});});
