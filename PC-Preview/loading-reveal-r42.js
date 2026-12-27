/* R43 Loading: a permanent black, caustics-only backdrop. Existing live text
   forms first; transparent frame artwork follows. This controller never owns
   the lighting clock, model, loading indicator, input, or game handoff. */
(()=>{'use strict';
const scene=document.getElementById('scene-loading');
if(!scene||!window.OuroborosMorph62)return;
const headerDuration=OuroborosMorph62.timing.exit,loreDuration=headerDuration,frameDuration=headerDuration,frameStart=headerDuration+loreDuration,total=frameStart+frameDuration;
const headerFog=OuroborosMorph62.local('loading-header-r42'),loreFog=OuroborosMorph62.local('loading-lore-r42'),frameFog=OuroborosMorph62.local('loading-frames-r43');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),clamp=v=>Math.max(0,Math.min(1,v));
const ease=t=>OuroborosMorph62.timing.curve(clamp(t));
const style=document.createElement('style');style.id='loading-reveal-r42';style.textContent=`
#screen #scene-loading{background:#000!important;background-image:none!important;--loading-header-alpha42:0;--loading-lore-alpha42:0;--loading-frame-alpha42:0}
#screen #scene-loading:before,#screen #scene-loading:after{display:none!important}
#screen #scene-loading>.world,#screen #scene-loading>.review-background-r7,#screen #scene-loading>.book62-loading,#screen #scene-loading>.component-book64,#screen #scene-loading>.dynamic-sunlight-r13{display:none!important;visibility:hidden!important}
#screen #scene-loading :is(.loading-outer,.level-banner,.location-banner,.load-caption){background:none!important;background-image:none!important;border:0!important;border-image:none!important;box-shadow:none!important}
#screen #scene-loading :is(.loading-outer,.level-banner,.location-banner,.load-caption):before,#screen #scene-loading :is(.loading-outer,.level-banner,.location-banner,.load-caption):after{display:none!important}
#screen #scene-loading :is(.loading-outer,.level-banner,.location-banner,.load-caption)>:is(.component-book64,.book62-loading,.book59-surface,.fit52-layer,.loading-tip-frame,.surface47,.control47-frame,.selection48-border,.hooked-frame-r25,.joined-frame22){display:none!important}
#screen #scene-loading .loading42-header{opacity:var(--loading-header-alpha42)!important}
#screen #scene-loading .loading42-lore{opacity:var(--loading-lore-alpha42)!important}
#screen #scene-loading .loading42-location{display:block;position:relative;z-index:2}
#screen #scene-loading :is(.reference-frame37,.caustic-metal39,.modern-metal){opacity:var(--loading-frame-alpha42)!important;transition:none!important}
#screen #scene-loading .loading-prompts59 :is(.selection48-border,.control47-frame,.component-book64){display:none!important}
#screen #scene-loading>.water-caustics37{opacity:1!important;visibility:visible!important;filter:none!important}
#screen #scene-loading .load-object{left:575px!important;top:264px!important;width:130px!important;height:192px!important;object-fit:contain!important}
`;document.head.append(style);
let headers=[],lore=[],frameNodes=[],raf=0,densityRaf=0,visible=false,active=false,manual=false,waiting=false,elapsed=0,baseElapsed=0,started=0,entries=0;
const model=scene.querySelector('.load-object');let modelDecoded=false;
function decodeModel(){
 modelDecoded=false;if(!model?.complete||!model.naturalWidth)return;
 // Image.complete reports the download, not decoding/compositor readiness.
 // The content clock starts only after the persistent model can be painted.
 (model.decode?model.decode():Promise.resolve()).then(()=>{modelDecoded=true;}).catch(()=>{modelDecoded=model.complete&&model.naturalWidth>0;});
}
model?.addEventListener('load',decodeModel);decodeModel();
function refreshDensity(){
 densityRaf=0;if(scene.hidden||!window.OuroborosReferenceScreens37)return;
 for(const [selector,type,scale] of [['.loading-outer','loading',.72],['.level-banner','banner',.75],['.location-banner','banner',.75],['.load-caption','tip',.75]])
  OuroborosReferenceScreens37.skin(scene.querySelector(selector),type,false,scale);
}
function scheduleDensity(){if(!densityRaf&&!scene.hidden)densityRaf=requestAnimationFrame(refreshDensity);}
// #screen keeps a fixed1280×720 layout. A viewport resize changes only its
// CSS transform, so ResizeObserver on that element cannot invalidate density.
new MutationObserver(scheduleDensity).observe(document.getElementById('screen'),{attributes:true,attributeFilter:['style']});
window.addEventListener('resize',scheduleDensity);

const phase=()=>!visible?'hidden':waiting?'backdrop':elapsed<headerDuration?'level-location':elapsed<frameStart?'lore':elapsed<total?'frames':'complete';
function locationContent(){
 const host=document.getElementById('locationLabel');if(!host)return null;
 let label=host.querySelector(':scope>.loading42-location');
 const text=[...host.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
 if(text.length){
  if(!label){label=document.createElement('span');label.className='loading42-location';host.append(label);}
  // Move the real text nodes, not a screenshot or a stale duplicate. Existing
  // Location controls can continue assigning host.textContent as before.
  for(const node of text)label.append(node);
 }
 return label;
}
function clearGroup(nodes,fog){for(const node of nodes)fog.clear(node);}
function collect(){
 const nextHeaders=[scene.querySelector('.level-banner>label'),scene.querySelector('.level-banner>.xp-track'),locationContent()].filter(Boolean);
 const nextLore=[scene.querySelector('.loading-tip-text'),scene.querySelector('.loading-prompts59')].filter(Boolean);
 const nextFrames=[...scene.querySelectorAll('.reference-frame37,.caustic-metal39,.modern-metal')];
 for(const node of headers)if(!nextHeaders.includes(node))headerFog.clear(node);
 for(const node of lore)if(!nextLore.includes(node))loreFog.clear(node);
 for(const node of frameNodes)if(!nextFrames.includes(node))frameFog.clear(node);
 headers=nextHeaders;lore=nextLore;frameNodes=nextFrames;
 for(const node of headers)node.classList.add('loading42-header');
 for(const node of lore)node.classList.add('loading42-lore');
}
function group(nodes,fog,progress){for(const node of nodes)progress>=1?fog.clear(node):fog.paint(node,ease(progress));}
function paint(){
 collect();const head=clamp(elapsed/headerDuration),notes=clamp((elapsed-headerDuration)/loreDuration),frames=clamp((elapsed-frameStart)/frameDuration);
 scene.style.setProperty('--loading-header-alpha42',head>0?'1':'0');
 scene.style.setProperty('--loading-lore-alpha42',notes>0?'1':'0');
 scene.style.setProperty('--loading-frame-alpha42',frames>0?'1':'0');
 group(headers,headerFog,head);group(lore,loreFog,notes);group(frameNodes,frameFog,frames);
 scene.dataset.loadingPhase42=phase();
}
function ready(){
 return window.__previewDelivery?.ready!==false&&window.OuroborosCaustics37?.state().textureReady&&modelDecoded;
}
function schedule(){if(!raf&&visible&&active&&!manual&&!document.hidden)raf=requestAnimationFrame(tick);}
function tick(now){
 raf=0;if(!visible||!active||manual||document.hidden)return;
 if(waiting){if(!ready()){paint();schedule();return;}waiting=false;started=now;baseElapsed=elapsed;}
 elapsed=Math.min(total,baseElapsed+now-started);active=elapsed<total;paint();schedule();
}
function replay(){
 if(scene.hidden)return false;
 cancelAnimationFrame(raf);raf=0;clearGroup(headers,headerFog);clearGroup(lore,loreFog);clearGroup(frameNodes,frameFog);
 visible=true;manual=false;elapsed=baseElapsed=0;started=performance.now();entries++;waiting=!ready();active=true;
 if(reduced.matches||OuroborosMorph62.state.fog!=='black'){elapsed=total;active=false;waiting=false;}
 paint();scheduleDensity();schedule();return true;
}
window.addEventListener('ouroboros-fog-setting',()=>{
 if(visible && OuroborosMorph62.state.fog==='off'){cancelAnimationFrame(raf);raf=0;waiting=active=false;elapsed=total;paint();}
});
function stop(){
 cancelAnimationFrame(raf);cancelAnimationFrame(densityRaf);raf=densityRaf=0;active=false;waiting=false;manual=false;elapsed=baseElapsed=0;
 clearGroup(headers,headerFog);clearGroup(lore,loreFog);clearGroup(frameNodes,frameFog);
 scene.style.setProperty('--loading-header-alpha42','0');scene.style.setProperty('--loading-lore-alpha42','0');scene.style.setProperty('--loading-frame-alpha42','0');
 scene.dataset.loadingPhase42='hidden';
}
function syncScene(){const open=!scene.hidden;if(open===visible)return;visible=open;open?replay():stop();}
function seek(ms){
 cancelAnimationFrame(raf);raf=0;manual=true;waiting=false;visible=!scene.hidden;
 elapsed=Math.max(0,Math.min(total,Number(ms)||0));baseElapsed=elapsed;active=visible&&elapsed<total;paint();
}
function pause(){
 if(raf&&!waiting)elapsed=Math.min(total,baseElapsed+performance.now()-started);
 cancelAnimationFrame(raf);raf=0;manual=true;active=visible&&elapsed<total;paint();
}
function play(){manual=false;baseElapsed=elapsed;started=performance.now();active=visible&&elapsed<total;schedule();}
// Location and lore stay live during every phase. Recreated frame canvases use
// the same current opacity; no text mutation can reveal a frame prematurely.
let queued=false;function contentChanged(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;collect();if(visible)paint();window.OuroborosReferenceScreens37?.refresh();});}
new MutationObserver(contentChanged).observe(scene,{childList:true,subtree:true,characterData:true});
new MutationObserver(syncScene).observe(scene,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(raf&&!waiting)elapsed=Math.min(total,baseElapsed+performance.now()-started);cancelAnimationFrame(raf);raf=0;}
 else{baseElapsed=elapsed;started=performance.now();schedule();}
});
reduced.addEventListener('change',()=>{if(reduced.matches&&visible){elapsed=total;active=false;waiting=false;cancelAnimationFrame(raf);raf=0;paint();}});
window.OuroborosLoadingReveal42={replay,seek,pause,play,state:()=>({revision:'R43',phase:phase(),visible,active,manual,waiting,elapsed,entries,
 headerDuration,loreDuration,frameDuration,frameStart,total,modelDecoded,
 headerProgress:clamp(elapsed/headerDuration),loreProgress:clamp((elapsed-headerDuration)/loreDuration),frameProgress:clamp((elapsed-frameStart)/frameDuration),frameOpacity:elapsed>frameStart?1:0,frameMorph:'existing local quintic fog; permanent visible art after completion',
 backdrop:'black; texture only inside moving caustics',opaquePanelFills:document.documentElement.hasAttribute('data-modern-arpg'),lightingClockOwned:false,modelAndIndicatorMorphed:false,inputOrGameHandoffDelayed:false})};
collect();syncScene();
})();
