(() => {
'use strict';
const sc=document.querySelector('#invCanvas .stats42'),api=window.OuroborosInventoryArt50;
if(!sc||!window.OuroborosSheet52)return;
const css=document.createElement('style');css.textContent=`
#screen #scene-inventory #invCanvas.concept43 .stats42{background:none!important;box-shadow:none!important;border:none!important}
@layer R52Stats {#screen #menuWindow48 #scene-inventory #invCanvas.concept43 .stats42>:not(.r52-host):not(.r52-ledger):not(.r57-base):not(.r57-joint){display:none!important;visibility:hidden!important}}
#screen #scene-inventory #invCanvas.concept43 .stats42:before,#screen #scene-inventory #invCanvas.concept43 .stats42:after{display:none!important}
#screen #scene-inventory #invCanvas.concept43 .stats42>.r52-host{position:absolute!important;left:0!important;top:91px!important;width:100%!important;aspect-ratio:640/661;display:block!important;margin:0!important;border:none!important;padding:0!important}
#screen #scene-inventory #invCanvas.concept43 .r52-ledger{position:absolute;left:7%;right:7%;display:flex;align-items:center;gap:4px;padding:2px 5px;border:3px solid transparent;box-sizing:border-box;border-image-slice:64;border-image-repeat:stretch;font:13px/20px OuroborosInventoryIronbound,serif;color:#c7baa2}
#screen #scene-inventory #invCanvas.concept43 .r52-ledger img{position:static!important;width:14px!important;height:14px!important}#screen #scene-inventory #invCanvas.concept43 .r52-ledger span:last-child{margin-left:auto}
`;document.head.append(css);
const host=document.createElement('div');host.className='r52-host';host.setAttribute('role','group');host.setAttribute('aria-label','Character statistics');sc.append(host);
const foot=document.createElement('div');foot.className='r52-ledger';const coin=document.createElement('img'),gold=document.createElement('span'),slots=document.createElement('span');coin.alt='';foot.append(coin,gold,slots);sc.append(foot);
const ink='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/';
const sheet=OuroborosSheet52.create(host,{url:p=>ink+p,equipment:()=>{
 window.OuroborosReference34?.openActions(true);
}});
function sync(){
 const party=window.OuroborosParty43;if(!party)return;
 const a=party.active(),player=a.id==='player',d={...OuroborosSheet52.sample,fractions:{...OuroborosSheet52.sample.fractions}};
 d.race=a.race||'';
 if(player){
  if(window.OuroborosCoinPouches)d.gold=window.OuroborosCoinPouches.total.toLocaleString('en');
  d.experience={current:700,required:1000};d.fractions.xp=d.experience.current/d.experience.required;
  d.level+=investments;d.stamina=previewStamina();d.fractions.stamina=1;
  d.slots=document.getElementById('carrySlots42')?.textContent||d.slots;
  if(!party.book.images.has('player'))d.portrait=null;
 }else{
  d.name=a.name.toUpperCase();d.level=a.level;[d.health,d.magicka,d.stamina]=a.pools;[d.armor,d.damage]=a.primary;
  ['fire','frost','shock','poison'].forEach((n,i)=>d[n]=a.resists[i]+'%');d.gold=a.gold.toLocaleString('en');
  ['regen_health','regen_magicka','regen_stamina'].forEach((key,i)=>{d[key]=Number.isFinite(a.regen?.[i])?a.regen[i].toFixed(1)+'%':'—';});
  d.slots=document.getElementById('carrySlots42')?.textContent||'0 used';
  d.fractions={health:1,magicka:1,stamina:1,xp:null};d.experience=null;
 }
 // Browser portraits are samples; the native view captures the chosen actor.
 d.portrait=window.OuroborosReference34?.previewPortrait(a.id)||party.book.images.get(a.id)?.photo||null;
 const maxPools=a.maxPools||(player?[400,340,d.stamina]:[d.health,d.magicka,d.stamina]);
 d.maximum={health:maxPools[0],magicka:maxPools[1],stamina:player?d.stamina:maxPools[2]};
 d.carry=d.slots;window.OuroborosForged?.paintStats(d);if(host.clientWidth)sheet.paint(d);const amount='Gold  '+d.gold,capacity='Slots  '+d.slots;
 if(gold.textContent!==amount)gold.textContent=amount;if(slots.textContent!==capacity)slots.textContent=capacity;
 const image=api.file('gold.icon'),border=api.file('gold.frame');if(image&&coin.dataset.path!==image){coin.dataset.path=image;coin.src=ink+image;}
 if(border&&foot.dataset.path!==border){foot.dataset.path=border;foot.style.borderImageSource='url("'+ink+border+'")';}

}
let requested=false;function schedule(){if(!requested){requested=true;requestAnimationFrame(()=>{requested=false;sync();});}}
window.addEventListener('ouroboros-art-changed',schedule);window.addEventListener('ouroboros-party-stats',sync);
new ResizeObserver(schedule).observe(host);window.OuroborosStats52={sync:schedule,sheet};sync();
})();
