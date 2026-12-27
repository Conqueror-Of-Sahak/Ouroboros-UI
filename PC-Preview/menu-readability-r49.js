/* R49. Only the shared in-game window and its inventory controls. */
(() => {
'use strict';
const host=window.OuroborosMenuWindow48?.host;
if(!host)return;
const root='#screen #menuWindow48',inv=root+' #scene-inventory #invCanvas.concept43';
const art='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/';
const cover=document.createElement('div');cover.id='menuCover49';cover.setAttribute('data-shared-window-art','cover');cover.setAttribute('aria-hidden','true');host.prepend(cover);
const style=document.createElement('style');style.textContent=`
${root} #menuCover49{position:absolute;left:.65104167%;top:2.31481481%;width:98.69791667%;height:92.59259259%;pointer-events:none;background:none}
${root} #scene-inventory>.world,${root} #scene-pause>.world{display:none!important}
${root} #unifiedNav44{display:block;box-sizing:border-box;padding:0;gap:0;margin:0;overflow:visible;scrollbar-width:none}
${root} #unifiedNav44 .menu-title45{top:0;left:33%;width:34%;height:28%;font:600 13px/1 Georgia,serif!important;letter-spacing:1px;white-space:nowrap;text-align:center}
${root} #unifiedNav44 .active-emblem47{top:33%;height:40%;width:7%;max-width:100%;object-position:center}
${root} #unifiedNav44 .unified-tabs44{top:76%;height:24%;align-items:stretch}
${root} #unifiedNav44 .unified-tabs44>button{display:block;min-height:0;line-height:1;border:0;padding:0;overflow:visible;background:none}
${root} #unifiedNav44 .unified-tabs44>button>:not(.active-emblem47){display:none!important}
${root} #unifiedNav44 .shoulder44{align-items:center;font:11px/1 Georgia,serif!important;white-space:nowrap}
${inv} .party43-tab[data-actor="player"]>.photo{background:transparent url("${art}ouroboros_player_ouroboros_r47.png") center/contain no-repeat!important;inset-inline:6px!important}
${inv} .regen34{display:grid!important;grid-template-columns:18px minmax(0,1fr) minmax(48px,auto);align-items:center;column-gap:6px;padding:0 4px;box-sizing:border-box}
${inv} .regen34>.wire-glyph44{position:static!important;grid-column:1;grid-row:1;width:16px;height:16px;justify-self:center}
${inv} .regen34>.t[data-regen-role]{position:static!important;grid-row:1;left:auto!important;right:auto!important;top:auto!important;width:auto!important;min-width:0;height:auto!important;font:normal 11.6px/1.15 OuroborosStats41,Georgia,serif!important;white-space:nowrap!important;letter-spacing:0!important}
${inv} .regen34>[data-regen-role="label"]{grid-column:2;text-align:left!important;color:#e8e2d4!important}
${inv} .regen34>[data-regen-role="value"]{grid-column:3;text-align:right!important;color:var(--regen-color41)!important;font-variant-numeric:tabular-nums}
${inv} .stat-card34[data-index43="5"]>.t:not(#carrySlots42){visibility:visible!important;left:4px!important;right:4px!important;width:auto!important;top:53px!important;font:normal 9.6px/1.05 Georgia,serif!important;letter-spacing:.2px!important;text-align:center!important}
${inv} .stat-card34[data-index43="5"]>#carrySlots42{display:block!important;left:6px!important;right:6px!important;top:68px!important;width:auto!important;max-width:calc(100% - 12px)!important;height:17px!important;font:normal 13px/16px OuroborosStats41,Georgia,serif!important;letter-spacing:0!important;white-space:nowrap!important;font-variant-numeric:tabular-nums;text-align:center!important}
${inv} .stat-card34>#carrySlots42::after{content:none!important}
${root} #unifiedNav44{left:24%;width:52%;display:grid;grid-template-columns:1fr max-content max-content 1fr;grid-template-rows:74% 26%;column-gap:8px;align-items:center}
${root} #unifiedNav44 .active-emblem47{position:static;grid-column:2;grid-row:1;transform:none;width:34px;height:34px;object-fit:contain}
${root} #unifiedNav44 .menu-title45{position:static;grid-column:3;grid-row:1;width:auto;height:auto;display:block;font:600 20px/1.1 Georgia,serif!important;letter-spacing:1px}
${root} #unifiedNav44 .shoulder44{top:0;width:27%;height:74%;font:14px/1 Georgia,serif!important}
${root} #unifiedNav44 .shoulder44 span{font:inherit!important;white-space:nowrap}
${root} #unifiedNav44 .shoulder44 kbd{font:11px/1 Georgia,serif!important}
${root} #unifiedNav44 .unified-tabs44{top:75%;width:186px;max-width:43%;height:25%}
${root} #unifiedNav44 .unified-tabs44>button:before{width:4.5px;height:4.5px}
${root} #unifiedNav44 .unified-tabs44>button[aria-selected=true]:before{width:6px;height:6px}
${inv} .stats42>[data-stat-anchor42="12:2"]{left:76px!important;top:100px!important;width:222px!important;height:17px!important;font:normal 14px/17px OuroborosReferenceSerif,Georgia,serif!important;letter-spacing:.55px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${inv} .stats42>[data-stat-anchor42="14:161"]{left:76px!important;top:119px!important;width:222px!important;height:14px!important;font:normal 10.7px/13px OuroborosStats41,Georgia,serif!important}
${inv} .stats42>:has(>#inventoryProgress){left:76px!important;top:137px!important;width:223px!important;height:17px!important}
${inv} .xp-number43{right:7px!important;top:1px!important}
`;document.head.append(style);
const stats=host.querySelector('.stats42');
function roles(){
 if(!stats)return;
 const name=stats.querySelector(':scope>[data-stat-anchor42="12:2"]');
 if(name)name.title=name.textContent;
 for(const row of stats.querySelectorAll('.regen34')){
  const fields=row.querySelectorAll(':scope>.t');
  if(fields.length===2){fields[0].dataset.regenRole='label';fields[1].dataset.regenRole='value';}
 }
 const card=stats.querySelector('.stat-card34[data-index43="5"]'),value=card?.querySelector('#carrySlots42');
 const label=card?.querySelector(':scope>.t:not(#carrySlots42)');
 if(label&&label.textContent!=='CARRY SLOTS')label.textContent='CARRY SLOTS';
 if(value){const ctx=measure.getContext('2d');ctx.font='13px OuroborosStats41,Georgia,serif';
  const width=value.clientWidth;if(width>0){const measured=ctx.measureText(value.textContent).width;
   value.style.setProperty('font-size',Math.min(13,13*(width-2)/Math.max(1,measured))+'px','important');}}
}
const measure=document.createElement('canvas');
if(stats)new MutationObserver(roles).observe(stats,{subtree:true,childList:true,characterData:true});
roles();document.fonts?.ready.then(roles);
})();
