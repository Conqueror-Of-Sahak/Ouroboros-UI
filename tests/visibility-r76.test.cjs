/* Execute shipping DOM controllers without a browser. These regression tests
 * cover ownership, route reinstall and tooltip lifecycle, not rendered pixels. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.env.OUROBOROS_TEST_ROOT||path.join(__dirname,'..'));
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
class Element {
 constructor(tag='div'){
  this.tagName=tag;this.attrs={};this.dataset={};this.children=[];this.hidden=false;this.isConnected=true;this.textContent='';
  const values={};this.style={setProperty:(k,v)=>values[k]=String(v),getPropertyValue:k=>values[k]||''};
  this.classList={toggle(){},contains(){return false;},remove(){}};
 }
 set title(v){this.setAttribute('title',v);}get title(){return this.getAttribute('title')||'';}
 setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k]??null;}hasAttribute(k){return k in this.attrs;}removeAttribute(k){delete this.attrs[k];}
 get firstElementChild(){return this.children[0]||null;}get childElementCount(){return this.children.length;}
 append(...nodes){for(const n of nodes){n.remove();n.parentElement=this;this.children.push(n);}}
 prepend(n){n.remove();n.parentElement=this;this.children.unshift(n);}
 remove(){if(this.parentElement){const a=this.parentElement.children;a.splice(a.indexOf(this),1);this.parentElement=null;}}
 replaceChildren(...nodes){for(const n of [...this.children])n.remove();this.append(...nodes);}
 insertBefore(n,next){n.remove();n.parentElement=this;this.children.splice(this.children.indexOf(next),0,n);}
 addEventListener(){} getClientRects(){return [{}];}contains(n){return n===this||this.children.some(c=>c.contains(n));}
 matches(selector){return selector.split(',').some(s=>this.className?.split(' ').some(c=>s.trim().endsWith('.'+c)));}
 querySelector(selector){return this.children.find(n=>n.matches(selector))||this.children.map(n=>n.querySelector(selector)).find(Boolean)||null;}
}
function block(source,first,next){return source.slice(source.indexOf(first),source.indexOf(next,source.indexOf(first)));}

test('opaque world stays below the isolated panel on every route reinstall',()=>{
 const code=block(read('PC-Preview/concept-system-r62.js'),'function worldFixture(', '/* TITLE75_BEGIN */');
 for(const source of ['07_General_Stats','08_System_Load','09_Mod_Configuration','12_Confirmation']){
  const scene=new Element(),panel=new Element();panel.className=source==='12_Confirmation'?'frame sample-message':'frame pause-shell';scene.append(panel);
  let world;const paints=[];
  const context={node:(parent)=>{if(!world){world=new Element();parent.append(world);}return world;},box:(n,r)=>n.rect=r,set:(n,k,v)=>n.style.setProperty(k,v),paint:(...args)=>paints.push(args)};
  vm.runInNewContext(code+';worldFixture=this.worldFixture=worldFixture;',context);
  for(let i=0;i<5;i++){
   context.worldFixture(scene,'fixture',source,[]);
   assert.equal(scene.firstElementChild,world,source+' puts opaque art before the panel');
   assert.equal(scene.children.length,2,'reinstall does not duplicate owners');
   assert.equal(world.style.getPropertyValue('z-index'),'0');
   assert.equal(world.style.getPropertyValue('isolation'),'isolate','SVG art cannot escape its background layer');
  }
  assert.equal(paints.at(-1)[1],source==='12_Confirmation'?'inventory-world-r75':'hall-world-r75');
 }
});

test('the foreground owner, not just its children, sits above the full-scene image',()=>{
 const css=read('PC-Preview/concept-system-r62.css');
 const rule=/([^{}]*\.pause-shell[^{}]*\.sample-message)\s*\{([^{}]*)\}/.exec(css);
 assert(rule,'both isolated owners need an explicit foreground layer');
 assert.match(rule[2],/z-index\s*:\s*1\s*!important/);
 assert.match(rule[1],/#scene-pause\[data-concept62-system\]>\.pause-shell/);
 assert.match(rule[1],/#scene-messages\[data-concept62\]>\.sample-message/);
});

function inspection(){
 const ids=Object.fromEntries(['screen','scene-inventory','popup','viewport','character45'].map(id=>[id,new Element()]));ids.popup.hidden=true;
 const document={getElementById:id=>ids[id]||null,createElement:tag=>new Element(tag),createTextNode:text=>Object.assign(new Element('#text'),{textContent:text}),head:new Element(),addEventListener(){}};
 const slot=new Element('button');slot.className='slot42';slot.dataset.kind='necklace';slot.title='Amulet';slot.setAttribute('aria-label','Amulet, necklace equipment slot');
 const image=new Element('img');slot.querySelector=()=>image;
 const equipped=new Map([['player',{necklace:0}]]),owner={id:'player',items:[0]};
 const window={addEventListener(){},OuroborosParty43:{active:()=>owner},OuroborosReference34:{state:{equipped,focus:{holding:null}},equipmentSlot:()=> 'necklace'},
  OuroborosTooltipArt:{rarity:()=>({id:'exquisite',label:'Exquisite',metal:'#9362ac',ink:'#fff'}),load:()=>Promise.resolve()},
  OuroborosLootFrames:{info:()=>({band:3,affixes:[[0,'+6 Light Armor'],[1,'3% lower Destruction cost'],[2,'1% magic resistance']],metal:['Exquisite']}),attach(){}}};
 const context={window,document,console,invTab:'INVENTORY',itemData:[['Amulet','r60/amulet.png',1,1,1]],itemSize:()=>[1,1],
  OuroborosParty43:window.OuroborosParty43,requestAnimationFrame:()=>1,MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}}};
 const script=read('PC-Preview/inventory-inspect-r57.js').replace('window.OuroborosInventoryInspect={','position=()=>{}; window.__body=body; window.__tip=tip;\nwindow.OuroborosInventoryInspect={');
 vm.runInNewContext(script,context);
 return {api:window.OuroborosInventoryInspect,slot,context,document,window,equipped,image,ids};
}

test('a repeated item hover cannot show a native title over the authored tooltip',()=>{
 const r=inspection();r.api.show(r.slot);
 assert.equal(r.api.state().record.name,'Amulet');assert.equal(r.api.state().record.rarity,'exquisite');
 assert.equal(r.api.state().record.effects.length,3);assert(!r.slot.hasAttribute('title'));
 assert.equal(r.slot.getAttribute('aria-describedby'),'inventoryInspect57');
 r.slot.title='Amulet';r.api.show(r.slot);assert(!r.slot.hasAttribute('title'),'same-anchor refresh suppresses titles too');
 r.api.close();assert(!r.slot.hasAttribute('title'),'closing does not reinstate the competing browser tooltip');
 assert.equal(r.slot.getAttribute('aria-label'),'Amulet, necklace equipment slot');assert(!r.slot.hasAttribute('aria-describedby'));
});

test('equipment refresh preserves accessibility without reinstating a tooltip title',()=>{
 const r=inspection();r.api.show(r.slot);
 r.document.querySelectorAll=()=>[r.slot];
 const state={...r.context,actor:()=> 'player',focusOwner:'player',focus:{holding:null},current:'inventory',equipped:r.equipped,
  equipmentGridStamp:'player:'+JSON.stringify(r.equipped.get('player')),renderGrid(){},$:(id)=>r.ids[id],asset:p=>p,playerBoards:{},gridTiles:()=>[]};
 vm.runInNewContext(block(read('PC-Preview/reference-layout-r34.js'),'function syncEquipment(){','function selectedIndex()')+'syncEquipment();',state);
 assert(!r.slot.hasAttribute('title'),'party/stat update cannot resurrect Amulet browser label');
 assert.match(r.slot.getAttribute('aria-label'),/Amulet.*necklace equipment slot/);
 assert.equal(r.api.state().record.rarity,'exquisite');
 r.equipped.set('player',{});vm.runInNewContext('syncEquipment()',state);
 assert.match(r.slot.title,/Empty necklace/,'an empty slot without item details retains its explanatory label');
});

test('removing hover scrollbar chrome preserves access to overflowing item text',()=>{
 const r=inspection();r.api.show(r.slot);const body=r.window.__body;
 body.scrollHeight=600;body.clientHeight=120;body.scrollTop=0;
 assert(r.api.scrollDetails(200));assert.equal(body.scrollTop,200);
 assert(r.api.scrollDetails(1000));assert.equal(body.scrollTop,480);
 assert(r.api.scrollDetails(-1000));assert.equal(body.scrollTop,0);
 body.scrollHeight=120;assert.equal(r.api.scrollDetails(200),false);
 const css=read('PC-Preview/concept-tooltip-r63.css');
 assert.match(css,/#inventoryInspect57\[data-concept63-tooltip\] \.inspect-body\{scrollbar-width:none!important\}/);
 assert.match(css,/\.inspect-body::-webkit-scrollbar\{display:none!important;width:0!important;height:0!important\}/);
 assert.match(css,/overflow-y:auto!important/,'scrolling is not disabled to hide its controls');
});
