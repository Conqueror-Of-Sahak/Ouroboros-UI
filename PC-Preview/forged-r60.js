/* The backpack, filters and capacity read the same physical board. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),stage=$('invCanvas'),bag=$('backpack'),board=$('boardInner');
 if(!stage||!bag||!board)return;
 const ink='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r60/';
 const fixtureStack=previewStackCounts;
 const groups=[['all','All items'],['arms','Arms and armor'],['alchemy','Alchemy and food'],['books','Books'],['keys','Keys'],['goods','Other goods']];
 const category=id=>[0,1,2,3,4,5,6,7,8,9,13,14,15,16,27,30,35].includes(id)?'arms':[10,11,12,20,26,32,34].includes(id)?'alchemy':[17,25].includes(id)?'books':id===23?'keys':'goods';
 let group='all',owner='',scheduled=0;
 function node(tag,parent,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;parent?.append(n);return n;}
 function action(parent,label,callback){const b=node('button',parent);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.addEventListener('click',callback);return b;}
 function art(parent,key){const im=node('img',parent);im.alt='';im.draggable=false;im.src=ink+key+'.png';return im;}
 function write(n,value){const s=String(value??'—');if(n.textContent!==s)n.textContent=s;}
 const housing=node('div',null);housing.id='forgedHousing';housing.setAttribute('aria-hidden','true');bag.prepend(housing);
 stage.dataset.forged='';
 const filters=node('div',bag);filters.id='forgedFilters';filters.setAttribute('role','group');filters.setAttribute('aria-label','Inventory categories');
 const filterButtons=groups.map(([key,label])=>{
  const b=action(filters,label,()=>{
   if(window.OuroborosReference34.state.focus.holding!==null)return;
   group=key;render();
  });
  art(b,'category-'+key);return b;
 });
 const tools=node('div',bag);tools.id='forgedTools';
 const status=node('span',tools,'forged-status');status.setAttribute('aria-live','polite');
 const hint=node('span',tools,'forged-hint');
 const card=node('section',bag);card.id='forgedCard';card.setAttribute('aria-label','Character statistics');
 card.tabIndex=-1;
 const name=node('h2',card);
 art(card,'crest').className='forged-seal';
 const levelLine=node('div',card,'forged-level');
 const level=node('span',levelLine),xpLabel=node('span',levelLine,'forged-xp-label');
 const xpTrack=node('div',card,'forged-xp'),xpFill=node('i',xpTrack);
 xpTrack.setAttribute('role','progressbar');xpTrack.setAttribute('aria-label','Level experience');
 xpTrack.setAttribute('aria-valuemin','0');
 const paintings=[];
 function stat(parent,cls,key,label,file,opensEquipment=false){
  const row=node(opensEquipment?'button':'div',parent,cls);
  row.dataset.stat=key;
  if(opensEquipment){
   row.type='button';row.title='Equipment and loadouts';row.addEventListener('click',()=>window.OuroborosReference34.openActions(true));
  }
  const im=node('img',row);im.alt='';im.draggable=false;im.src=ink+file;
  paintings.push([key+'.icon',im,file]);
  node('span',row,null,label);
  return node('b',row);
 }
 const resources=node('div',card,'forged-pools');
 const poolKeys=['health','magicka','stamina'];
 const pools=poolKeys.map(key=>stat(resources,'forged-resource',key,key[0].toUpperCase()+key.slice(1),'sigil-'+key+'.png'));
 const primary=node('div',card,'forged-primary');
 const values=['armor','damage','carry'].map((key,i)=>stat(primary,'forged-fact',key,['Armor','Damage','Carry Slots'][i],'stat-'+key+'.png',key==='carry'));
 const resist=node('div',card,'forged-resists');resist.setAttribute('role','group');resist.setAttribute('aria-label','Resistances');
 const ledger=node('div',card,'forged-rates');
 const rows=new Map();
 for(const key of ['fire','frost','shock','poison']){
  const label=key[0].toUpperCase()+key.slice(1);
  rows.set(key,stat(resist,'forged-resist',key,label,'../r50/original-'+key+'.png'));
 }
 for(const key of poolKeys){
  const id='regen_'+key,label=key[0].toUpperCase()+key.slice(1)+' regeneration';
  rows.set(id,stat(ledger,'forged-ledger-row',id,label,'../r50/original-'+id+'.png'));
 }
 const goldRow=node('div',card,'forged-gold');
 rows.set('gold',stat(goldRow,'forged-ledger-row','gold','Gold','coins.png'));
 function paintStats(d){
  window.OuroborosStatsOverlay?.paintIdentity(d);
  write(name,d.name?.toLowerCase().replace(/(^|\s)\S/g,v=>v.toUpperCase()));write(level,'Level '+d.level);
  const current=d.experience?.current,required=d.experience?.required;
  const hasXP=Number.isFinite(current)&&Number.isFinite(required)&&required>0;
  xpLabel.hidden=xpTrack.hidden=!hasXP;
  if(hasXP){
   const filled=Math.max(0,Math.min(required,current));
   write(xpLabel,'XP '+Math.round(current)+'/'+Math.round(required));xpFill.style.width=(100*filled/required)+'%';
   xpTrack.setAttribute('aria-valuemax',String(required));xpTrack.setAttribute('aria-valuenow',String(filled));
  }else{xpFill.style.width='0';xpTrack.removeAttribute('aria-valuenow');xpTrack.removeAttribute('aria-valuemax');}
  poolKeys.forEach((key,i)=>{
   write(pools[i],d[key]);
   pools[i].parentNode.title=d.maximum?.[key]==null?'':d[key]+' / '+d.maximum[key];
  });
  [d.armor,d.damage,d.slots].forEach((v,i)=>write(values[i],v));
  for(const [key,element] of rows)write(element,d[key]);
 }
 const sockets={"head":[6.5,4.5,78,82,"Helm"],"body":[-2.5,105.5,96,124,"Chest"],"gaunt":[9.5,251.5,72,76,"Gloves"],"boots":[8.5,362.5,74,98,"Boots"],"cape":[-0.5,474.5,92,118,"Cape"],"necklace":[398.5,15.5,54,60,"Amulet"],"ammo":[393.0,114.5,65,106,"Ammunition"],"shieldL":[378.5,234.5,94,110,"Shield"],"weapon":[380.5,348.0,90,127,"Weapon"],"ringR":[404.5,512.5,42,42,"Ring"]};
 const eq=$('equipment');
 for(const [key,[left,top,width,height,label]] of Object.entries(sockets)){
  let b=eq.querySelector('.slot42[data-kind="'+key+'"]');
  if(!b){b=eq.querySelector('.slot42').cloneNode(true);b.dataset.kind=key;eq.append(b);}
  b.dataset.forgedSlot=label;
  b.style.setProperty('--socket-x',left+'px');b.style.setProperty('--socket-y',top+'px');
  b.style.setProperty('--socket-max-w',width+'px');b.style.setProperty('--socket-max-h',height+'px');
 }
 // The book has a responsive world-to-screen scale. Locate each divider in
 // physical pixels once per layout change, then express it in the button's space.
 const partyRow=stage.querySelector('.party43-tabs');
 function alignPartyDividers(){
  const buttons=Array.from(partyRow.children).filter(n=>n.matches('.party43-tab'));
  if(buttons.length<2 || !partyRow.offsetWidth)return;
  const scale=partyRow.getBoundingClientRect().width/partyRow.offsetWidth;
  if(!scale)return;
  const dpr=window.devicePixelRatio||1, density=scale*dpr;
  const w=Math.max(1,Math.round(8*density)),h=Math.max(1,Math.round(77*density));
  const bounds=buttons.map(button=>button.getBoundingClientRect());
  for(let i=0;i<buttons.length;i++){
   const style=buttons[i].style;
   style.removeProperty('--joint-left');style.removeProperty('--joint-right');
  }
  for(let i=1;i<buttons.length;i++){
   const prev=bounds[i-1],box=bounds[i],style=buttons[i].style;
   const x=Math.round((prev.right+box.left)*.5*dpr-w*.5);
   const left=(x-box.left*dpr)/density;
   style.setProperty('--joint-x',left+'px');
   style.setProperty('--joint-y',(Math.round(box.top*dpr)-box.top*dpr)/density+'px');
   style.setProperty('--joint-w',w/density+'px');style.setProperty('--joint-h',h/density+'px');
   style.setProperty('--joint-left',Math.max(0,left+w/density)+'px');
   buttons[i-1].style.setProperty('--joint-right',Math.max(0,(prev.right*dpr-x)/density)+'px');
  }
 }
 if(partyRow){
  new MutationObserver(alignPartyDividers).observe(partyRow,{childList:true});
  new ResizeObserver(alignPartyDividers).observe($('viewport'));
  window.addEventListener('resize',alignPartyDividers);
  window.addEventListener('ouroboros-route-changed',()=>requestAnimationFrame(alignPartyDividers));
  alignPartyDividers();
 }
 function render(){
  scheduled=0;
  const actor=window.OuroborosParty43?.active();
  if(!actor)return;
  if(owner&&owner!==actor.id)group='all';
  owner=actor.id;
  const player=actor.id==='player', tiles=player?bag.querySelectorAll('#boardInner>.bag-item,.side-cells65>.bag-item'):board.querySelectorAll(':scope>.bag-item');
  for(const tile of tiles){
   const index=Number(tile.dataset.itemIndex),id=player?index:actor.items[index];
   tile.classList.toggle('forged-muted',group!=='all'&&category(id)!==group);
   window.OuroborosLootFrames.attach(tile,actor.id,id);
   const loot=window.OuroborosLootFrames.info(actor.id,id);
   tile.setAttribute('aria-label',[loot.title||itemData[id][0],loot.metal[0],loot.school,Number(tile.dataset.w)*Number(tile.dataset.h)+' slots'].filter(Boolean).join(' · '));
   const stack=player&&(itemData[id][5]==='currency_pouch'?itemData[id][7]:itemData[id][8]);
   if(stack)tile.dataset.stack=stack;else delete tile.dataset.stack;
  }
  filterButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(group===groups[i][0])));
  write(status,player?'':tiles.length+' items');
  write(hint,player?'':'Companion inventory');
 }
 function schedule(){if(!scheduled)scheduled=requestAnimationFrame(render);}
 board.addEventListener('click',e=>{
  const tile=e.target.closest('.bag-item');
  if(!tile||owner==='player')return;
  for(const button of board.querySelectorAll('.bag-item'))button.classList.toggle('active',button===tile);
 });
 board.addEventListener('keydown',e=>{if(e.key==='PageDown'||e.key==='PageUp')e.preventDefault();});
 new MutationObserver(schedule).observe(board,{childList:true});window.addEventListener('ouroboros-party-stats',schedule);
 window.OuroborosForged={details:()=>{window.OuroborosStatsOverlay?.open();card.focus({preventScroll:true});},paintStats,render,get state(){return {group,entries:board.querySelectorAll(':scope>.bag-item').length+(owner==='player'?bag.querySelectorAll('.side-cells65>.bag-item').length:0),owner};}};
 // Apply existing per-placement selections over the new default artwork.
 const catalogue=window.OuroborosInventoryArt50;
 if(catalogue){
  const chosen=key=>{const row=catalogue.rows.find(r=>r.key===key);return row&&catalogue.get(key)!==row.default?catalogue.file(key):null;};
  // The inventory has no enclosing inner frame. Saved grid-frame choices must
  // never create another rectangle inside the separate ornate outer rim.
  const rims=[['character.frame',1138,85,271,699],['stats.frame',1128,76,380,710]].map(([key,x,y,w,h])=>{
    const rim=node('i',bag,'forged-alt-rim');rim.dataset.forgedRim=key;if(key==='stats.frame')rim.dataset.statsRim='';rim.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';return [key,rim];
   });
  const apply=()=>{for(const [key,el] of rims){const file=chosen(key);el.hidden=!file;if(file)el.style.borderImageSource='url("'+inventoryMaterial(file)+'")';}
   for(const key of Object.keys(sockets)){
    const button=eq.querySelector('[data-kind="'+key+'"]'),file=chosen('equip.'+key);
    if(file)button.style.setProperty('--socket-art','url("'+inventoryMaterial(file)+'")');
    else button.style.removeProperty('--socket-art');
   }
   for(const [key,im,defaultFile] of paintings){const file=chosen(key),path=file?ink+'../'+file:ink+defaultFile;if(im.getAttribute('src')!==path)im.src=path;}
  };
  window.addEventListener('ouroboros-art-changed',apply);apply();
 }
 window.OuroborosReference34?.refresh();window.OuroborosStats52?.sync();render();
})();
