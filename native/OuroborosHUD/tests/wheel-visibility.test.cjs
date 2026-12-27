const test=require('node:test'),assert=require('node:assert/strict');
const harness=require('./harness.cjs'),web=require('./web-path.cjs');
const core=require(web+'/hud-core.js');
function packet(){return {session:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:true},hour:12.25,nativeCompass:true,navigationVisible:true,hasFlasks:true,resources:[{value:1}],flasks:[{typeIndex:0,count:3,max_slots:3,percent:0,enabled:true}],extraPotions:[],extraPotionSlots:3,wheelStep:0,shoutSeconds:20,shoutFraction:.25};}
test('missing bridge heartbeat hides every Prisma HUD part without a game update',()=>{
 const h=harness(web);h.ctx.ouroborosUpdate(packet());assert.equal(h.ids.get('corner').hidden,false);
 h.advance(700);assert.equal(h.ids.get('corner').hidden,true);assert.equal(h.ids.get('compass-cluster').hidden,true);
 assert.equal(h.ids.get('flasks').hidden,true);
 assert.equal(h.ids.get('wheel-caption').hidden,true);assert.equal(h.ids.get('pickup-log').hidden,true);assert.equal(h.pending(),0);
});
test('paused inventory can stay visible through UI heartbeats and never exposes the compass',()=>{
 const h=harness(web),p=packet();p.surface='inventory';p.paused=true;h.ctx.ouroborosUpdate(p);
 for(let i=0;i<30;i++){h.ctx.ouroborosHeartbeat();h.advance(200);}
 assert.equal(h.ids.get('corner').hidden,false);assert.equal(h.ids.get('compass-cluster').hidden,true);
});
test('three potions stay fixed and only observed uses move the last-used selector',()=>{
 const h=harness(web),p=packet();p.flasks=[0,2,1].map(typeIndex=>({typeIndex,count:3,max_slots:3,percent:0,enabled:true}));h.ctx.ouroborosUpdate(p);
 const row=h.ids.get('flasks'),selector=h.ids.get('flask-selector'),placement=row.style.transform;
 assert.equal(row.children.length,3);assert.deepEqual(row.children.map(el=>Number(el.dataset.type)),[0,2,1]);
 assert.equal(selector.hidden,true);assert.equal(h.ctx.OuroborosHUD.getState().selectedFlask,-1);
 for(const step of [1,5,6,-1]){
  p.wheelStep=step;h.ctx.ouroborosUpdate(p);
  assert.equal(row.style.transform,placement);assert.equal(selector.hidden,true);
  row.children.forEach(el=>assert.equal(el.classList.contains('selected'),false));
 }
 for(const [typeIndex,x] of [[0,0],[2,103.4],[1,206.8]]){
  p.flasks.find(f=>f.typeIndex===typeIndex).count=2;h.ctx.ouroborosUpdate(p);
  assert.equal(row.style.transform,placement);assert.equal(selector.hidden,false);
  assert.equal(selector.style.transform,'translateX('+x+'px)');assert.equal(h.ctx.OuroborosHUD.getState().selectedFlask,typeIndex);
  row.children.forEach(el=>assert.equal(el.classList.contains('selected'),Number(el.dataset.type)===typeIndex));
 }
 p.flasks[0].count=3;h.ctx.ouroborosUpdate(p);assert.equal(h.ctx.OuroborosHUD.getState().selectedFlask,1);
 p.flasks[0].count=1;p.flasks[0].max_slots=1;h.ctx.ouroborosUpdate(p);assert.equal(h.ctx.OuroborosHUD.getState().selectedFlask,1);
 p.hasFlasks=false;h.ctx.ouroborosUpdate(p);assert.equal(selector.hidden,true);
 p.hasFlasks=true;h.ctx.ouroborosUpdate(p);assert.equal(h.ctx.OuroborosHUD.getState().selectedFlask,1);
 p.session=2;h.ctx.ouroborosUpdate(p);assert.equal(selector.hidden,true);assert.equal(h.ctx.OuroborosHUD.getState().selectedFlask,-1);
 h.ctx.ouroborosHide();assert.equal(row.hidden,true);assert.equal(selector.hidden,true);
});
test('radial shout progress covers clockwise quarters, with unambiguous full and empty states',()=>{
 assert.equal(core.shoutSector(0),'');assert.equal(core.shoutSector(NaN),'');
 assert.match(core.shoutSector(.25),/L3\.000 66\.000 A63/);
 assert.match(core.shoutSector(.5),/L66\.000 129\.000 A63/);
 assert.match(core.shoutSector(.75),/L129\.000 66\.000 A63 63 0 1 1/);
 assert.match(core.shoutSector(1),/A63 63 0 1 1 66 129 A63/);
 const h=harness(web);h.ctx.ouroborosUpdate(packet());assert.equal(h.ids.get('orb-level').d,core.shoutSector(.25));
 assert.equal(h.ids.get('orb-level').height,undefined);
});
test('pickup rows preserve counts and literal names, update once, and disappear in menus',()=>{
 const h=harness(web),p=packet();p.pickups=[{serial:1,name:'Gold',count:27,kind:'gold'},{serial:2,name:'<script>unsafe</script>',count:1,kind:'book'}];h.ctx.ouroborosUpdate(p);
 const host=h.ids.get('pickup-log');assert.equal(host.children.length,2);
 assert.equal(host.children[0].querySelector('.pickup-label').textContent,'Gold (27)');
 assert.equal(host.children[1].querySelector('.pickup-label').textContent,'<script>unsafe</script>');
 h.ctx.ouroborosUpdate(p);h.clear();h.ctx.ouroborosUpdate(p);assert.equal(h.mutations(),0);
 p.pickups=[p.pickups[1]];h.ctx.ouroborosUpdate(p);assert.equal(host.children.length,1);
 p.surface='hidden';p.pickups=[];h.ctx.ouroborosUpdate(p);assert.equal(host.hidden,true);
});

test('a resumed heartbeat recovers a stalled view but cannot undo an explicit menu hide',()=>{
 const h=harness(web);h.ctx.ouroborosUpdate(packet());h.advance(700);
 assert.equal(h.ids.get('corner').hidden,true);
 h.ctx.ouroborosHeartbeat();assert.equal(h.ids.get('corner').hidden,false);
 h.ctx.ouroborosHide('{}');h.ctx.ouroborosHeartbeat();assert.equal(h.ids.get('corner').hidden,true);
});

test('gamepad D-Down potion switching moves selection Health -> Magicka -> Stamina in both layouts',()=>{
 const h=harness(web),p=packet();p.gamepadFlasks=true;p.flasks=[0,2,1].map(typeIndex=>({typeIndex,count:3,max_slots:3,percent:0,enabled:true}));
 for(const [layout,pitch] of [['bars',103.4],['orb',122]]){
  h.ctx.OuroborosHUD.setOptions({layout});
  for(const [step,typeIndex,x] of [[0,0,0],[1,2,pitch],[2,1,pitch*2]]){
   p.selectedFlask=typeIndex;p.wheelStep=step;h.ctx.ouroborosUpdate(p);
   assert.equal(h.ctx.OuroborosHUD.getState().selectedFlask,typeIndex);
   assert.equal(h.ids.get('flask-selector').hidden,false);
   assert.equal(h.ids.get('flask-selector').style.transform,'translateX('+x+'px)');
  }
 }
});
