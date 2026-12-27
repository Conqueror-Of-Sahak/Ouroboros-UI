/* All seven routes share these exact DOM nodes for the lifetime of the preview. */
(() => {
'use strict';
const screen=document.getElementById('screen');
const inventory=document.getElementById('scene-inventory'),pause=document.getElementById('scene-pause');
const nav=document.getElementById('unifiedNav44');
if(!screen||!inventory||!pause||!nav||document.getElementById('menuWindow48'))return;
const host=document.createElement('div');
host.id='menuWindow48';host.setAttribute('role','group');host.setAttribute('aria-label','Ouroboros menu window');
screen.insertBefore(host,inventory);
const frame=document.createElement('div');frame.id='menuFrame48';
frame.setAttribute('data-shared-window-art','frame');frame.setAttribute('aria-hidden','true');
host.append(inventory,pause,frame);
// The map and tree fill the actual viewport, including its ultrawide margins.
// Navigation lives there too, outside both scaled book canvases.
const viewport=document.getElementById('viewport');
const stage=document.createElement('section');stage.id='worldStage65';stage.hidden=true;
const caption=document.createElement('p');stage.append(caption);
const crest=document.createElementNS('http://www.w3.org/2000/svg','svg');
crest.setAttribute('viewBox','0 0 1600 900');crest.setAttribute('preserveAspectRatio','xMidYMid slice');crest.setAttribute('aria-hidden','true');
let seed=1709;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<245;i++){
 const star=document.createElementNS(crest.namespaceURI,'circle');
 star.setAttribute('cx',rand()*1600);star.setAttribute('cy',rand()*900);
 star.setAttribute('r',i%11===0?1.6:.7);star.setAttribute('opacity',.22+.66*rand());crest.append(star);
}
stage.prepend(crest);viewport.append(stage,nav);
function syncWorld(){
 const i=window.OuroborosUnified44.activeIndex(),world=i===2||i===3;
 stage.hidden=!world;host.toggleAttribute('data-world65',world);
 host.toggleAttribute('data-fitted-book',i>=0 && !world);
 if(world){
  const map=i===3;stage.dataset.route=map?'map':'perks';
  stage.setAttribute('aria-label',map?'Full-screen world map preview':'Full-screen skill tree preview');
  const text=map?'World map · Live terrain and map markers appear in Skyrim.':'Perk tree · Your installed skills and perk constellations appear in Skyrim.';
  if(caption.textContent!==text)caption.textContent=text;
 }
}
window.addEventListener('ouroboros-route-changed',syncWorld);
syncWorld();
const css=document.createElement('style');
css.textContent=`
#menuWindow48{position:absolute;inset:0}
#menuWindow48[hidden]{display:none!important}
#menuFrame48{position:absolute;left:-6.7513020833%;top:2.31481481%;width:113.5026041667%;height:92.59259259%;z-index:34;pointer-events:none}
#menuWindow48 #inventoryShell34{display:none!important}
#screen #scene-pause .pause-shell{left:.65104167%!important;top:2.31481481%!important;width:98.69791667%!important;height:92.59259259%!important;box-sizing:border-box;border:0!important;box-shadow:none!important;background:none!important}
#menuWindow48 .pause-shell:before,#menuWindow48 .pause-shell:after{display:none!important}
#menuWindow48 .pause-shell>:is(.pause-skin,.pause-frame44,.reference-frame37,.component-book64,.book59-surface,.surface47,.joined-frame22,.hooked-frame-r25,.selection48-border,.control47-frame){display:none!important}
`;document.head.append(css);
function paint(){
    if(host.hidden||!frame.clientWidth||!frame.clientHeight)return;
    frame.setAttribute('data-forged-frame','');

}
function sync(){host.hidden=inventory.hidden&&pause.hidden;if(!host.hidden)paint();}
window.OuroborosMenuWindow48={host,frame,paint};
const watch=new MutationObserver(sync);
for(const scene of [inventory,pause])watch.observe(scene,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-review-edition']});
const resize=new ResizeObserver(paint);resize.observe(host);
window.addEventListener('resize',paint);
sync();
})();
