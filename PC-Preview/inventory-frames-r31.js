/* Exact supplied Nordic relief: proportional corners, tiled rails, one frame. */
(()=>{'use strict';
const F=OuroborosFitted52,A='ouroboros_nordic_relief_r31.png';
const inside=(w,h,side=23)=>{const s=Math.min(side/125,w/422,h/300);return[125*s,74*s,125*s,86*s]};
const controlSide=(w,h)=>Math.min(7,w*.11,h*.19);
function patches36(w,h,side=23){
 if(!(w>0&&h>0))return [];
 const s=Math.min(side/125,w/422,h/300),cw=211*s,top=154*s,bottom=146*s;const out=[];
 function patch(u,v,uw,vh,x,y,alpha=1){if(uw>0&&vh>0)out.push({u,v,uw,vh,x,y,w:uw*s,h:vh*s,alpha})}
 function rail(u,v,length,thick,x,y,span,vertical){
  if(span<=0)return;const overlap=24,step=length-overlap,total=span/s;
  const piece=(source,n,at,alpha)=>vertical?patch(u,v+source,thick,n,x,y+at*s,alpha):patch(u+source,v,n,thick,x+at*s,y,alpha);
  for(let at=0;at<total-.001;at+=step){const n=Math.min(length,total-at);if(!at)piece(0,n,at,1);else{for(let b=0;b<8;b++){const a=overlap*b/8,z=Math.min(n,overlap*(b+1)/8);if(z>a)piece(a,z-a,at+a,(b+.5)/8)}if(n>overlap)piece(overlap,n-overlap,at+overlap,1)}}
  const tail=Math.min(overlap,total);for(let b=0;b<8;b++){const a=tail*b/8;piece(length-tail+a,tail/8,total-tail+a,(b+.5)/8)}
 }
 rail(240,46,1056,74,cw,0,w-2*cw,false);rail(240,900,1056,86,cw,h-86*s,w-2*cw,false);
 rail(29,200,640,125,0,top,h-top-bottom,true);rail(1382,200,640,125,w-125*s,top,h-top-bottom,true);
 patch(29,46,211,154,0,0);patch(1296,46,211,154,w-cw,0);patch(29,840,211,146,0,h-bottom);patch(1296,840,211,146,w-cw,h-bottom);
 return out;
}
function frame(w,h,side=23,cls=''){
 const out=patches36(w,h,side).map(p=>`<g opacity="${p.alpha}">${F.part(A,1536,1024,p.u,p.v,p.uw,p.vh,p.x,p.y,p.w,p.h)}</g>`).join('');
 return F.svg(w,h,out,'nordic-frame-r31 '+cls).replace('data-fit52="frame"','data-fit52="frame" data-relief-r31="true"');
}
// Static metal is composited once per size, not thousands of SVG crops per
// interactive panel. Fog/hover still animate the containing frame as one unit.
const raster36=new Map(),pending36=new Set(),metal36=new Image();
// A 1280/1536 design canvas can itself be displayed at 3x/2.5x on a 4K
// monitor. DPR alone therefore understates the actual output density.
function density41(node,w,h){
 const r=node?.getBoundingClientRect?.(),d=window.devicePixelRatio||1;
 const scale=r&&r.width>0&&r.height>0?Math.max(r.width/w,r.height/h):1;
 return Math.min(4,Math.max(2,Math.ceil(d*scale*4)/4));
}
metal36.onload=()=>{for(const c of pending36)if(c.isConnected)paintCanvas36(c,...c._frame36);pending36.clear()};
metal36.src=asset(A);
function paintCanvas36(canvas,w,h,side=23){
 canvas._frame36=[w,h,side];if(!metal36.complete||!metal36.naturalWidth){pending36.add(canvas);return;}
 const d=density41(canvas,w,h),key=[w,h,side,d].join(':');
 if(canvas.dataset.frameRaster36===key)return;
 let tile=raster36.get(key);
 if(!tile){
  tile=document.createElement('canvas');tile.width=Math.ceil(w*d);tile.height=Math.ceil(h*d);
  const c=tile.getContext('2d');c.scale(d,d);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  for(const p of patches36(w,h,side)){c.globalAlpha=p.alpha;c.drawImage(metal36,p.u,p.v,p.uw,p.vh,p.x,p.y,p.w,p.h)}
  raster36.set(key,tile);
 }
 canvas.width=tile.width;canvas.height=tile.height;canvas.getContext('2d').drawImage(tile,0,0);
 canvas.dataset.frameRaster36=key;canvas.setAttribute('aria-hidden','true');
}
function control(w,h){const width=Math.min(w,h*3.6),x=(w-width)/2;return F.svg(w,h,`<g transform="translate(${x} 0)">${frame(width,h,controlSide(width,h))}</g>`,'nordic-frame-r31').replace('data-fit52="frame"','data-fit52="frame" data-relief-r31="true"')}
const style=document.createElement('style');style.id='inventory-frames-r31';style.textContent=`
#scene-inventory .bag-frame:after,#scene-inventory .side-stats:after,#characterPanel46>.clasp46{display:none!important}
#scene-inventory .inventory-frame-r31{position:absolute;pointer-events:none;z-index:3;display:block;overflow:visible}
#scene-inventory .inventory-frame-r31>svg,#scene-inventory .perimeter46>svg{display:block;width:100%;height:100%}
#scene-inventory .nordic-frame-r31{filter:none;image-rendering:auto}
#scene-inventory .square42>svg{filter:brightness(.8)}
#screen #popup.spell-archive62>.component-book64{display:none}
#screen #popup.spell-archive62 .spell62-material{background:none!important}
#screen #popup.spell-archive62 .surface-control47,#screen #scene-inventory .surface-control47{background:none!important}
`;document.head.append(style);
const keys=new WeakMap();
function fill(n,w,h,side,kind='frame'){
 const key=[w,h,side,kind].join(':');if(!(w>0&&h>0)||keys.get(n)===key&&n.firstElementChild?.dataset.reliefR31)return;
 keys.set(n,key);n.innerHTML=kind==='control'?control(w,h):frame(w,h,side);
}
function overlay(host,w,h,left=0,top=0){
 let n=host.querySelector(':scope>.inventory-frame-r31');if(!n){n=document.createElement('i');n.className='inventory-frame-r31';n.setAttribute('aria-hidden','true');host.append(n)}
 const css=`left:${left}px;top:${top}px;width:${w}px;height:${h}px`;if(n.style.cssText!==css)n.style.cssText=css;
 fill(n,w,h,23);return n;
}
function scan(){
 if(window.OuroborosReference34){window.OuroborosReference34.frames();return;}
 const scene=document.getElementById('scene-inventory');if(!scene)return;
 const board=document.getElementById('board'),bag=scene.querySelector('.bag-frame');
 if(board&&bag&&!document.getElementById('invCanvas')?.classList.contains('reference34')){const p=inside(board.offsetWidth+46,board.offsetHeight+30);for(const [k,v]of Object.entries({left:board.offsetLeft-p[0],top:board.offsetTop-p[1],width:board.offsetWidth+p[0]+p[2],height:board.offsetHeight+p[1]+p[3]}))bag.style.setProperty(k,v+'px','important');overlay(bag,bag.clientWidth,bag.clientHeight)}
 const stats=scene.querySelector('.side-stats');if(stats){const p=inside(stats.clientWidth+46,stats.clientHeight+30);overlay(stats,stats.clientWidth+p[0]+p[2],stats.clientHeight+p[1]+p[3],-p[0],-p[1])}
 const panel=document.getElementById('characterPanel46');if(panel){let n=panel.querySelector(':scope>.perimeter46');if(n?.tagName==='IMG'){const r=document.createElement('i');r.className='perimeter46';n.replaceWith(r);n=r}if(n)fill(n,panel.clientWidth,panel.clientHeight,23)}
 for(const n of document.querySelectorAll('#scene-inventory svg.magic42-frame:not([data-relief-r31]),#popup.spell-archive62 svg.magic42-frame:not([data-relief-r31])')){const box=n.viewBox.baseVal,t=document.createElement('template');t.innerHTML=frame(box.width,box.height,23,'magic42-frame');n.innerHTML=t.content.firstChild.innerHTML;n.dataset.reliefR31='true';n.classList.add('nordic-frame-r31')}
 for(const n of scene.querySelectorAll('.portrait42>.fit52-layer,.party43-tab>.fit52-layer,.shoulder-control>.fit52-layer')){const p=n.parentElement;fill(n,p.clientWidth,p.clientHeight,p.matches('.portrait42')?6:3.5,p.matches('.shoulder-control')?'control':'frame')}
 for(const n of document.querySelectorAll('#scene-inventory .selection48-border,#scene-inventory .control47-frame,#popup.spell-archive62 .control47-frame')){const p=n.parentElement;if(p.matches('#boardInner>.bag-item'))continue;const controlHost=p.matches('.engraved-button,.painted61,.surface-control47');const css=getComputedStyle(n);fill(n,parseFloat(css.width)||p.clientWidth,parseFloat(css.height)||p.clientHeight,4,controlHost?'control':'frame')}
 // Hidden scenes have zero dimensions. Replacing their SVG with a missing
 // template child inserts the literal text "null" into the equipment slots.
 for(const n of scene.querySelectorAll('.category-plate62')){const old=n.querySelector(':scope>svg');if(old&&!old.dataset.reliefR31&&n.clientWidth>0&&n.clientHeight>0){const t=document.createElement('template');t.innerHTML=control(n.clientWidth,n.clientHeight);if(t.content.firstElementChild)old.replaceWith(t.content.firstElementChild)}}
 for(const n of scene.querySelectorAll('.square42')){const old=n.querySelector(':scope>svg');if(old&&!old.dataset.reliefR31&&n.clientWidth>0&&n.clientHeight>0){const t=document.createElement('template');t.innerHTML=frame(n.clientWidth,n.clientHeight,controlSide(n.clientWidth,n.clientHeight));if(t.content.firstElementChild)old.replaceWith(t.content.firstElementChild)}}
}
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;scan()})}
new MutationObserver(schedule).observe(document.getElementById('scene-inventory'),{childList:true,subtree:true});new MutationObserver(schedule).observe(document.getElementById('popup'),{childList:true,subtree:true});new ResizeObserver(schedule).observe(document.getElementById('screen'));
window.OuroborosInventoryFrame31={frame,control,inside,controlSide,scan,paintCanvas:paintCanvas36,density:density41,cacheInfo:()=>({entries:raster36.size,pending:pending36.size})};scan();window.OuroborosComponentFit64?.refresh();
})();
