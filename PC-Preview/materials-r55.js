/* The book, grid ground and save-list controls live outside the fog targets. */
(()=>{
 'use strict';
 const host=document.getElementById('menuWindow48'),board=document.getElementById('board');
 if(!host||!board)return;
 const plate=document.createElement('i');
 plate.id='gridPlate55';plate.setAttribute('data-shared-window-art','grid-ground');plate.setAttribute('aria-hidden','true');
 board.before(plate);
 const css=document.createElement('style');css.id='surfaces-r55';
 css.textContent=`
 #screen #menuWindow48[data-book55] #menuCover49{background:none!important}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #equipment .slot42 .square42:before{background:transparent!important}
 #invCanvas .r55-heading{box-sizing:border-box;pointer-events:none;color:#d7d0bf;font-family:OuroborosInventoryIronbound,serif;border:1px solid #77766a85;background:linear-gradient(90deg,#0c0d0eea,#141617e8,#0c0d0eea);box-shadow:inset 0 1px #a7a59a42,inset 0 -2px #020303bf}
 #invCanvas .r55-heading{position:absolute;display:flex;justify-content:space-between;align-items:center;padding:0 11px;gap:8px;font-size:18px;line-height:1;z-index:2}
 #invCanvas .r55-heading span:last-child{font-size:14px;color:#beb9a8}
 #screen #menuWindow48 #invCanvas.concept43 .stats42 .r57-base{position:absolute;bottom:0;display:block!important;aspect-ratio:490/124;background:url("../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r57/stats-base.png") center/contain no-repeat;pointer-events:none}
 #screen #menuWindow48 #invCanvas.concept43 .stats42 .r57-joint{position:absolute;display:block!important;background:#0a0a0b;pointer-events:none;overflow:hidden}
 #screen #invCanvas .r57-joint>i{position:absolute;top:0;bottom:0;width:var(--post57);background-image:url("../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r52/reference-panel.png");background-size:var(--sheet-w57) var(--sheet-h57);background-repeat:no-repeat}
 #screen #invCanvas .r57-joint>i:first-child{left:0;background-position:var(--left57) var(--sample-y57)}
 #screen #invCanvas .r57-joint>i:last-child{right:0;background-position:var(--right57) var(--sample-y57)}
 #screen #menuWindow48 #invCanvas.concept43 .stats42 .r52-ledger{top:var(--gold-y57)!important;height:var(--gold-h57)!important;left:var(--gold-x57)!important;right:auto!important;width:var(--gold-w57)!important;border-width:1px;padding:0 8px;font:15px/1 OuroborosInventoryIronbound,serif;word-spacing:2px;letter-spacing:.25px;background:linear-gradient(90deg,#10100f,#080809 80%);font-variant-numeric:tabular-nums}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 .party43-tab .name{left:1px!important;right:1px!important;bottom:1px!important;font:14px/16px OuroborosInventoryIronbound,serif!important;letter-spacing:.05px!important;text-transform:none!important;text-shadow:0 1px 2px #000;color:#eee4cf}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 .party43-tab:is([aria-selected=true],:focus-visible){outline:1px solid #c1b396!important;outline-offset:-1px!important;box-shadow:inset 0 -2px #ac9b78!important}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 .stats42:before,#screen #menuWindow48 #scene-inventory #invCanvas.concept43 .stats42:after{content:"";display:block!important;position:absolute;top:85px!important;bottom:var(--lower-h57,0px)!important;width:2px!important;height:auto!important;background:linear-gradient(90deg,#66675e,#222422);opacity:1!important;pointer-events:none;z-index:1}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 .stats42:before{left:0!important;right:auto!important}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 .stats42:after{right:0!important;left:auto!important}
 #gridPlate55{position:absolute;pointer-events:none;background:transparent}
 #screen #scene-pause[data-saves55] #pauseRight{overflow-x:hidden!important}
 #screen #scene-pause[data-saves55] #pauseRight .scroll{overflow-x:hidden!important;overflow-y:auto!important;scrollbar-width:thin;scrollbar-color:#848786 #242526;scrollbar-gutter:stable}
 #screen #scene-pause[data-saves55] #pauseRight .scroll::-webkit-scrollbar{width:6px;height:0}
 #screen #scene-pause[data-saves55] #pauseRight .scroll::-webkit-scrollbar-track{background:#242526}
 #screen #scene-pause[data-saves55] #pauseRight .scroll::-webkit-scrollbar-thumb{background:#848786;border:1px solid #292a2a;border-radius:2px}
 #screen #scene-pause[data-saves55] #pauseRight [data-native-rail55]{scrollbar-color:transparent transparent}
 #screen #scene-pause[data-saves55] #pauseRight [data-native-rail55]::-webkit-scrollbar-thumb,#screen #scene-pause[data-saves55] #pauseRight [data-native-rail55]::-webkit-scrollbar-track{background:transparent!important;border:0!important}
 #screen #scene-pause[data-saves55] #pauseRight .scroll::-webkit-scrollbar:horizontal{display:none}
 #screen #scene-pause[data-saves55] #pauseRight .selectable{box-sizing:border-box;min-width:0;max-width:100%;background:transparent!important;outline:0!important;border:0!important;box-shadow:none!important}
 #screen #scene-pause[data-saves55] #pauseRight .selectable:is(.active,:hover,:focus-visible){background:linear-gradient(90deg,#86939b26,transparent 90%)!important;box-shadow:inset 2px 0 #aeb4b1!important}
 #screen #scene-pause[data-saves55] #pauseRight .selectable>:is(.selection48-border,.control47-frame,.surface47,.component-book64,.fit52-layer,.focus-halo-r27,.joined-frame22,.hooked-frame-r25,.engraved-normal,.engraved-glow,.engraved-pressed){display:none!important}
 #screen #scene-pause[data-saves55] .fix36-scrollbar[aria-disabled="true"]{display:none!important}
 #screen #scene-pause[data-saves55] #pauseRight .fix36-scrollbar{display:none!important}
 `;document.head.append(css);
 const backpack=document.getElementById('backpack'),sidebar=backpack.querySelector('.side-stats'),stats=sidebar.querySelector('.stats42');
 function heading(name){const h=document.createElement('div');h.className='r55-heading';const title=document.createElement('span'),detail=document.createElement('span');title.textContent=name;h.append(title,detail);backpack.append(h);return h;}
 const bag=heading('Backpack'),partyHeading=heading('Party');
 const rosterTabs=sidebar.querySelector('.party43-tabs');
 rosterTabs.addEventListener('keydown',e=>{
  const tab=e.target.closest('.party43-tab'),party=window.OuroborosParty43;
  if(!tab||!party||!document.getElementById('popup').hidden||window.OuroborosMorph62?.state.active)return;
  const count=party.roster.length,index=party.roster.findIndex(m=>m.id===tab.dataset.actor);
  const step={ArrowLeft:(index+count-1)%count,ArrowRight:(index+1)%count,Home:0,End:count-1}[e.key];
  if(step===undefined||index<0)return;
  e.preventDefault();e.stopPropagation();party.select(party.roster[step].id);
  rosterTabs.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});
 });
 const sheet=stats.querySelector('.r52-host'),ledger=stats.querySelector('.r52-ledger');
 const extension=document.createElement('div'),joint=document.createElement('div');
 extension.className='r57-base';joint.className='r57-joint';
 for(const side of [joint,extension])side.setAttribute('aria-hidden','true');
 joint.append(document.createElement('i'),document.createElement('i'));
 stats.insertBefore(joint,ledger);stats.insertBefore(extension,ledger);
 function display(n,value){const t=String(value);if(n.textContent!==t)n.textContent=t;}
 function refreshHeadings(){
  const party=window.OuroborosParty43;if(!party||!board.offsetWidth)return;
  display(bag.lastChild,(ledger.querySelector('span:last-child')?.textContent||'').replace(/^Slots\s*/i,'')+' slots');
  display(partyHeading.lastChild,(party.roster.findIndex(m=>m.id===party.active().id)+1)+' / '+party.roster.length);
 }
 function fitBase(){
  if(!sheet.offsetWidth)return;
  const width=sheet.offsetWidth,scale=width/640,end=sheet.offsetTop+sheet.offsetHeight;
  const silver=document.documentElement.dataset.reviewEdition==='ultraSilver';
  const x=silver?sheet.offsetLeft+32*scale:sheet.offsetLeft+width*4/498,w=silver?width-64*scale:width*490/498,top=stats.clientHeight-(silver?5*scale:w*124/490);
  const goldTop=silver?Math.min(end,top):Math.max(end,top-46*width/498);
  Object.assign(extension.style,{left:x+'px',width:w+'px'});stats.style.setProperty('--sill58',(5*scale)+'px');
  for(const [k,v] of Object.entries({'--lower-h57':stats.clientHeight-goldTop,'--gold-x57':x,'--gold-y57':goldTop,'--gold-w57':w,'--gold-h57':top-goldTop}))stats.style.setProperty(k,v+'px');
  Object.assign(joint.style,{left:sheet.offsetLeft+32*scale+'px',top:end+'px',width:576*scale+'px',height:goldTop-end+'px'});
  for(const [k,v] of Object.entries({'--post57':24*scale,'--sheet-w57':width,'--sheet-h57':661*scale,'--sample-y57':-564*scale,'--left57':-32*scale,'--right57':-584*scale}))joint.style.setProperty(k,v+'px');
 }
 new MutationObserver(fitBase).observe(document.documentElement,{attributes:true,attributeFilter:['data-review-edition']});
 const resizeBase=new ResizeObserver(fitBase);resizeBase.observe(sheet);resizeBase.observe(stats);
 new MutationObserver(refreshHeadings).observe(ledger,{characterData:true,childList:true,subtree:true});
 window.addEventListener('ouroboros-party-stats',refreshHeadings);
 function fit(){
  if(!board.offsetWidth)return;
  for(const [h,x,w] of [[bag,board.offsetLeft,board.offsetWidth],[partyHeading,sidebar.offsetLeft,sidebar.offsetWidth]]){
   Object.assign(h.style,{left:x+'px',top:(board.offsetTop-38)+'px',width:w+'px',height:'30px'});
  }
  refreshHeadings();fitBase();
  Object.assign(plate.style,{left:board.offsetLeft+'px',top:board.offsetTop+'px',width:board.offsetWidth+'px',height:board.offsetHeight+'px',zIndex:getComputedStyle(board).zIndex});
 }
 const pauseRight=document.getElementById('pauseRight'),rail=document.createElement('i'),thumb=document.createElement('i');
 rail.className='r55-save-rail';rail.setAttribute('aria-hidden','true');rail.append(thumb);
 Object.assign(rail.style,{position:'absolute',width:'1px',pointerEvents:'none',background:'#686b6480',zIndex:'5'});
 Object.assign(thumb.style,{position:'absolute',left:'-1px',width:'3px',borderRadius:'1px',background:'#9b9e96'});
 let list=null;
 function paintRail(){
  if(!list)return;
  const h=list.clientHeight,range=list.scrollHeight-h;
  rail.hidden=h<1||range<1;
  if(rail.hidden)return;
  const r=list.getBoundingClientRect(),p=pauseRight.getBoundingClientRect(),sx=pauseRight.offsetWidth/p.width,sy=pauseRight.offsetHeight/p.height;
  const grip=Math.max(14,h*h/list.scrollHeight);
  Object.assign(rail.style,{left:((r.right-p.left)*sx-5)+'px',top:((r.top-p.top)*sy)+'px',height:h+'px'});
  Object.assign(thumb.style,{height:grip+'px',top:((h-grip)*list.scrollTop/range)+'px'});
 }
 const railResize=new ResizeObserver(paintRail);
 function railFor(next){
  if(list===next)return;
  if(list){list.removeEventListener('scroll',paintRail);railResize.unobserve(list);list.removeAttribute('data-native-rail55');}
  rail.remove();list=next;
  if(list){list.setAttribute('data-native-rail55','');pauseRight.append(rail);list.addEventListener('scroll',paintRail,{passive:true});railResize.observe(list);paintRail();}
 }
 pauseRight.addEventListener('keydown',e=>{
  if(!list||!list.contains(e.target)||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  const rows=[...list.querySelectorAll('button:not(:disabled)')],i=rows.indexOf(e.target);if(i<0)return;
  const target=e.key==='Home'?0:e.key==='End'?rows.length-1:Math.max(0,Math.min(rows.length-1,i+(e.key==='ArrowDown'?1:-1)));
  e.preventDefault();e.stopPropagation();rows[target].focus({preventScroll:true});
  if(e.key==='Home'){list.scrollTop=0;return;}
  if(e.key==='End'){list.scrollTop=list.scrollHeight;return;}
  const r=rows[target].getBoundingClientRect(),bounds=list.getBoundingClientRect(),scale=list.offsetHeight/bounds.height;
  if(r.bottom>bounds.bottom)list.scrollTop+=(r.bottom-bounds.bottom)*scale;
  else if(r.top<bounds.top)list.scrollTop-=(bounds.top-r.top)*scale;
 });
 function sync(){
  const i=window.OuroborosUnified44.activeIndex();
  host.toggleAttribute('data-book55',[0,1,4,5,6].includes(i));
  const saves=i===6&&['Save','Load'].includes(pausePage);document.getElementById('scene-pause').toggleAttribute('data-saves55',saves);
  railFor(saves?pauseRight.querySelector('.save-list'):null);
  fit();
 }
 new ResizeObserver(fit).observe(board);
 new MutationObserver(sync).observe(document.getElementById('unifiedNav44'),{subtree:true,attributes:true,attributeFilter:['aria-selected']});
 new MutationObserver(sync).observe(document.getElementById('pauseRight'),{childList:true});
 sync();
})();
