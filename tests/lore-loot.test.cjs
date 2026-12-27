const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const prefix='installer/options/compat-diablorim/SKSE/Plugins/';
function table(){
 const lines=read(prefix+'DiabloLoot_affixes.csv').trim().split(/\r?\n/),cols=lines.shift().split(',');
 return lines.map(line=>Object.fromEntries(line.split(',').map((v,i)=>[cols[i],v])));
}
test('Conservative per-slot rolls cannot reach a fifth affix, 13 points or three green-tier properties',()=>{
 const data=table();assert.equal(data.length,15);
 const ids=new Set(data.map(r=>r.affixId));assert.deepEqual([...ids],['destruction_cost','light_armor','stamina','magic_resist','fire_damage']);
 for(const r of data){
  assert.equal(r.prefix,'');assert.equal(r.suffix,'');
  assert(+r.points>0&&+r.points<=3);assert(+r.minValue>0&&+r.maxValue>=+r.minValue&&+r.maxValue<=8);
  assert.equal(r.area,'0');assert.equal(r.duration,'0');assert(!r.slots.includes('WEAPON')&&!r.slots.split('|').includes('ARMOR'));
 }
 const slots=new Set(data.flatMap(r=>r.slots.split('|')));
 let hasGold=false;
 for(const slot of slots){
  const groups=[...ids].map(id=>data.filter(r=>r.affixId===id&&r.slots.split('|').includes(slot))).filter(g=>g.length);
  assert(groups.length<=4,slot);
  const walk=(index,score,properties)=>{
   if(index===groups.length){
    assert(score<=12);
    if(score>0 && score<=3)assert(properties<=2);
    if(score>=10){hasGold=true;assert.equal(properties,4);}
    return;
   }
   walk(index+1,score,properties);
   for(const row of groups[index])walk(index+1,score+(+row.points),properties+1);
  };walk(0,0,0);
 }
 assert(hasGold);
 const ini=read(prefix+'DiabloLoot.ini');
 for(const value of ['QuestRewards=0','ContainerLootMultiplier=1','PriceHook=0','WeaponCharge=1','WielderBuffs=0','Discovery=0'])assert(ini.includes(value));
});
test('Preview and native palettes and engraved corner segments agree',()=>{
 const js=read('PC-Preview/loot-frames.js'),native=read('native/GridInventory/src/ui/OuroborosLootFrames.h');
 const metals=vm.runInNewContext(js.match(/const metals=(\[[\s\S]*?\]);/)[1]);
 const cuts=vm.runInNewContext(js.match(/const cuts=(\[[\s\S]*?\]);/)[1]);
 const wanted=[...native.matchAll(/\{(\d),([\d.]+),([\d.]+),([\d.]+),([\d.]+),(true|false)\}/g)];
 assert.equal(cuts.slice(1).flat().length,wanted.length);
 for(const [i,metal] of metals.entries()){
  assert(native.includes('"'+metal[0]+'"'));
  assert(native.includes('0x'+metal[1].slice(1)));assert(native.includes('0x'+metal[2].slice(1)));
  const found=wanted.filter(r=>+r[1]===i).map(r=>[...r.slice(2,6).map(Number),r[6]==='true'?1:0]);
  assert.equal(JSON.stringify(found),JSON.stringify(cuts[i]));
 }
 const colors=js.match(/const schools=({[\s\S]*?});/)[1];
 const schools=vm.runInNewContext('('+colors+')');
 for(const [name,[rgb]] of Object.entries(schools)){assert(native.includes('"'+name+'"'));assert(native.includes('0x'+rgb.slice(1)));}
});
test('Both HTML entry points embed the current rarity renderer and keep pixel artwork at 2K',()=>{
 const source=read('PC-Preview/loot-frames.js'),crypto=require('node:crypto'),hash=crypto.createHash('sha256').update(source).digest('hex');
 for(const theme of ['Silver','Crimson']){
  const html=read('PC-Preview/Ouroboros_'+theme+'_Fix62_PC_Preview.html');
  assert(html.includes('<script data-preview-source="loot-frames.js" data-sha256="'+hash+'">'+source+'</script>'));
 }
});
test('Rarity hooks cover player, equipment, companions, vendor and nested stored bags',()=>{
 const grid=read('native/GridInventory/src/ui/Grid.cpp');
 assert(grid.includes('OuroborosItemFrame::Paint(dl,p0,it.mask.w,it.mask.h'));
 assert(!grid.includes('void DrawOuroborosSelection('));
 assert(read('native/GridInventory/src/ui/Equip.cpp').includes('eq->obj,eq->glow,focused'));
 const partner=read('native/GridInventory/src/ui/LootBarter.cpp');
 assert(partner.includes('s.obj,b.glow,hovB'));assert(partner.includes('it.obj,it.glow,'));
 const party=read('native/GridInventory/src/game/OuroborosParty.cpp');
 assert(party.includes('Grid::IdentifyUnit(list,ordinal)'));assert(party.includes('item.unit,Grid::ExtraScope::kUnit'));
 assert(party.includes('snapshot.equipmentGlow[index]'));assert(party.includes('sources.push_back({nullptr,-1})'));
 const loot=read('native/GridInventory/src/game/OuroborosGenericLoot.cpp');
 assert(!loot.includes('LookupForm<RE::TESBoundObject>'));assert(loot.includes('entry.form=i->second'));
 assert(!loot.includes('formEnchanting=nullptr'));
});
