import test from "node:test";
import assert from "node:assert/strict";
import {DESIGN,META,checkedPosition,stateAt,validateTravelEnvelope} from "./model.mjs";

test("参数化组件元数据明确版本、来源、端口和单位",()=>{
 assert.equal(META.id,"precision-servo-stage");
 assert.match(META.sourceNotes,/educational|concept|not based/i);
 assert.ok(META.ports.some(p=>p.direction==="in"));
 assert.ok(META.ports.some(p=>p.direction==="out"));
 assert.equal(META.parameters.positionMm.max,DESIGN.travelMm);
});
test("零点、中点、终点使用单一真值驱动位置、状态和读数",()=>{
 const zero=stateAt(0),middle=stateAt(44,44),end=stateAt(DESIGN.travelMm);
 assert.equal(zero.phase,"limit");
 assert.equal(end.phase,"limit");
 assert.equal(middle.phase,"aligned");
 assert.equal(middle.carriageX-zero.carriageX,44);
 assert.equal(end.carriageX-zero.carriageX,DESIGN.travelMm);
 assert.equal(end.travelPercent,100);
 assert.match(middle.readout,/X 44\.0 mm/);
});
test("运行和静止判断分离，不通过随机时间伪造测试进度",()=>{
 const moving=stateAt(32,56,3.5);
 assert.equal(moving.phase,"moving");
 assert.equal(moving.targetMm,56);
 assert.equal(moving.speedMmS,3.5);
 assert.equal(stateAt(32,32,0).phase,"idle");
 assert.deepEqual(stateAt(32,56,3.5),stateAt(32,56,3.5));
});
test("越界、非数字、无限数、负速度严格拒绝",()=>{
 for(const bad of [-0.1,88.1,Infinity,-Infinity,NaN,"44",null,undefined])
  assert.throws(()=>checkedPosition(bad),{name:"RangeError"});
 for(const speed of [-1,NaN,Infinity])assert.throws(()=>stateAt(44,44,speed),{name:"RangeError"});
 for(const target of [-1,90])assert.throws(()=>stateAt(44,target),{name:"RangeError"});
});
test("全行程每 0.5 毫米的滑台实体不得侵入两端机械止挡",()=>{
 assert.deepEqual(validateTravelEnvelope(),[]);
 const s0=stateAt(0).carriageX, s1=stateAt(DESIGN.travelMm).carriageX;
 assert.ok(s0-DESIGN.carriageHalfWidth>DESIGN.leftStopX+DESIGN.endClearanceMm);
 assert.ok(s1+DESIGN.carriageHalfWidth<DESIGN.rightStopX-DESIGN.endClearanceMm);
});
