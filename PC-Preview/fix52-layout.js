/* Fit decorative art to actual controls; native/sample actions stay in place. */
(()=>{'use strict';
const F=window.OuroborosFitted52,style=document.createElement('style');style.id='fix52-layout';
style.textContent=`
#pauseSide,#pauseRight{background:none!important}
.fit52-host{position:relative;isolation:isolate}
.fit52-layer{position:absolute;inset:0;display:block;z-index:4;pointer-events:none;overflow:hidden}
.fit52-layer>svg{position:absolute;inset:0;width:100%;height:100%}
#scene-pause #pauseRight>.fit52-layer{display:none}
#scene-pause .fix36-scrollbar{right:30px;z-index:5;filter:brightness(1.7)}
#scene-pause .fix36-scrollbar .scroll-thumb{background-size:100% 100%;background-repeat:no-repeat}
#scene-pause .fix36-scroll-shell .pause-sidebar{padding-right:55px}
#scene-main #mainLoad:after,.portrait42:after{display:none!important}
.portrait42,.party43-tab{border-image:none!important;border:0!important}
.party43-tab>.fit52-layer{z-index:3}
.stats42 .bar42:before,.stats42 .bar42:after{background-size:contain!important}
.stats42 .rule42{background:var(--vine52) center/100% 5px no-repeat!important}
#pauseRight label:after{background:var(--vine52) center/100% 5px no-repeat!important}
#pauseRight .key{background:none!important;isolation:isolate}
#pauseRight .key>.fit52-layer{z-index:-1}
#scene-inventory .shoulder-control,.pause-level{background:none!important;isolation:isolate}
.shoulder-control>.fit52-layer,.pause-level>.fit52-layer,#dialogueSelect>.fit52-layer,#dialogueExit>.fit52-layer{z-index:-1}
#dialogueSelect:after,#dialogueExit:after{display:none!important}
.xp-track.fit52-host:after{display:none!important}
.xp-track>.fit52-layer{inset:-4px -8px;z-index:3;overflow:visible}
#pauseRight input[type=checkbox]{background-size:contain!important}
#pauseRight input[type=range]{background-size:auto 10px!important;background-repeat:no-repeat!important}
#pauseRight input[type=range]::-webkit-slider-thumb{background-size:100% 100%!important;background-repeat:no-repeat!important}
#pauseRight input[type=range]::-moz-range-thumb{background-size:100% 100%!important;background-repeat:no-repeat!important}
`;
document.head.append(style);
document.documentElement.style.setProperty('--vine52',`url("${asset('ouroboros_vine_rail.png')}")`);
const fitted=new WeakMap(),resize=new ResizeObserver(entries=>{for(const {target} of entries)fit(target);});
function fit(node){
 const state=fitted.get(node);if(!state)return;
 const w=node.clientWidth+(state.kind==='level'?16:0),h=node.clientHeight+(state.kind==='level'?8:0),key=w+':'+h;
 if(w<=0||h<=0||state.key===key)return;
 state.key=key;state.layer.innerHTML=F[state.kind](w,h,state.cap);
}
function frame(node,kind='housing',cap=29.45){
 if(!node)return;
 const old=fitted.get(node);if(old&&old.layer.parentNode===node)return;
 // Decorations must never match the live XP fill element or its pseudo-elements.
 node.classList.add('fit52-host');const layer=document.createElement('span');layer.className='fit52-layer';layer.dataset.frameKind=kind;layer.setAttribute('aria-hidden','true');
 node.append(layer);fitted.set(node,{kind,cap,layer,key:''});resize.observe(node);fit(node);
}
function scan(){
 const scene=document.getElementById('scene-pause');scene.dataset.pauseTab=pauseTab;
 const side=document.getElementById('pauseSide');frame(side.closest('.fix36-scroll-shell')||side);
 for(const node of document.querySelectorAll('#mainLoad'))frame(node);
 for(const node of document.querySelectorAll('.portrait42'))frame(node,'housing',12);
 for(const node of document.querySelectorAll('.party43-tab'))frame(node,'housing',7);
 for(const node of document.querySelectorAll('.shoulder-control,.pause-level,#dialogueSelect,#dialogueExit,#pauseRight .key'))frame(node,'plaque');
 for(const node of document.querySelectorAll('.xp-track'))frame(node,'level');
}
new MutationObserver(scan).observe(document.getElementById('screen'),{childList:true,subtree:true});
const previous=renderPause;renderPause=function(){const result=previous.apply(this,arguments);scan();return result;};
window.OuroborosLayout52={scan};scan();
})();
