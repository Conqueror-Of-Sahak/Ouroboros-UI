/* Pause uses SkyUI's list and action owners. Magic uses the same three-column
   geometry as the native renderer. These rules only style those two owners. */
(() => {
'use strict';
const pause='#screen #scene-pause';
const magic='#screen #scene-inventory #invCanvas.concept43';
const style=document.createElement('style');
style.id='menu-interiors-r46';
style.textContent=`
${magic} .school-atlas46{position:absolute;display:block;background-image:url('../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_magic_schools_r46.png');background-size:300% 300%;background-repeat:no-repeat;pointer-events:none}
${magic} .magic61-category[data-magic-category="8"]>.school-atlas46{display:block!important}
${magic} .magic42-row>.school-atlas46{width:49px!important;height:49px!important;top:11px!important}
${magic} .spell34-facts small,${magic} .spell34-facts strong{left:20px!important;right:14px!important}
${magic} .magic42-info .magic42-title{overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}
${pause} .quest-heading{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,auto) minmax(0,1fr);align-items:center;column-gap:16px}
${pause} .quest-heading h2{grid-column:2;grid-row:1;padding:0!important;width:auto!important;height:auto!important;min-width:0!important;max-width:420px;overflow-wrap:anywhere;text-align:center}
${pause} .quest-heading>img{display:none!important}
${pause} .quest-heading .quest-wing46{height:56px;width:100%;max-width:176px;align-self:center;grid-row:1;background-repeat:no-repeat;pointer-events:none}
${pause} .quest-wing46.left{grid-column:1;justify-self:end;background-position:left center}
${pause} .quest-wing46.right{grid-column:3;justify-self:start;background-position:right center}
${pause}[data-page46="GENERAL STATS"] #pauseRight label{display:flex;justify-content:space-between;gap:18px;align-items:baseline;border-bottom:1px solid #85888236!important;padding:8px 4px}
${pause}[data-page46="GENERAL STATS"] #pauseRight label>span{font-variant-numeric:tabular-nums;text-align:right;color:#e0e0e0}
${pause}[data-page46="SYSTEM"] #pauseRight :is(button,input,select):focus-visible,${pause} #pauseSide button:focus-visible{outline:1px solid #c0c7bf!important;outline-offset:-2px}
${pause} .pause-head:after,${pause} .pause-foot:before{height:1px!important;background:#a1a1a18c!important}
`;
document.head.append(style);

function fitQuest(){
 const heading=document.querySelector('#pauseRight .quest-heading');
 const original=heading?.querySelector('img'), title=heading?.querySelector('h2');
 if(!original||!title)return;
 const design=DATA.questEmblems.find(q=>q.label===questSample()[0]);
 if(!design)return;
 // At the original viewBox scale the two wings keep their own proportions.
 // Show the outside band from each side, never the author's empty title gap.
 const [minX,maxX]=design.bounds_twips;
 for(const side of ['left','right']){
  let wing=heading.querySelector('.quest-wing46.'+side);
  if(!wing){wing=document.createElement('i');wing.className='quest-wing46 '+side;wing.setAttribute('aria-hidden','true');heading.append(wing);}
  const width=Math.max(1,wing.clientWidth),height=wing.clientHeight||56;
  const scale=Math.min(width/2600,height/1180);
  const origin=side==='left'?minX:maxX-width/scale;
  wing.style.backgroundImage='url("'+original.getAttribute('src')+'")';
  wing.style.backgroundSize=(11000*scale)+'px '+(2000*scale)+'px';
  wing.style.backgroundPosition=(-(origin+5500)*scale)+'px '+(height*.5-(1000+(design.bounds_twips[2]+design.bounds_twips[3])*.5)*scale)+'px';
 }
}
const oldPause=renderPause;
renderPause=function(){oldPause();fitQuest();};
window.addEventListener('resize',fitQuest);
const right=document.getElementById('pauseRight');
// Chromium can miss the native scroll owner inside the transformed pause sheet.
const pendingWheels=new WeakMap();
function scrollPauseRecords(event){
 if(event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
    !event.deltaY || Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
 if(current!=='pause' || (pauseTab!=='GENERAL STATS' && pauseTab!=='SYSTEM'))return;
 if(!right.contains(event.target) || !event.target.closest ||
    event.target.closest('input,select,textarea,[contenteditable="true"]'))return;

 const pane=event.target.closest('.save-list') || right;
 const limit=pane.scrollHeight-pane.clientHeight;
 if(limit<=0 || (event.deltaY<0 ? pane.scrollTop<=0 : pane.scrollTop>=limit-0.5))return;

 // A pixel delta is measured outside the scaled sheet; a line or page belongs to the scroll pane.
 let unit=pane.clientHeight/pane.getBoundingClientRect().height;
 if(event.deltaMode===1)unit=parseFloat(getComputedStyle(pane).lineHeight) || 16;
 if(event.deltaMode===2)unit=pane.clientHeight;
 const delta=event.deltaY*unit;
 // Give native scrolling the first frame. Supply accumulated wheel movement only
 // when Chromium missed the scroll pane, so a trackpad gesture never applies twice.
 let batch=pendingWheels.get(pane);
 if(!batch){
  batch={start:pane.scrollTop,delta:0,tab:pauseTab};
  pendingWheels.set(pane,batch);
  requestAnimationFrame(()=>{
   pendingWheels.delete(pane);
   if(current==='pause' && pauseTab===batch.tab && pane.scrollTop===batch.start)
    pane.scrollTop+=batch.delta;
  });
 }
 batch.delta+=delta;
}
// Passive document capture receives compositor-owned wheels over the transformed lists.
document.addEventListener('wheel',scrollPauseRecords,{capture:true,passive:true});
if(window.ResizeObserver)new ResizeObserver(fitQuest).observe(right);
fitQuest();
const requested=new URLSearchParams(location.search).get('tab');
const dest={inventory:0,magic:1,perks:2,map:3,journal:4,quests:4,stats:5,system:5}[requested];
if(requested==='stats'){pauseTab='GENERAL STATS';pausePage='General';renderPause();showScene('pause');window.OuroborosUnified44.sync();}else if(dest!==undefined)window.OuroborosUnified44.select(dest);
document.querySelector('.brand b').textContent='R46 · MAGIC & JOURNAL';
window.OuroborosMenuInteriors46={fitQuest};
})();
