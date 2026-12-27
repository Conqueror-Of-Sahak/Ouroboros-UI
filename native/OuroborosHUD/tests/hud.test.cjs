const test=require('node:test'),assert=require('node:assert/strict');
const core=require(require('./web-path.cjs')+'/hud-core.js');
const {resource,shout}=core;
test('TrueHUD supplies exact animated drain and penalty fractions',()=>{const v=resource(null,{value:.36,phantom:.81,penalty:.1,flash:.4,native:true},5,false);assert.equal(v.phantom,.81);assert.equal(v.value,.36);assert.equal(v.penalty,.1);assert.equal(v.native,true);});
test('missing TrueHUD still shows real health and a delayed damage trail',()=>{let s=resource(null,{value:1},0,true);s=resource(s,{value:.4},.033,false);assert.equal(s.value,.4);assert.equal(s.phantom,1);for(let i=0;i<5;i++)s=resource(s,{value:.4},.1,false);assert.ok(Math.abs(s.phantom-1)<1e-8);for(let i=0;i<3;i++)s=resource(s,{value:.4},.1,false);assert.equal(s.phantom,.4);});
test('healing and reloading cannot leave a false damage trail',()=>{let s=resource(null,{value:.9},0,true);s=resource(s,{value:.2},.033,false);assert.equal(resource(s,{value:.7},.033,false).phantom,.7);assert.equal(resource(s,{value:.1},.033,true).phantom,.1);});
test('paused packets do not advance the fallback trail; native state resumes directly',()=>{let s=resource(null,{value:1},0,true);s=resource(s,{value:.25},.03,false);const before=s.phantom;for(let i=0;i<100;i++)s=resource(s,{value:.25},0,false);assert.equal(s.phantom,before);s=resource(s,{value:.25,phantom:.6,native:true},.03,false);assert.equal(s.phantom,.6);});
test('bad packets retain last good resources and clamp percentages',()=>{const old=resource(null,{value:.3},0,true);assert.equal(resource(old,{value:NaN},.1,false),old);const n=resource(null,{value:9,phantom:-1,penalty:5,native:true},0,true);assert.equal(n.value,1);assert.equal(n.phantom,1);assert.equal(n.penalty,1);});
test('orb uses authoritative remaining fraction and flashes only on completion',()=>{let s=shout(null,{shoutSeconds:20,shoutFraction:1},true);assert.equal(s.level,1);s=shout(s,{shoutSeconds:10,shoutFraction:.5},false);assert.equal(s.level,.5);s=shout(s,{shoutSeconds:0,shoutFraction:0},false);assert.equal(s.level,0);assert.equal(s.readyPulse,true);assert.equal(shout(s,{shoutSeconds:0,shoutFraction:0},false).readyPulse,false);});
test('save changes cannot flash the shout socket',()=>{const old={active:true,level:.4};assert.equal(shout(old,{shoutSeconds:0,shoutFraction:0},true).readyPulse,false);});

test('menu visibility defaults to hidden for missing or invalid surface data',()=>{
 for(const p of [{},{surface:'hidden',visibility:{resources:true,compass:true,ammo:true}},{surface:'other',visibility:{}}])
  assert.deepEqual(core.visibility(p),{resources:false,compass:false,ammo:false});
});
test('Backpack permits resources but never compass, flasks or ammo',()=>{
 assert.deepEqual(core.visibility({surface:'inventory',visibility:{resources:true,compass:true,ammo:true}}),{resources:true,compass:false,ammo:false});
});
test('gameplay respects explicit resource preference and exposes navigation',()=>{
 assert.deepEqual(core.visibility({surface:'gameplay',visibility:{resources:false,compass:true,ammo:true}}),{resources:false,compass:true,ammo:true});
 assert.equal(core.visibility({surface:'gameplay',visibility:{resources:true}}).resources,true);
});
test('flask liquid uses its full body aperture and never exceeds the glass',()=>{
 assert.deepEqual(core.liquidWindow(0),{y:1418,height:0,surface:false});
 assert.deepEqual(core.liquidWindow(1),{y:835,height:583,surface:false});
 const half=core.liquidWindow(.5);assert.equal(half.height,291.5);assert.equal(half.y,1126.5);assert.equal(half.surface,true);
 assert.deepEqual(core.liquidWindow(-1),core.liquidWindow(0));assert.deepEqual(core.liquidWindow(2),core.liquidWindow(1));
});

test('painted potion reveal leaves an opaque base and only clips the colour layer',()=>{
 assert.equal(core.potionReveal(0),0);assert.equal(core.potionReveal(NaN),0);
 assert.equal(core.potionReveal(-1),0);
 assert.ok(core.potionReveal(.25)<core.potionReveal(.5));
 assert.ok(core.potionReveal(.5)<core.potionReveal(1));
 assert.equal(core.potionReveal(2),core.potionReveal(1));
 assert.ok(Math.abs((1-core.potionReveal(1)/100)*1536-835)<1e-8);
});
