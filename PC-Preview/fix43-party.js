(function(){
'use strict';
const style=document.createElement('style');style.textContent=`
.party43-tabs{position:absolute;left:0;right:0;top:-93px;height:65px;display:grid;grid-template-columns:repeat(5,1fr);gap:2px;font-family:OuroborosPreview,Georgia,serif}
.party43-tab{min-width:0;position:relative;border:5px solid transparent;border-image:var(--frame) 120 stretch;background:#111014;padding:0;border-radius:0;overflow:hidden;box-shadow:none}
.party43-tab[aria-selected=true]{background:#471c25;box-shadow:inset 0 0 0 1px #b59ba0}
.party43-tab .photo{position:absolute;left:0;right:0;top:0;height:40px;background-size:214px 320px;background-position:-38px -18px}
.party43-tab .name{position:absolute;left:10px;right:10px;bottom:6px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px;text-align:center;text-transform:uppercase}
.party43-pages{position:absolute;left:-112px;width:105px;top:-93px;height:43px;display:flex;flex-direction:column;justify-content:space-between}
.party43-pages button{font-family:OuroborosPreview;font-size:12px;padding:0 8px;border-radius:0;background:#171318}
#followerItems43{position:absolute;left:0;right:0;top:28px;display:flex;gap:10px;align-items:center}
#followerItems43 button{font-family:OuroborosPreview;padding:1px 8px;font-size:13px}
.party43-nextportrait{font-size:17px!important;color:#d2c7a7}
`;document.head.append(style);
const palette={health:'#e86a76',magicka:'#6db9ef',stamina:'#79cd8f',armor:'#c2cfe0',damage:'#e4aa76',carry:'#dabf78',fire:'#ed9460',frost:'#8bcfed',shock:'#e9ce6a',magic:'#c29fec',poison:'#7dc284',disease:'#bbbf80',gold:'#e8d38c'};
const stats=document.querySelector('.stats42'),side=document.querySelector('.side-stats');
const at=(x,y)=>[...stats.querySelectorAll('.t')].find(e=>e.dataset.statAnchor42===x+':'+y);
const set=(x,y,value,color)=>{const e=at(x,y);if(e){if(value!==undefined)e.textContent=value;if(color)e.style.color=color;}};
const originals=new Map([...stats.querySelectorAll('.t')].map(e=>[e,{text:e.textContent,style:e.getAttribute('style')}])) ;
const portrait=stats.querySelector('.portrait42 .face'),playerPortrait=portrait.getAttribute('style');
const equipment=[...document.querySelectorAll('#equipment .slot42')].map(button=>({button,image:button.querySelector('img'),src:button.querySelector('img').src,click:button.onclick}));
const playerPromptNodes=[...$('inventoryPrompts').children];
const book=new OuroborosPartyModel.PortraitBook();
function samplePortrait79(id){return window.OuroborosReference34?.previewPortrait(id)||(id==='player'?'preview-assets/reference-r41/portrait_player_r41.png':null);}
book.images.set('player',{level:1,photo:samplePortrait79('player')});
const roster=[
 {id:'player',name:'Player',race:'Nord',level:1,pools:[320,240,100],maxPools:[400,340,100]},
 {id:'inigo',name:'Inigo',level:20,pools:[250,100,180],maxPools:[300,120,180],primary:[120,28],resists:[0,20,0,15],regen:[0.7,3,5],gold:105,items:[4,6,7,8,9,10,13,17]},
 {id:'lucien',name:'Lucien',level:12,pools:[190,180,110],maxPools:[240,200,110],primary:[65,19],resists:[15,0,20,10],regen:[0.7,3,5],gold:82,items:[3,4,7,10,11,14,17]},
 {id:'auri',name:'Auri',level:16,pools:[220,90,230],maxPools:[250,90,230],primary:[95,26],resists:[0,10,0,0],regen:[0.7,3,5],gold:73,items:[2,6,7,9,12,17]},
 {id:'serana',name:'Serana',level:24,pools:[290,280,170],maxPools:[320,300,170],primary:[130,24],resists:[-25,50,0,25],regen:[0.7,3,5],gold:160,items:[0,7,11,13,14,17]},
 {id:'taliesin',name:'Taliesin',level:18,pools:[230,240,150],maxPools:[270,260,150],primary:[110,25],resists:[0,0,20,10],regen:[0.7,3,5],gold:95,items:[1,4,8,10,11]}
];
const races={inigo:'Khajiit',lucien:'Imperial',auri:'Wood Elf',serana:'Nord',taliesin:'High Elf'};
for(const member of roster)if(races[member.id])member.race=races[member.id];
let selected='player',timer=null;
const tabs=document.createElement('div');tabs.className='party43-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Party members');side.append(tabs);
const paging=document.createElement('div');paging.className='party43-pages';side.append(paging);
function active(){return roster.find(r=>r.id===selected)||roster[0];}
const worn={inigo:{weapon:4,boots:6,gaunt:7,head:8,shieldL:9,ringR:13},lucien:{body:3,weapon:4,gaunt:7,necklace:14},auri:{body:2,boots:6,gaunt:7,shieldL:9},serana:{cape:16,body:0,gaunt:7,ringR:13,necklace:14},taliesin:{body:1,weapon:4,head:8}};
function drawEquipment(){
 for(const slot of equipment){
  const {button,image,src,click}=slot,kind=button.dataset.kind;
  if(selected==='player'){image.src=src;image.style.opacity='';image.dataset.emptySlot=kind;window.OuroborosEquipmentArt31?.fit(image);button.onclick=click;button.title='Empty '+kind+' slot';continue;}
  const index=worn[selected]?.[kind],item=index===undefined?null:itemData[index];
  image.style.opacity=item?'1':'.82';image.dataset.emptySlot=item?'':kind;image.src=item?asset(item[1]):src;window.OuroborosEquipmentArt31?.fit(image);
  const label=active().name+' · '+kind+': '+(item?item[0]:'Empty');
  button.setAttribute('aria-label',label);
  if(item&&window.OuroborosInventoryInspect)button.removeAttribute('title');else button.title=label;
  button.onclick=()=>item?itemInfo(item,...itemSize(item)):notify('Empty '+kind+' slot.');
 }
}
function colors(){
 ['health','magicka','stamina'].forEach((n,i)=>{set(167,40+36*i,undefined,palette[n]);set(278,40+36*i,undefined,palette[n]);set(40,391+21*i,undefined,palette[n]);set(267,391+21*i,undefined,palette[n]);});
 ['armor','damage','carry'].forEach((n,i)=>{set(15+106*i,243,undefined,palette[n]);set(16+106*i,258,undefined,palette[n]);});
 ['fire','frost','shock','magic'].forEach((n,i)=>set(16+79.5*i,343,undefined,palette[n]));
 set(20,369,undefined,palette.poison);set(176,369,undefined,palette.disease);set(42,460,undefined,palette.gold);set(252,460,undefined,palette.gold);set(106,162,undefined,'#b9d8eb');
}
let tabKey52='',gridKey52='';
function drawTabs(){
 const index=roster.findIndex(r=>r.id===selected),start=Math.floor(Math.max(0,index)/5)*5;
 const key=selected+'|'+roster.slice(start,start+5).map(m=>[m.id,m.name,m.pools?.[0],m.maxPools?.[0],book.images.get(m.id)?.photo].join('/')).join('|');
 if(key===tabKey52&&tabs.childElementCount)return;tabKey52=key;tabs.replaceChildren();
 roster.slice(start,start+5).forEach(m=>{
  const curHP=Number.isFinite(m.health)?m.health:(m.id==='player'?(window.OuroborosSheet52?.sample?.health??m.pools?.[0]??320):(m.pools?.[0]??100));
  const maxHP=Number.isFinite(m.maxHealth)?m.maxHealth:(m.maxPools?.[0]??(m.id==='player'?400:curHP));
  const pct=maxHP>0?Math.max(0,Math.min(100,(curHP/maxHP)*100)):0;
  const b=document.createElement('button');b.className='party43-tab';b.dataset.actor=m.id;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(m.id===selected));b.setAttribute('aria-label',`${m.name} inventory and stats (${curHP}/${maxHP} HP)`);b.title=`${m.name} · HP ${curHP} / ${maxHP}`;
  const photo=document.createElement('span');photo.className='photo';const image=book.images.get(m.id);if(m.id!=='player'&&image)photo.style.backgroundImage=`url("${image.photo}")`;
  const hpBar=document.createElement('span');hpBar.className='party43-hp-bar';hpBar.setAttribute('role','meter');hpBar.setAttribute('aria-label',m.name+' Health');hpBar.setAttribute('aria-valuemin','0');hpBar.setAttribute('aria-valuemax',String(maxHP));hpBar.setAttribute('aria-valuenow',String(curHP));
  const hpFill=document.createElement('i');hpFill.className='party43-hp-fill';hpFill.style.width=pct.toFixed(1)+'%';
  const hpText=document.createElement('b');hpText.className='party43-hp-text';hpText.textContent=curHP+'/'+maxHP;
  hpBar.append(hpFill,hpText);
  const name=document.createElement('span');name.className='name';name.textContent=m.name;b.append(photo,hpBar,name);b.onclick=()=>select(m.id);tabs.append(b);
 });
 paging.replaceChildren();if(roster.length>5){const prev=button('Previous party',()=>select(roster[(start+roster.length-1)%roster.length].id)),next=button('Next party',()=>select(roster[(start+5)%roster.length].id));paging.append(prev,next);}
}
function capture(){
 if(current!=='inventory'||invTab!=='INVENTORY')return;
 const m=active();
 const photo=samplePortrait79(m.id);
 if(photo&&book.capture(m.id,m.id==='player'?investments+1:m.level,performance.now()/1000,photo)){drawTabs();drawStats();}
}
function schedule(){clearTimeout(timer);book.select(selected,performance.now()/1000);timer=setTimeout(capture,3050);}
function drawStats(){
 const m=active();
 if(window.OuroborosStats52){
  if(m.id==='player'){
   const used=Number($('boardInner').dataset.usedSlots||0);
   $('carrySlots42').textContent=used+' / '+unlockedBackpackSlots();
  }else $('carrySlots42').textContent=Number($('boardInner').dataset.usedSlots||0)+' used';
 }else{
 for(const [e,old] of originals){e.textContent=old.text;e.setAttribute('style',old.style);}
 const bars=[...stats.querySelectorAll('.bar42>i')];bars.forEach(b=>b.style.width='75%');
 const xp=stats.querySelector('#inventoryProgress').parentElement;xp.hidden=m.id!=='player';at(106,162).hidden=m.id!=='player';
 stats.querySelector('.party43-nextportrait')?.remove();
 if(m.id==='player'){
  portrait.setAttribute('style',book.images.has('player')?playerPortrait:'background-image:none');$('invLevel').textContent='LEVEL '+(investments+1);$('invStamina').textContent=String(previewStamina());
  const used=Number($('boardInner').dataset.usedSlots||0);$('carrySlots42').textContent=used+' / '+unlockedBackpackSlots();
 }else{
  set(12,2,m.name.toUpperCase());set(14,161,'LEVEL '+m.level);m.pools.forEach((n,i)=>set(278,40+36*i,String(n)));set(16,258,String(m.primary[0]));set(121,243,'BASE DAMAGE');set(122,258,String(m.primary[1]));
  m.resists.forEach((n,i)=>set(16+79.5*i,343,n+'%'));set(252,460,String(m.gold));
  const used=Number($('boardInner').dataset.usedSlots||0);$('carrySlots42').textContent=used+' used';
  const stored=book.images.get(m.id);portrait.style.cssText=stored?`background-image:url("${stored.photo}");background-size:427px 640px;background-position:-76px -36px`:'background-image:none';
  const next=document.createElement('span');next.className='t party43-nextportrait';next.style.cssText='left:14px;top:183px;width:314px';next.textContent=stored?'NEXT PORTRAIT: LEVEL '+(stored.level+7):'PORTRAIT PENDING';stats.append(next);
 }
 }
 $('poseButton').hidden=m.id!=='player';$('sortButton').hidden=m.id!=='player';
 document.querySelectorAll('#equipment .loadouts42,#equipment .more42').forEach(e=>e.hidden=m.id!=='player');
 // These controls are sample data, but their per-actor selection follows the
 // native view. Never offer player equip/drop actions while viewing a follower.
 const prompt=$('inventoryPrompts');prompt.dataset.partyActor=m.id;
 playerPromptNodes.forEach(node=>node.hidden=m.id!=='player');
 prompt.querySelectorAll('.party43-prompt').forEach(n=>n.remove());
 if(m.id!=='player'){
  const choose=button((promptDevice==='gamepad'?'A':'LMB')+' · Select follower',()=>{});
  const exit=button((promptDevice==='gamepad'?'B':'Tab')+' · Exit',()=>showScene('hud'));
  for(const b of [choose,exit]){b.className='plate party43-prompt';prompt.append(b);}
 }
 colors();drawEquipment();window.dispatchEvent(new Event('ouroboros-party-stats'));
}
const playerGrid=renderGrid;
function followerGrid(){
 $('sideStorage65').hidden=true;
 const m=active(),inside=$('boardInner'),wornCounts=new Map();
 for(const ix of Object.values(window.OuroborosReference34?.state.equipped.get(m.id)||worn[m.id]||{}))wornCounts.set(ix,(wornCounts.get(ix)||0)+1);
 const carried=m.items.map((ix,key)=>({ix,key,it:itemData[ix%itemData.length]})).filter(({ix})=>{const count=wornCounts.get(ix)||0;if(!count)return true;wornCounts.set(ix,count-1);return false;});
 const items=carried.map(e=>{const [w,h]=itemSize(e.it);return {...e,i:e.key,w,h};}).sort((a,b)=>b.w*b.h-a.w*a.h);
 const surface=usePreviewSurface79(packPreviewSurface79(items,inventoryCapacity.columns,inventoryCapacity.totalRows,inventoryCapacity.totalCells),inside);
 inside.dataset.usedSlots=String(items.reduce((n,e)=>n+e.w*e.h,0));
 for(const {it,key,x,y,w,h} of surface.items){
  const b=button('',()=>itemInfo(it,w,h));b.className='bag-item';b.dataset.itemIndex=key;b.dataset.actor=m.id;b.dataset.storage='main';b.dataset.col=x;b.dataset.row=y;b.dataset.w=w;b.dataset.h=h;b.setAttribute('aria-label',it[0]);b.style.cssText=`left:${x*33}px;top:${y*33}px;width:${w*33}px;height:${h*33}px`;
  b.append(gridItemImage(it));inside.append(b);
 }
 $('capacity').textContent=m.name+' · '+carried.length+' carried sample items';$('itemInfo').replaceChildren();
 $('followerItems43')?.remove();
}
function gridVersion(){const a=active();return [selected,sorted,investments,window.ouroborosCarry42Points||0,a.level,itemData.length,(a.items||[]).join(','),JSON.stringify(window.OuroborosReference34?.state.equipped.get(a.id)||{})].join('|');}
renderGrid=function(){if(selected==='player'){playerGrid();$('followerItems43')?.remove();}else followerGrid();gridKey52=gridVersion();drawStats();};
function reopen52(){if(gridKey52!==gridVersion()||!$('boardInner').querySelector('.bag-item'))renderGrid();drawTabs();schedule();}
function select(id){if(!roster.some(r=>r.id===id))return;window.OuroborosSpecialTray?.close();selected=id;renderGrid();drawTabs();schedule();drawTools();}
const oldTools=drawTools;drawTools=function(){oldTools();if(current==='inventory'){
 toolsButton('Follower: +6 levels',()=>{if(selected==='player')return;active().level+=6;drawStats();schedule();});
 toolsButton('Follower: +1 level',()=>{if(selected==='player')return;active().level++;drawStats();schedule();});
 toolsButton('Clear sample portraits',()=>{book.reset();drawTabs();drawStats();schedule();});
}};
const oldScene=showScene;showScene=function(name){oldScene(name);if(name==='inventory'&&invTab==='INVENTORY'){reopen52();}else{clearTimeout(timer);book.close();}};
const oldTabs=renderInvTabs;renderInvTabs=function(){oldTabs();if(invTab==='INVENTORY'){reopen52();}else{clearTimeout(timer);book.close();}};
const oldPrompts=updatePrompts;updatePrompts=function(){oldPrompts();drawStats();};
previewFidelity.inventory='Production layout and materials · Sample follower data/photos · Skyrim captures the selected character after 3 seconds';
window.OuroborosParty43={roster,book,select,active,draw:renderGrid,capture};
renderGrid();drawTabs();schedule();drawTools();updateFidelityNote();
})();
