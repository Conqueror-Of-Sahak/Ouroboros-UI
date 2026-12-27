const test = require('node:test');
const assert = require('node:assert/strict');
const {step,normalise} = require(require('./web-path.cjs')+'/flasks-core.js');
function packet(count, percent=0, max_slots=3, typeIndex=0){return {count,percent,max_slots,typeIndex};}
test('an initial snapshot never triggers a consumption or refill flash',()=>{
  const first=step(null,packet(2,.6),true);
  assert.equal(first.fill,2.6/3); assert.equal(first.used,false); assert.equal(first.refilled,false);
});
test('confirmed consumption glows, including the last charge',()=>{
  const first=step(null,packet(2),true), used=step(first,packet(1,.2),false), empty=step(used,packet(0,0),false);
  assert.equal(used.used,true); assert.equal(used.fill,1.2/3);
  assert.equal(empty.used,true); assert.equal(empty.count,0); assert.equal(empty.fill,0);
});
test('the next charge refills only to authoritative progress and never invent a charge',()=>{
  let s=step(null,packet(0,0),true);
  for(const progress of [0,.02,.15,.44,.87,.999]) {
    s=step(s,packet(0,progress),false);
    assert.equal(s.fill,progress/3); assert.equal(s.count,0); assert.equal(s.refilled,false);
  }
  const ready=step(s,packet(1,0),false);
  assert.equal(ready.fill,1/3); assert.equal(ready.refilled,true); assert.equal(ready.used,false);
});
test('paused regeneration and repeated packets do not drift or repeat glow',()=>{
  const first=step(null,packet(1),true);
  let s=step(first,packet(0,.37),false);
  for(let i=0;i<1000;i++) {
    s=step(s,packet(0,.37),false);
    assert.equal(s.fill,.37/3); assert.equal(s.used,false); assert.equal(s.refilled,false);
  }
});
test('save changes and capacity changes are not consumption events',()=>{
  const first=step(null,packet(3),true);
  assert.equal(step(first,packet(0),true).used,false);
  assert.equal(step(first,packet(1,0,1),false).used,false);
});
test('four native indices match health, stamina, magicka, and other',()=>{
  for(let i=0;i<4;i++) assert.equal(normalise(packet(1,0,3,i)).type,i);
});
test('disabled, malformed and hostile packets cannot produce invalid CSS fill or charges',()=>{
  for(const value of [null,{},packet(1,NaN),packet(1,Infinity),packet(1,0,-3),packet(1,0,3,4),packet('2'),packet(1,0,3,'0')])
    assert.equal(normalise(value),null);
  const disabled=normalise(packet(7,.6,0)); assert.equal(disabled.available,false); assert.equal(disabled.count,0);
  assert.equal(normalise(packet(-5,-2)).fill,0);
  assert.equal(normalise(packet(15,2)).count,3);
});

test('an explicitly disabled flask cannot glow or present a ready charge',()=>{const p=packet(0,.4);p.enabled=false;assert.equal(normalise(p).available,false);});
test('partial refills animate while other ready charges remain',()=>{const s=step(null,packet(2,.3),true);assert.equal(s.fill,2.3/3);assert.equal(s.count,2);assert.equal(step(s,packet(2,.6),false).fill,2.6/3);assert.equal(step(s,packet(3,0),false).fill,1);});

test('three real charges drain by thirds and only the final use empties the body',()=>{
 let s=step(null,packet(3,0),true);assert.equal(s.fill,1);
 s=step(s,packet(2,0),false);assert.equal(s.fill,2/3);
 s=step(s,packet(1,0),false);assert.equal(s.fill,1/3);
 s=step(s,packet(0,0),false);assert.equal(s.fill,0);
});
