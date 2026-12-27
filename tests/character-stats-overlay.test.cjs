const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const {fixture,idStyle}=require('./fixtures/character-stats-fixture.cjs');
test('the complete stats sheet is always present without a button, overlay or input lock',async()=>{
 const f=await fixture(),q=id=>f.doc.getElementById(id);
 assert.equal(f.api.active,false);assert.equal(f.api.open(),false);
 assert.equal(q('characterStatsButton'),undefined);assert.equal(q('characterStatsOverlay'),undefined);
 assert.equal(q('forgedCard').hidden,true);assert.equal(q('forgedFilters').hidden,true);
 for(const id of ['board','sideStorage65','equipment','characterPanel46'])assert.equal(q(id).inert,false);
 assert.equal(f.events.keydown,undefined,'no extra Back-key layer');
 const housing=f.calls.filter(c=>/\/housing\.png$/.test(c[0].src));
 assert.equal(housing.length,1,'the old black housing supplies only the original character arch');
 const close=(a,b)=>Math.abs(a-b)<.000001;
 for(const c of housing){
  const arch=close(c[1],(734-10)/1516*2266)&&close(c[2],(85-20)/800*1196);
  assert(arch,'the housing never samples the obsolete enclosing panel border');
  assert.equal(c.filter,'none','the original arch keeps its exposure');
 }
 assert(f.clears.some(c=>c[0]===1128&&c[1]===125&&c[2]===271&&c[3]===699),'the original arch aperture is cleared through the selected cover');
 for(const c of f.calls){assert(c.slice(1).every(Number.isFinite));assert(c[3]>0&&c[4]>0&&c[7]>0&&c[8]>0);assert(Math.abs((c[3]/c[4])/(c[7]/c[8])-1)<.002);}
});
for(const crimson of [false,true])test((crimson?'crimson':'silver')+' retires the old outer rim while preserving the original arch and one borderless material draw',async()=>{
 const {calls,doc}=await fixture(crimson);
 assert.equal(doc.getElementById('inventoryPlainLeftRim'),undefined,'the old rim owner is absent');
 assert.equal(calls.filter(c=>/window-inventory-2k/.test(c[0].src)).length,0,'no old perimeter image is loaded or painted');
 const arch=calls.find(c=>c[5]===1128&&c[6]===125&&c[7]===271&&c[8]===699);
 assert(arch,'the complete original arch is drawn behind the character');
 const close=(a,b)=>assert(Math.abs(a-b)<.000001,`${a} !== ${b}`);
 close(arch[1],(734-10)/1516*2266);close(arch[2],(85-20)/800*1196);
 close(arch[3],271/1516*2266);close(arch[4],699/800*1196);assert.equal(arch.filter,'none');
 const covers=calls.filter(c=>/\/book-covers\/carved-walnut-material\.png$/.test(c[0].src));
 assert.equal(covers.length,1,'one material crop spans the unchanged full shell');
 const c=covers[0];assert.equal(c.filter,'none','generated dark material keeps its original pixels');
 close(c[5],-86.9333333333333);close(c[6],0);close(c[7],1642.9333333333333);close(c[8],865);
 close(c[3]/c[4],c[7]/c[8]);
 assert.equal(doc.getElementById('forgedHousing').children[0].dataset.bookCover,'carved-walnut');
});

module.exports.fixture=fixture;

// Match the ID-only selectors against the actual fixture ancestry. This catches
// an accidental '#screen #screen ...' selector that a geometry-only test misses.

test('the identity positioning rule matches the DOM and every quick-stat group stays inside its card below the larger tray',async()=>{
 const {doc}=await fixture(),q=id=>doc.getElementById(id),card=q('characterIdentity'),s=idStyle(card);
 assert.equal(s.position,'absolute','a non-matching parent rule lets children escape to the screen edge');
 assert.equal(parseFloat(s.left),802);assert.equal(parseFloat(s.top),253);assert.equal(parseFloat(s.width),210);assert.equal(parseFloat(s.height),501);
 const tray=idStyle(q('sideStorage65'));assert.equal(parseFloat(tray.height),143);assert(parseFloat(s.top)>parseFloat(tray.top)+parseFloat(tray.height));
 assert.equal(q('characterIdentityEquipment').parentNode,card);
 for(const id of ['characterIdentityPortraitFrame','characterIdentityName','characterIdentityRace','characterIdentityLevel','characterIdentityXP','characterIdentityXPText','characterIdentityPools','characterIdentityEquipment','characterIdentityResists','characterIdentityRegen','characterIdentityGold']){
  const child=q(id),r=idStyle(child);assert.equal(child.parentNode,card,id+' shares the card coordinate system');
  assert(parseFloat(r.left)>=0&&parseFloat(r.top)>=0,id);
  assert(parseFloat(r.left)+parseFloat(r.width)<=parseFloat(s.width),id+' fits horizontally');
  assert(parseFloat(r.top)+parseFloat(r.height)<=parseFloat(s.height),id+' fits vertically');
 }
});

test('contained identity follows its selected actor without stale XP or portrait',async()=>{
 const f=await fixture(),q=id=>f.doc.getElementById(id);
 f.api.paintIdentity({name:'DOVAHKIIN',race:'Nord',level:24,portrait:'player.png',health:320,magicka:240,stamina:280,experience:{current:700,required:1000}});
 assert.equal(q('characterIdentity').parent.id,'backpack');
 assert.equal(q('characterIdentityName').textContent,'Dovahkiin');assert.equal(q('characterIdentityRace').textContent,'Nord');
 assert.equal(q('characterIdentityLevel').textContent,'Level 24');assert.equal(q('characterIdentityPortrait').src,'player.png');
 assert.equal(q('characterIdentityXPFill').style.width,'70%');assert.equal(q('characterIdentityXP').attributes['aria-valuenow'],'700');
 assert.equal(q('characterIdentityValue-health').textContent,'320');assert.equal(q('characterIdentityValue-magicka').textContent,'240');assert.equal(q('characterIdentityValue-stamina').textContent,'280');
 f.api.open();assert.equal(q('characterIdentity').hidden,false);assert.equal(q('characterIdentity').inert,false);
 f.api.paintIdentity({name:'Inigo',race:'Khajiit',level:20,portrait:'inigo.png',health:250,magicka:0,stamina:180});
 assert.equal(q('characterIdentityName').textContent,'Inigo');assert.equal(q('characterIdentityRace').textContent,'Khajiit');
 assert.equal(q('characterIdentityPortrait').src,'inigo.png');assert.equal(q('characterIdentityXP').hidden,true);
 assert.equal(q('characterIdentityValue-health').textContent,'250');assert.equal(q('characterIdentityValue-magicka').textContent,'0');assert.equal(q('characterIdentityValue-stamina').textContent,'180');
 assert.equal(q('characterIdentityXPText').textContent,'');assert.equal(q('characterIdentityXP').getAttribute('aria-valuenow'),null);
 f.api.paintIdentity({name:'Other companion',race:'',level:5,portrait:null});
 assert.equal(q('characterIdentityPortrait').hidden,true);assert.equal(q('characterIdentityPending').hidden,false);
 assert.equal(q('characterIdentityValue-health').textContent,'—');assert.equal(q('characterIdentityPool-health').attributes['aria-label'],'Health —');
 f.api.paintIdentity({name:'Dovahkiin',race:'Nord',level:25,portrait:'player.png',experience:{current:1500,required:1000}});
 assert.equal(q('characterIdentityXPFill').style.width,'100%');assert.equal(q('characterIdentityXP').hidden,false);
});

test('live stats synchronization supplies the selected race and portrait and never reuses player XP for followers',()=>{
 const events={},painted=[];let actor={id:'player',race:'Nord'},sync;
 const element=()=>({append(){},setAttribute(){},style:{},dataset:{},clientWidth:0,textContent:''});
 const sheet={sample:{name:'DOVAHKIIN',level:24,gold:'2,864',fractions:{}},create:()=>({paint(){}})};
 const win={OuroborosInventoryArt50:{file:()=>null},OuroborosSheet52:sheet,OuroborosParty43:{active:()=>actor,book:{images:new Map()}},OuroborosReference34:{previewPortrait:id=>id+'.png'},OuroborosForged:{paintStats:d=>painted.push(d)},addEventListener:(name,fn)=>events[name]=fn};
 const sandbox={window:win,OuroborosSheet52:sheet,document:{querySelector:()=>element(),head:element(),createElement:element,getElementById:()=>({textContent:'121 / 144'})},investments:0,previewStamina:()=>280,requestAnimationFrame:fn=>fn(),ResizeObserver:class{observe(){}}};
 vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview/stats-inventory-r52.js'),'utf8'),sandbox);
 assert.equal(painted.at(-1).race,'Nord');assert.equal(painted.at(-1).portrait,'player.png');assert.equal(painted.at(-1).experience.current,700);
 actor={id:'inigo',name:'Inigo',race:'Khajiit',level:20,pools:[250,100,180],primary:[120,28],resists:[0,20,0,15],gold:105,regen:[.7,3,5]};
 events['ouroboros-party-stats']();const data=painted.at(-1);
 assert.equal(data.name,'INIGO');assert.equal(data.race,'Khajiit');assert.equal(data.portrait,'inigo.png');assert.equal(data.level,20);assert.equal(data.experience,null);
});
