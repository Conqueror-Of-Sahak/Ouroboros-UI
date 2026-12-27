/* Restrained focus light behind the plate; no filters on the original metal. */
(()=>{'use strict';
const style=document.createElement('style');style.textContent=`
.focus-halo-r27{position:absolute;pointer-events:none;z-index:-2;opacity:0;box-shadow:none;transition:opacity .15s ease}
.focus-halo-r27:before,.focus-halo-r27:after{content:"";position:absolute;left:10%;right:10%;height:12px;background:radial-gradient(ellipse at center,#cbd8e582 0%,#cbd8e533 36%,transparent 74%);pointer-events:none}
/* R29: 15% ice-blue tint mix; 1.2x light intensity for inventory/Magic tabs. */
#inventoryTabs>button>.focus-halo-r27:before,#inventoryTabs>button>.focus-halo-r27:after,
#scene-inventory .magic61-category>.focus-halo-r27:before,#scene-inventory .magic61-category>.focus-halo-r27:after{background:radial-gradient(ellipse at center,rgba(182,207,233,.611764706) 0%,rgba(182,207,233,.24) 36%,transparent 74%)}
.focus-halo-r27:before{top:-9px}.focus-halo-r27:after{bottom:-9px}
#screen button:is(:hover,:focus-visible,.active,.selected,[aria-selected="true"],[aria-pressed="true"]):not(:disabled)>.focus-halo-r27{opacity:1}
#screen #scene-main:is([data-browsing60],[data-modal62]) .main-actions button>.focus-halo-r27{opacity:0}
#screen #scene-inventory .focus-halo-r27{transition-duration:.125s}
#screen .control47-frame,#screen .engraved-button>.selection48-border,#screen .magic61-category .category-plate62>.ornate-border22{opacity:1}
@media(prefers-reduced-motion:reduce){.focus-halo-r27{transition:none}}
`;
document.head.append(style);
const selector='#screen button:not(.magic42-row):not(.party43-tab):not(.dialogue-reply)';
let queued=false;
function fit(){queued=false;for(const n of document.querySelectorAll(selector)){
 if(n.closest('#unifiedNav44')||!n.clientWidth||!n.clientHeight)continue;
 let layer=n.querySelector(':scope>.focus-halo-r27');if(!layer){layer=document.createElement('i');layer.className='focus-halo-r27';layer.setAttribute('aria-hidden','true');n.prepend(layer)}
 const plate=n.querySelector('.canopy-button-r14,.selection48-border,.category-plate62,.control47-frame');
 let w=n.clientWidth,h=n.clientHeight,x=0,y=0;
 if(plate){const c=getComputedStyle(plate);w=parseFloat(c.width);h=parseFloat(c.height);x=plate.offsetLeft;y=plate.offsetTop;}
 const width=Math.min(w,h*3.6),text=`left:${x+(w-width)/2}px;top:${y}px;width:${width}px;height:${h}px`;
 if(layer.dataset.bounds!==text){layer.dataset.bounds=text;layer.style.cssText=text;}
 }}
function schedule(){if(!queued){queued=true;requestAnimationFrame(fit)}}
new MutationObserver(schedule).observe(document.getElementById('screen'),{subtree:true,childList:true});new ResizeObserver(schedule).observe(document.getElementById('screen'));
window.OuroborosControlFocusR27={refresh:fit};fit();
})();
