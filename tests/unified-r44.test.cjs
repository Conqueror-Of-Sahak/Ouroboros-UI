const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),preview=path.join(root,'PC-Preview');
const entry=fs.readFileSync(path.join(preview,'unified-menu-r44.js'),'utf8');
function harness(){
  class Element{
    constructor(){this.children=[];this.attrs={};this.hidden=false;this.style={};this.dataset={};}
    append(...items){for(const item of items){item.parentElement=this;this.children.push(item);}}
    querySelectorAll(){return [];}
    setAttribute(k,v){this.attrs[k]=String(v);}
    getAttribute(k){return this.attrs[k] ?? null;}
    addEventListener(){}
  }
  const ids=new Map();
  const document={getElementById(id){if(!ids.has(id))ids.set(id,new Element());return ids.get(id);},
    createElement:()=>new Element(),createElementNS:()=>new Element(),head:new Element()};
  document.getElementById('popup').hidden=true;
  const actions=[];
  const state={document,location:{pathname:'Ouroboros_Silver_Fix62_PC_Preview.html'},
    matchMedia:()=>({matches:true}),Event,dispatchEvent(){},addEventListener(){},
    current:'inventory',invTab:'INVENTORY',pauseTab:'JOURNAL',pausePage:'Before the Storm',promptDevice:'gamepad',
    showScene(scene){state.current=scene;},renderInvTabs(){},renderPause(){},
    MutationObserver:class{observe(){}},Image:class{},
    OuroborosMorph62:{action(fn,kind,opts){actions.push([kind,opts.scope,opts.instant]);fn();}}};
  state.window=state;vm.runInNewContext(entry,state);
  return {state,actions,nav:state.OuroborosUnified44};
}
test('R44 cycles every tab and uses the original page renderer in both directions',()=>{
  const {state,nav,actions}=harness();
  assert.equal(Array.from(nav.labels).join('|'),'Inventory|Magic|Perk Tree|Map|Quests|System');
  for(let i=1;i<=6;i++){nav.step(1);assert.equal(nav.activeIndex(),i%6);
    assert.equal(state.current,i%6<4?'inventory':'pause');}
  assert.deepEqual(actions.map(a=>a[1]),['unified-content','unified-content','unified-content','unified-content','journal-content','unified-content']);
  // Route changes involving the Map or Perk Tree bypass the content transition.
  assert.deepEqual(actions.map(a=>a[2]),[false,true,true,true,false,false]);
  nav.step(-1);assert.equal(state.pauseTab,'SYSTEM');assert.equal(state.pausePage,'Save');
  state.pauseTab='GENERAL STATS';assert.equal(nav.activeIndex(),5);nav.select(5);assert.equal(state.pauseTab,'SYSTEM');nav.step(-1);assert.equal(state.pauseTab,'JOURNAL');
  nav.step(-1);assert.equal(state.invTab,'MAP');nav.step(-1);assert.equal(state.invTab,'PERK TREE');
  state.document.getElementById('popup').hidden=false;nav.select(5);assert.equal(state.current,'inventory');assert.equal(nav.activeIndex(),2);
  state.current='loading';state.document.getElementById('popup').hidden=true;nav.step(1);assert.equal(state.current,'loading');
});
test('both shipping themes embed the navigation and map the 2K atlas to its logical regions',()=>{
  const hash=crypto.createHash('sha256').update(entry).digest('hex');
  const alias=fs.readFileSync(path.join(preview,'Ouroboros_Ultra_Silver_Fix62_PC_Preview.html'),'utf8');
  assert(alias.includes("location.replace('Ouroboros_Silver_Fix62_PC_Preview.html'+location.search+location.hash)"));
  for(const theme of ['Silver','Crimson']){
    const page=fs.readFileSync(path.join(preview,'Ouroboros_'+theme+'_Fix62_PC_Preview.html'),'utf8');
    assert.equal(page.split('data-preview-source="unified-menu-r44.js"').length,2);
    assert(page.includes('data-preview-source="unified-menu-r44.js" data-sha256="'+hash+'"'));
    const script=page.match(/<script data-preview-source="unified-menu-r44\.js"[^>]*>([\s\S]*?)<\/script>/)[1];
    // Material publishing recolors the inline CSS after recording the source hash.
    const themeNeutral=source=>source.replace(/#[0-9a-f]{6}\b/gi,'#COLOR');
    assert.equal(themeNeutral(script),themeNeutral(entry));
    assert(page.indexOf('data-preview-source="unified-menu-r44.js"')<page.indexOf('data-preview-source="concept-r43.js"'));
    const registration=page.indexOf('<script src="coordinate-sources-2k.js">');
    assert(registration>=0 && registration<page.indexOf('data-preview-source="unified-menu-r44.js"'));
  }
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'build-tools/FixedPackage.json')));
  const rel='SKSE/Plugins/GridInventory_ink/ouroboros_wire_atlas_r44.png';
  assert(manifest.required.includes(rel));
  const atlas=fs.readFileSync(path.join(root,'runtime/10-Ouroboros-Inventory',rel));
  assert.equal(atlas.readUInt32BE(16),1440);assert.equal(atlas.readUInt32BE(20),1440);
  const registration=fs.readFileSync(path.join(preview,'coordinate-sources-2k.js'),'utf8');
  assert(registration.includes(JSON.stringify('../runtime/10-Ouroboros-Inventory/'+rel)+':[2048,2048]'));
  const regions=JSON.parse(fs.readFileSync(path.join(root,'authoring/material-source/r44/regions.json')));
  assert(entry.includes('const regions='+JSON.stringify(regions)+';'));
  for(const [x,y,w,h] of Object.values(regions))assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=2048&&y+h<=2048);
});
