/* Contextual item inspection: live ownership and input actions remain with the
   inventory; rarity artwork frames a measured, readable information surface. */
(()=>{
'use strict';
const screen=document.getElementById('screen'),scene=document.getElementById('scene-inventory'),popup=document.getElementById('popup');
if(!screen||!scene||!popup)return;
const art=window.OuroborosTooltipArt,viewport=document.getElementById('viewport')||screen;
const tip=document.createElement('div');tip.id='inventoryInspect57';tip.setAttribute('role','tooltip');tip.hidden=true;
const chrome=document.createElement('canvas');chrome.className='inspect-art';chrome.setAttribute('aria-hidden','true');
const header=document.createElement('header');header.className='inspect-header';
const title=document.createElement('h2');title.className='inspect-name';
const rarity=document.createElement('p');rarity.className='inspect-rarity';
const category=document.createElement('p');category.className='inspect-category';
const modelWell=document.createElement('div');modelWell.className='inspect-model';header.append(title,rarity,category,modelWell);
const body=document.createElement('div');body.className='inspect-body';
const facts=document.createElement('div');facts.className='inspect-facts';
const qualifiers=document.createElement('div');qualifiers.className='inspect-qualifiers';
const effects=document.createElement('section');effects.className='inspect-effects';
const effectHeading=document.createElement('h3');effectHeading.textContent='Enchantments';
const effectList=document.createElement('ul');effects.append(effectHeading,effectList);
const description=document.createElement('p');description.className='inspect-description';
body.append(facts,qualifiers,effects,description);
const hint=document.createElement('p');hint.className='inspect-reading-hint';hint.textContent='Alt + scroll / Page Up or Down · More details';hint.hidden=true;
const score=document.createElement('p');score.className='inspect-score';score.hidden=true;score.setAttribute('aria-hidden','true');
tip.dataset.modernFrame='tooltip';tip.append(chrome,header,body,score,hint);viewport.append(tip);
const css=document.createElement('style');css.textContent=`
#viewport #inventoryInspect57{position:absolute;z-index:1400;transform-origin:0 0;pointer-events:none;box-sizing:border-box;width:360px;max-width:calc(100% - 16px);max-height:calc(100% - 16px);min-height:154px;display:flex;flex-direction:column;gap:9px;padding:var(--inspect-top,34px) 30px var(--inspect-bottom,44px);background:none;border:0;color:#e0dccf;font:17px/1.3 OuroborosInventoryIronbound,serif;isolation:isolate;overflow:hidden;filter:drop-shadow(0 4px 5px #000b)}
#viewport #inventoryInspect57[hidden],#viewport #inventoryInspect57 [hidden]{display:none!important}
#viewport #inventoryInspect57>.inspect-art{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:-1;pointer-events:none;filter:none}
#viewport #inventoryInspect57 .inspect-header{flex:0 0 auto;min-width:0;position:relative;margin:0;padding:0;border:0}
#viewport #inventoryInspect57 .inspect-name{display:block;margin:0;padding:0;font:normal 22px/1.15 OuroborosInventoryIronbound,serif;letter-spacing:.25px;color:var(--inspect-ink,#d6d8d2);overflow-wrap:anywhere;text-wrap:pretty}
#viewport #inventoryInspect57 .inspect-rarity{display:block;margin:6px 0 0;padding:0;font:normal 17px/1.3 OuroborosInventoryIronbound,serif;color:var(--inspect-ink,#d6d8d2);overflow-wrap:anywhere}
#viewport #inventoryInspect57 .inspect-body{flex:0 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--inspect-metal,#a7a9a6) #111214;position:relative;padding:0 3px 0 0}
#viewport #inventoryInspect57 .inspect-body::-webkit-scrollbar{width:4px}
#viewport #inventoryInspect57 .inspect-body::-webkit-scrollbar-thumb{background:var(--inspect-metal,#a7a9a6)}
#viewport #inventoryInspect57 .inspect-body>.inspect-header{margin-bottom:9px}
#viewport #inventoryInspect57 .inspect-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 20px;padding:9px 0;border:0;margin:0 0 10px}
#viewport #inventoryInspect57 .inspect-fact{display:flex;justify-content:space-between;align-items:baseline;gap:10px;min-width:0;white-space:nowrap}
#viewport #inventoryInspect57 .inspect-fact>span{display:inline;font:inherit;color:#c4bfb1}
#viewport #inventoryInspect57 .inspect-fact>b{font:normal 18px/1.3 OuroborosInventoryIronbound,serif;color:#efe8d7}
#viewport #inventoryInspect57 .inspect-qualifiers p,#viewport #inventoryInspect57 .inspect-description{margin:0 0 9px;padding:0;font:inherit;overflow-wrap:anywhere}
#viewport #inventoryInspect57 .inspect-qualifiers p{color:#c9c8ba}
#viewport #inventoryInspect57 .inspect-effects{margin:0;padding:0;border:0}
#viewport #inventoryInspect57 .inspect-effects h3{margin:0 0 5px;padding:0;font:normal 15px/1.3 OuroborosInventoryIronbound,serif;letter-spacing:.6px;color:var(--inspect-ink,#d6d8d2)}
#viewport #inventoryInspect57 .inspect-effects ul{list-style:none;margin:0;padding:0}
#viewport #inventoryInspect57 .inspect-effects li{position:relative;margin:0 0 8px;padding:0 0 0 13px;overflow-wrap:anywhere;font:inherit;color:#e0dccf}
#viewport #inventoryInspect57 .inspect-effects li::before{content:'·';position:absolute;left:0;top:0;color:var(--inspect-ink,#d6d8d2)}
#viewport #inventoryInspect57 .inspect-description{margin-top:10px;color:#c4c0b2}
#viewport #inventoryInspect57 .inspect-reading-hint{flex:0 0 auto;margin:0;padding:5px 0 0;border-top:1px solid #9e998b40;font:normal 13px/1.25 OuroborosInventoryIronbound,serif;color:#c0bdaf}
`;
document.head.append(css);
const selector='#boardInner .bag-item,.side-cells65 .bag-item,#equipment .slot42';
let anchor=null,pending=null,record=null,revision=0,paintQueued=0,lastController='';
function activeInventory57(){
 return (typeof current==='undefined'||current==='inventory')&&!scene.hidden&&scene.getClientRects().length>0&&invTab==='INVENTORY';
}
function canInspect57(node){
 const holding=window.OuroborosReference34?.state.focus.holding;
 return activeInventory57()&&popup.hidden&&!screen.hasAttribute('aria-busy')&&node?.isConnected!==false&&!!node?.getClientRects().length&&(holding===null||holding===undefined);
}
function close(){
 if(anchor){
  const ids=(anchor.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tip.id);
  if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');
 }
 window.OuroborosItemModels?.clear(modelWell);anchor=null;pending=null;record=null;tip.hidden=true;revision++;
 // Visibility belongs to hidden, not the asynchronous artwork/layout owners.
 // Also clear inline display left by older fits before applying the hidden rule.
 tip.style.removeProperty('display');
 if(paintQueued){cancelAnimationFrame(paintQueued);paintQueued=0;}
}
function model(node){
 const owner=OuroborosParty43.active(),tile=node.matches('.bag-item');
 const index=tile?Number(node.dataset.itemIndex):window.OuroborosReference34?.state.equipped.get(owner.id)?.[node.dataset.kind];
 const id=tile&&node.dataset.actor?owner.items[index]:index;
 const it=Number.isInteger(id)&&itemData[id];if(!it)return null;
 const f=window.OuroborosConcept43?.sampleItemFacts[it[0]]||{},loot=window.OuroborosLootFrames?.info(owner.id,id);
 const band=loot?.band??0,tone=art?.rarity(band)||{id:'common',label:'Common',metal:'#a7a9a6',ink:'#d6d8d2'};
 const rows=[];
 for(const [key,label]of [['armor','Armor'],['damage','Damage']])if(f[key]!=null)rows.push([label,String(f[key])]);
 rows.push(['Slots',String(itemSize(it).reduce((w,h)=>w*h,1))]);
 if(Number.isFinite(it[4]))rows.push(['Weight',String(it[4])]);
 if(f.value!=null)rows.push(['Value',String(f.value)]);
 return {owner:owner.id,id,band,rarity:tone.id,label:tone.label,metal:tone.metal,ink:tone.ink,
  name:loot?.title||it[0],baseName:it[0],category:f.kind||({head:'Helmet',body:'Body armor',gaunt:'Gauntlets',boots:'Boots',cape:'Cloak',weapon:'Weapon',shieldL:'Shield',necklace:'Necklace',ringR:'Ring',ammo:'Ammunition'}[window.OuroborosReference34?.equipmentSlot(it[0])]||it[6]||'Item'),instanceId:node.dataset.instanceId||null,formId:node.dataset.formId||null,score:loot?.score??0,facts:rows,
  school:loot?.school||null,tempering:f.tempering??null,kind:f.kind??null,status:f.status??null,
  effects:[...(loot?.affixes||[]).map(a=>String(a[1])),...(Array.isArray(f.effects)?f.effects.map(String):[])],
  description:f.description==null?'':String(f.description)};
}
function paint(){
 if(window.OuroborosTooltipReference63){window.OuroborosTooltipReference63.refresh();return;}
 if(paintQueued)return;
 paintQueued=requestAnimationFrame(()=>{paintQueued=0;if(!tip.hidden&&record)(window.OuroborosModernARPG?window.OuroborosModernARPG.render(chrome,record.rarity):art?.render(chrome,record.rarity)).catch(e=>window.__previewFailure?.('Cannot draw item tooltip: '+e.message));});
}
function position(){
 if(!anchor||tip.hidden||!record)return;
 if(!canInspect57(anchor)){close();return;}
 if(window.OuroborosTooltipReference63){window.OuroborosTooltipReference63.refresh();return;}
 const vr=viewport.getBoundingClientRect(),nr=anchor.getBoundingClientRect();
 // Match native Theme::Scale(), independently of the expanded inventory shell.
 const scale=.78*Math.min(vr.width/1536,vr.height/864);
 const footer=document.getElementById('referenceControls34'),footerRect=footer?.getBoundingClientRect(),gap=8*scale;
 const safeHeight=footerRect?.height>0&&getComputedStyle(footer).visibility!=='hidden'?Math.min(vr.height,Math.max(154*scale,footerRect.top-vr.top-gap)):vr.height;
 const available={w:vr.width/scale,h:safeHeight/scale};tip.dataset.usableViewportHeight=String(safeHeight);tip.dataset.footerClearance=String(gap);
 const def=art?.contracts?.[record.rarity],design={width:420,side:26,top:32,bottom:28};
 const cardWidth=Math.min(design.width,available.w-16);
 tip.style.setProperty('width',cardWidth+'px','important');tip.dataset.narrowModel=String(cardWidth<390);
 const maxHeight=Math.max(154,available.h-16);
 tip.style.maxHeight=maxHeight+'px';
 tip.style.setProperty('--inspect-top',(design.top??34)+'px');tip.style.setProperty('--inspect-bottom',(design.bottom??44)+'px');
 tip.style.paddingInline=(design.side??30)+'px';
 const scrollTitle=header.offsetHeight>maxHeight-(design.top??34)-(design.bottom??44)-75;
 if(scrollTitle&&header.parentElement!==body)body.prepend(header);
 else if(!scrollTitle&&header.parentElement===body)tip.insertBefore(header,body);
 tip.dataset.scrollTitle=String(scrollTitle);
 hint.hidden=true;
 const overflow=body.scrollHeight>body.clientHeight+1;hint.textContent=document.getElementById('promptMode')?.value==='gamepad'?'Item Actions · Full Details to scroll':'Alt + scroll / Page Up or Down · More details';hint.hidden=!overflow;tip.dataset.overflow=String(overflow);
 const special=document.getElementById('sideStorage65'),board=document.getElementById('board');
 const edge=anchor.matches('.bag-item')?Math.max(board.getBoundingClientRect().right,special&&!special.hidden?special.getBoundingClientRect().right:0):nr.right;
 const a={x:(nr.left-vr.left)/scale,y:(nr.top-vr.top)/scale,w:nr.width/scale,h:nr.height/scale};
 const preferredRight=(edge-vr.left)/scale;
 const size={w:tip.offsetWidth,h:tip.offsetHeight};
 const at=art?.place(size,a,available,preferredRight)||{x:Math.max(8,Math.min(preferredRight+12,available.w-size.w-8)),y:Math.max(8,Math.min(a.y,available.h-size.h-8))};
 tip.style.transform='scale('+scale+')';
 tip.style.left=(at.x*scale)+'px';tip.style.top=(at.y*scale)+'px';tip.dataset.referenceScale=String(scale);paint();
}
function show(node){
 if(!node?.matches(selector)||!canInspect57(node)){close();return;}
 const next=model(node);if(!next){close();return;}
 if(anchor!==node){
  close();anchor=node;
  const ids=(node.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);node.setAttribute('aria-describedby',[...ids,tip.id].join(' '));
 }
 // ARIA keeps the accessible name; a second native browser tooltip would
 // cover the custom item's name and rarity. Reapply on same-anchor refreshes.
 if(!node.hasAttribute('aria-label')&&node.hasAttribute('title'))node.setAttribute('aria-label',node.getAttribute('title'));
 node.removeAttribute('title');
 record=next;const current=++revision;
 if(header.parentElement===body)tip.insertBefore(header,body);
 tip.dataset.rarity=record.rarity;tip.style.setProperty('--inspect-metal',record.metal);tip.style.setProperty('--inspect-ink',record.ink);
 title.textContent=record.name;
 tip.dataset.baseName=record.baseName;rarity.textContent=record.label+' '+record.baseName;category.textContent=record.category.replace(/(^|\s)\S/g,c=>c.toUpperCase());score.textContent='Enchantment score  '+record.score;
 // Use the same exact-instance model provider as Full Details.
 window.OuroborosItemModels?.show(modelWell,{owner:record.owner,itemId:record.id,instanceId:record.instanceId,formId:record.formId,name:record.name,rotationRate:record.rarity==='exquisite'?13:8});
 rarity.setAttribute('aria-label','Enchantment rarity: '+rarity.textContent);
 facts.replaceChildren();
 for(const [label,value]of record.facts){const row=document.createElement('div');row.className='inspect-fact';const key=document.createElement('span'),val=document.createElement('b');key.textContent=label;val.textContent=value;row.append(key,val);facts.append(row);}
 qualifiers.replaceChildren();
 for(const value of [record.kind,record.school?'Spell tome · '+record.school:null,record.tempering?'Tempering: '+record.tempering:null,record.status])if(value){const p=document.createElement('p');p.textContent=String(value);qualifiers.append(p);}
 qualifiers.hidden=!qualifiers.childElementCount;
 effects.hidden=!record.effects.length;effectList.replaceChildren();
 for(const effect of record.effects){const li=document.createElement('li');li.textContent=effect;effectList.append(li);}
 description.textContent=record.description;description.hidden=!record.description;
 body.scrollTop=0;tip.style.removeProperty('display');tip.hidden=false;position();
 (window.OuroborosTooltipReference63?window.OuroborosTooltipReference63.loadFrame(record.rarity):window.OuroborosModernARPG?window.OuroborosModernARPG.loadFrame(record.rarity):art?.load(record.rarity)).then(()=>{if(current===revision&&!tip.hidden)position();}).catch(e=>window.__previewFailure?.('Cannot load item tooltip: '+e.message));
}
function scrollDetails(delta){
 if(tip.hidden||body.scrollHeight<=body.clientHeight+1)return false;
 body.scrollTop=Math.max(0,Math.min(body.scrollTop+delta,body.scrollHeight-body.clientHeight));return true;
}
for(const event of ['pointerover','focusin','click'])scene.addEventListener(event,e=>{
 const n=e.target.closest?.(selector);
 if(e.type==='pointerover'&&n===anchor&&n?.contains(e.relatedTarget))return;
 if(n&&e.type!=='pointerover'&&popup.hidden&&screen.hasAttribute('aria-busy')){pending=n;return;}
 pending=null;if(n)show(n);else if(!tip.hidden)close();
});
for(const event of ['pointerout','focusout'])scene.addEventListener(event,e=>{
 if(anchor&&anchor.contains(e.target)&&!anchor.contains(e.relatedTarget))close();
});
window.addEventListener('wheel',e=>{
 if(!e.altKey||tip.hidden||!anchor?.isConnected)return;
 const target=e.target;
 if(!anchor.contains(target)&&!tip.contains(target)&&document.activeElement!==anchor&&document.getElementById('promptMode')?.value!=='gamepad')return;
 const delta=e.deltaY*(e.deltaMode===1?22:e.deltaMode===2?body.clientHeight:1);
 if(scrollDetails(delta)){e.preventDefault();e.stopImmediatePropagation();}
},{capture:true,passive:false});
window.addEventListener('keydown',e=>{
 if(e.altKey&&['PageUp','PageDown'].includes(e.key)&&scrollDetails((e.key==='PageUp'?-1:1)*Math.max(22,body.clientHeight*.85))){e.preventDefault();e.stopImmediatePropagation();return;}
 if(e.key==='Escape'&&!tip.hidden&&popup.hidden){window.OuroborosReference34?.cancelMove?.();close();e.preventDefault();e.stopImmediatePropagation();}
},true);
new MutationObserver(()=>{
 if(screen.hasAttribute('aria-busy')){close();return;}
 const n=pending;pending=null;
 if(n?.isConnected)show(n);else if(!anchor?.isConnected||!anchor.getClientRects().length)close();
}).observe(screen,{attributes:true,attributeFilter:['aria-busy']});
new MutationObserver(()=>{if(!popup.hidden)close();}).observe(popup,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(()=>{if(!activeInventory57())close();}).observe(scene,{attributes:true,attributeFilter:['hidden','class','style']});
window.addEventListener('ouroboros-party-stats',()=>{if(anchor&&(!anchor.isConnected||anchor.matches('.slot42')))close();});
popup.addEventListener('keydown',e=>{
 if(e.key!=='Tab'||!popup.classList.contains('actions34'))return;
 const buttons=[...popup.querySelectorAll('button:not(:disabled)')].filter(n=>n.getClientRects().length);
 const first=buttons[0],last=buttons.at(-1);
 if((e.shiftKey&&e.target===first)||(!e.shiftKey&&e.target===last)){
  e.preventDefault();e.stopPropagation();(e.shiftKey?last:first).focus({preventScroll:true});
 }
});
// Directional focus on an empty cell must dismiss the previous item's card.
// This observes the existing state; no gamepad action or polling owner changes.
function followController(){
 const state=window.OuroborosReference34?.state,focus=state?.focus;
 if(document.getElementById('promptMode')?.value==='gamepad'&&focus&&activeInventory57()&&popup.hidden&&!screen.hasAttribute('aria-busy')){
  const owner=window.OuroborosParty43?.active()?.id,key=[owner,focus.board,focus.column,focus.row,focus.equipment,focus.holding].join(':');
  if(key!==lastController){
   lastController=key;
   let node;
   if(focus.equipment)node=[...document.querySelectorAll('#equipment .slot42')].find(n=>n.dataset.kind===focus.equipment);
   else{const host=document.getElementById(focus.board==='quest'?'questBoard65':focus.board==='keys'?'keysBoard65':'boardInner');node=[...(host?.querySelectorAll('.bag-item')||[])].find(n=>focus.column>=+n.dataset.col&&focus.column<+n.dataset.col+ +n.dataset.w&&focus.row>=+n.dataset.row&&focus.row<+n.dataset.row+ +n.dataset.h);}
   if(node)show(node);else close();
  }
 }else{lastController='';if(!activeInventory57()&&!tip.hidden)close();}
 requestAnimationFrame(followController);
}
new ResizeObserver(()=>{if(!tip.hidden)paint();}).observe(tip);
window.addEventListener('ouroboros-grid-move-cancel',close);
window.addEventListener('ouroboros-route-changed',close);
window.addEventListener('resize',()=>{if(!tip.hidden)position();});
new ResizeObserver(()=>{if(!tip.hidden)position();}).observe(viewport);
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(()=>{if(!tip.hidden)position();}));
document.addEventListener('scroll',e=>{if(!tip.contains(e.target))close();},true);
window.OuroborosInventoryInspect={show,close,scrollDetails,model,state:()=>({visible:!tip.hidden,record,overflow:tip.dataset.overflow==='true',scrollTop:body.scrollTop,scrollHeight:body.scrollHeight,bodyHeight:body.clientHeight,artReady:chrome.dataset.artReady==='true',modelState:modelWell.dataset.modelState,modelAvailable:!!window.OuroborosItemModels?.available})};
requestAnimationFrame(followController);
})();
