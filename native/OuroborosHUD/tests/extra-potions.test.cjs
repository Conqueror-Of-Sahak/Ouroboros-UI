const test=require('node:test'),assert=require('node:assert/strict'),web=require('./web-path.cjs');
global.OuroborosFlasks=require(web+'/flasks-core.js');
const potions=require(web+'/extra-potions-core.js');
test('selected potion consumption glows only on an equip-event sequence',()=>{
 let p=potions.step(null,{id:7,count:4,name:'Potion <script>',hotkey:5,useSequence:9},null,true);
 assert.equal(p.used,false);assert.equal(p.fill,1);assert.equal(p.name,'Potion <script>');
 let drop=potions.step(p,{id:7,count:3,useSequence:9},null,false);assert.equal(drop.used,false);
 let drank=potions.step(drop,{id:7,count:2,useSequence:10},null,false);assert.equal(drank.used,true);
 assert.equal(potions.step(drank,{id:8,count:8,useSequence:20},null,false).used,false);
 assert.equal(potions.step(drank,{id:7,count:2,useSequence:10},null,true).used,false);
});
test('shared cooldown gates readiness without emptying inventory-backed potion art',()=>{
 const other={typeIndex:3,count:0,max_slots:2,percent:.25,enabled:true};
 assert.equal(potions.step(null,{id:7,count:4,sharedCooldown:true},other,true).fill,1);
 assert.equal(potions.step(null,{id:7,count:4,sharedCooldown:false},other,true).fill,1);
 assert.equal(potions.step(null,{id:7,count:4,sharedCooldown:true},other,true).ready,false);
 assert.equal(potions.step(null,{id:0,count:0},other,true).selected,false);
 assert.equal(potions.step(null,{id:7,count:NaN},other,true),null);
});

test('extra potion liquid follows its remaining stack and retains capacity across inventory pauses',()=>{
 let p=potions.step(null,{id:7,count:3,capacity:3},null,true);
 p=potions.step(p,{id:7,count:2,capacity:3},null,false);assert.equal(p.fill,2/3);
 p=potions.step(null,{id:7,count:1,capacity:3},null,true);assert.equal(p.fill,1/3);
 p=potions.step(p,{id:7,count:0,capacity:3},null,false);assert.equal(p.fill,0);
});
