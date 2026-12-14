import test from "node:test";
import assert from "node:assert/strict";
import { makeScale, readScale, scaledLength, scaleFrame } from "../src/lib/editor/scale.js";

test("calibration maps document coordinates to real measurements",()=>{
  const scale=makeScale(100,2,"m");
  assert.equal(scaledLength(250,scale),5);
  assert.deepEqual(scaleFrame({w:250,h:125,rotation:90},scale),{width:5,height:2.5});
  assert.equal(scaledLength(0,scale),0);
});
test("calibrations are independent of zoom and support metric units",()=>{
  for(const unit of ["mm","cm","m","km"]) assert.equal(scaledLength(50,makeScale(100,1,unit)),0.5);
});
test("invalid and legacy calibration fails closed",()=>{
  for(const v of [0,-1,Infinity,NaN,"100",null,1e15]) assert.equal(makeScale(v,1,"m"),null);
  assert.equal(makeScale(100,1,"px"),null);
  assert.equal(readScale(undefined),null);
  assert.equal(scaleFrame({w:100,h:50},null),null);
  assert.equal(scaledLength(-10,makeScale(100,1,"m")),null);
});
