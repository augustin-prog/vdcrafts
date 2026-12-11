import assert from "node:assert/strict";
import { displayExact, scientificResult, powerDetails, mathViewHeight } from "../src/lib/editor/mathRows.js";
assert.equal(displayExact("35/2"),"17.5");
assert.equal(displayExact("35/2",false),"35/2");
assert.equal(displayExact("1/3"),"1/3");
assert.equal(displayExact("?"),"?");
assert.equal(displayExact("-1/8"),"-0.125");
assert.deepEqual(scientificResult("8"),{coefficient:"8",exponent:0,approx:false});
assert.deepEqual(scientificResult("243"),{coefficient:"2.43",exponent:2,approx:false});
assert.deepEqual(scientificResult("1/1000"),{coefficient:"1",exponent:-3,approx:false});
assert.deepEqual(scientificResult("-1/3"),{coefficient:"−3.333333",exponent:-1,approx:true});
assert.deepEqual(scientificResult("0"),{coefficient:"0",exponent:0,approx:false});
assert.equal(powerDetails("3","5").value,"243");
assert.equal(powerDetails("4","2").rootExact,true);
assert.equal(powerDetails("1/4","2").rootValue,"1/2");
assert.equal(powerDetails("4/9","2").rootValue,"2/3");
assert.equal(powerDetails("2","3").rootValue,null);
assert.equal(powerDetails("2","3").rootExact,false);
assert.equal(powerDetails("-2","3").root,null);
for(const [kind,min,max] of [["place",1,6],["fraction",1,6],["power",1,6],["calc",2,8],["divisibility",2,8],["line",2,12],["ratio",2,8]]){
 for(let count=min;count<=max;count++){
  const h=mathViewHeight(kind,count);
  assert.ok(Number.isFinite(h)&&h>0);
  if(count>min)assert.ok(h>=mathViewHeight(kind,count-1));
  if(kind==="fraction")assert.ok(55+(count-1)*124+109<h);
  if(kind==="calc")assert.ok(100+(count-2)*30<h-62);
  if(kind==="divisibility")assert.ok(68+(count-1)*32<h-65);
  if(kind==="power")assert.ok(54+(count-1)*112+82<h);
 }
}
console.log("Layout and exact formatting tests passed");
