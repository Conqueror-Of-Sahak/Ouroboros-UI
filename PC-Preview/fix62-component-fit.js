/* Every book surface uses the exact same inner rectangle as its outer carving. */
(()=>{'use strict';
const F=OuroborosFitted52,style=document.createElement('style');style.id='fix62-component-fit';style.textContent=`
#mainArt{filter:brightness(.62)!important}
.component-book64{position:absolute;pointer-events:none;overflow:hidden;z-index:-1;opacity:var(--book47-opacity);background:none!important}
.component-book64>svg{display:block;width:100%;height:100%}
.book-fit64{isolation:isolate}
.quest-frame-r27{position:absolute;top:0;bottom:0;pointer-events:none;z-index:0;display:block}
.quest-frame-r27>svg{display:block;width:100%;height:100%}
#screen .book-fit64:before{background:none!important;display:none!important}
#screen .magic42-surface,#screen .surface47,#screen .category-fill62{background:none!important}
.magic42-surface>.component-book64,.surface47>.component-book64,.category-fill62>.component-book64{inset:0;z-index:0;opacity:1}
#scene-loading .level-banner>.component-book64{bottom:31px}
#scene-loading .load-caption>.component-book64,#scene-loading .location-banner>.component-book64{inset:6.5px}
#scene-pause .book59-surface{display:none!important}
`;
document.head.append(style);
function book(w,h,border=true,cap=7,referenceWidth=1280){
 return window.OuroborosBookCovers.svg(w,h,{border,frame:cap,unit:referenceWidth/1536});
}
const keys=new WeakMap();
function fit(node,inset,border=true,cap=7){
 if(!node)return;let layer=node.querySelector(':scope>.component-book64');
 if(!layer){layer=document.createElement('i');layer.className='component-book64';layer.setAttribute('aria-hidden','true');node.prepend(layer)}
 node.classList.add('book-fit64');const w=node.clientWidth,h=node.clientHeight;if(!w||!h)return;
 const pad=typeof inset==='function'?inset(w,h):inset;
 layer.style.cssText=`left:${pad[0]}px;top:${pad[1]}px;right:${pad[2]}px;bottom:${pad[3]}px`;
 const iw=w-pad[0]-pad[2],ih=h-pad[1]-pad[3],referenceWidth=node.closest('#scene-inventory')?1536:1280,key=[iw,ih,border,cap,window.OuroborosBookCovers.get(),Boolean(window.OuroborosBookCovers.image),referenceWidth].join(':');if(keys.get(layer)===key)return;
 keys.set(layer,key);layer.innerHTML=book(iw,ih,border,cap,referenceWidth);
}
const controlInside=(w,h)=>{const width=Math.min(w,h*3.6),x=(w-width)/2,s=h/520;return[x+90*s,52*s,x+90*s,52*s]};
const inside=(w,h,cap=29.45)=>{const d=40*Math.min(cap*.4/40,w/120,h/120)*.8;return[d,d,d,d]};
function questFrame(n,inset){
 let layer=n.querySelector(':scope>.quest-frame-r27');if(!layer){layer=document.createElement('i');layer.className='quest-frame-r27';layer.setAttribute('aria-hidden','true');n.prepend(layer);}
 const w=n.clientWidth-2*inset,h=n.clientHeight,cap=n.id==='questNotice46'?12.8:16;
 layer.style.left=layer.style.right=inset+'px';const key=[w,h,cap].join(':');
 if(w>0&&h>0&&layer.dataset.size!==key){layer.dataset.size=key;layer.innerHTML=F.questSides27(w,h,cap);}
}
function inventoryControlInside(w,h){const f=window.OuroborosInventoryFrame31;if(!f)return controlInside(w,h);const width=Math.min(w,h*3.6),x=(w-width)/2,p=f.inside(width,h,f.controlSide(width,h));return[p[0]+x,p[1],p[2]+x,p[3]]}
function refresh(){
 for(const n of document.querySelectorAll('.choices'))fit(n,inside,false);
 for(const n of document.querySelectorAll('.quest-card,.quest-heading')){const inset=parseFloat(n.style.getPropertyValue('--quest53-inset'))||0;fit(n,[inset,0,inset,0],false);questFrame(n,inset);}
 for(const n of document.querySelectorAll('.surface47')){if(n.closest('#scene-inventory')&&window.OuroborosInventoryFrame31){const p=n.parentElement,plate=p.querySelector(':scope>.selection48-border'),css=getComputedStyle(plate||p),w=parseFloat(css.width),h=parseFloat(css.height),pad=inventoryControlInside(w,h),x=plate?.offsetLeft||0,y=plate?.offsetTop||0;for(const [key,value] of Object.entries({left:x+pad[0],top:y+pad[1],width:w-pad[0]-pad[2],height:h-pad[1]-pad[3]}))n.style.setProperty(key,value+'px','important')}fit(n,[0,0,0,0],false);}
 for(const n of document.querySelectorAll('.category-fill62')){const p=n.parentElement,pad=inventoryControlInside(p.clientWidth,p.clientHeight);n.style.inset=`${pad[1]}px ${pad[2]}px ${pad[3]}px ${pad[0]}px`;fit(n,[0,0,0,0],false);}
 for(const n of document.querySelectorAll('.magic42-surface')){
  const p=n.parentElement,pad=window.OuroborosInventoryFrame31?.inside(p.clientWidth,p.clientHeight)||inside(p.clientWidth,p.clientHeight,29.45*1865/1280);
  n.style.inset=`${pad[1]}px ${pad[2]}px ${pad[3]}px ${pad[0]}px`;fit(n,[0,0,0,0],false);
 }
 for(const n of document.querySelectorAll('.spell62-material')){const p=n.parentElement,pad=window.OuroborosInventoryFrame31?.inside(p.clientWidth,p.clientHeight)||inside(p.clientWidth,p.clientHeight);n.style.inset=`${pad[1]}px ${pad[2]}px ${pad[3]}px ${pad[0]}px`;fit(n,[0,0,0,0],false)}
 for(const n of document.querySelectorAll('.pause-shell,#mainLoad,.sample-message,#popup'))fit(n,inside,true,10);
 for(const n of document.querySelectorAll('#dialogueSelect,#dialogueExit,.surface-control47'))fit(n,n.closest('#scene-inventory,#popup.spell-archive62')?inventoryControlInside:controlInside,false);
 for(const n of document.querySelectorAll('#characterPanel46,.bag-frame'))fit(n,(w,h)=>window.OuroborosInventoryFrame31?.inside(w,h)||inside(w,h,29.45*1865/1280),true,10);
 for(const n of document.querySelectorAll('.side-stats'))fit(n,(w,h)=>window.OuroborosInventoryFrame31?[0,0,0,0]:(()=>{const p=inside(w+77.242,h+51.6,29.45*1865/1280);return[p[0]-38.621,p[1]-25.8,p[2]-38.621,p[3]-25.8]})(),true,10);
 for(const n of document.querySelectorAll('#scene-loading .level-banner,#scene-loading .location-banner,#scene-loading .load-caption')){const d=(n.matches('.load-caption')?29.45:16)*.4*.8,level=n.matches('.level-banner');fit(n,[d,level?-10+d:d,d,level?28+d:d],false);}
}
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}
new MutationObserver(schedule).observe(document.getElementById('screen'),{childList:true,subtree:true});new ResizeObserver(schedule).observe(document.getElementById('screen'));
window.addEventListener('ouroboros-book-cover-changed',refresh);
window.OuroborosComponentFit64={revision:'R36',backgroundRevision:'Seven book covers',refresh,book,inside};refresh();
})();
