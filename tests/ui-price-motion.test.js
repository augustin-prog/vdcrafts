import test from "node:test";
import assert from "node:assert/strict";
import {nextPriceCent,priceFrame,formatAnimatedMoney,magneticOffset,PRICE_MOTION_DURATION_MS} from "../src/lib/ui-price-motion.js";
test("EUR prices move exactly one cent in both directions and finish at the target",()=>{
 let p=299;for(let i=0;i<50;i++){const n=nextPriceCent(p,249);assert.equal(n,p-1);p=n;}assert.equal(p,249);for(let i=0;i<50;i++){const n=nextPriceCent(p,299);assert.equal(n,p+1);p=n;}assert.equal(p,299);assert.equal(nextPriceCent(nextPriceCent(277,249),299),277);assert.equal(nextPriceCent(299,299),299);assert.equal(priceFrame(0,299,PRICE_MOTION_DURATION_MS),299);assert.equal(priceFrame(299,0,PRICE_MOTION_DURATION_MS/2),150);
 assert.match(formatAnimatedMoney(280,"EUR","fr"),/2,80/);assert.match(formatAnimatedMoney(299,"EUR","en"),/2\.99/);
});
test("magnetic movement is centered and clamped without affecting the hit target",()=>{assert.deepEqual(magneticOffset(50,20,100,40),{x:0,y:0});assert.deepEqual(magneticOffset(100,40,100,40),{x:10,y:6.5});assert.deepEqual(magneticOffset(-200,200,100,40),{x:-10,y:6.5});});

test("every nonzero price transition targets exactly 1.25 seconds, in either direction",()=>{
 const duration=PRICE_MOTION_DURATION_MS;
 assert.equal(duration,1250);
 for(const [a,b] of [[299,298],[299,249],[799,699],[799,749],[0,299],[0,799]]){
  for(const [from,to] of [[a,b],[b,a]]){
   assert.equal(priceFrame(from,to,0),from);
   assert.notEqual(priceFrame(from,to,duration-1),to);
   assert.equal(priceFrame(from,to,duration),to);
   assert.equal(priceFrame(from,to,duration+100),to);
   let last=from;
   for(let ms=16;ms<duration;ms+=16){
    const value=priceFrame(from,to,ms);
    assert.ok(Number.isInteger(value));
    assert.ok(to>from?value>=last&&value<=to:value<=last&&value>=to);
    if(Math.abs(to-from)<=50)assert.ok(Math.abs(value-last)<=1);
    last=value;
   }
  }
 }
 const interrupted=priceFrame(299,249,500);
 assert.equal(priceFrame(interrupted,299,0),interrupted);
 assert.equal(priceFrame(interrupted,299,duration),299);
});
