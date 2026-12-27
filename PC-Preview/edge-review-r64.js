/* Flat review backdrop for checking the real UI silhouettes. This module is
   browser-preview only; it does not replace Skyrim's native world aperture. */
(()=>{'use strict';
 const doc=document, colour='#303030', root=doc.documentElement;
 const backgrounds='#screen,#mainArt,#scene-dialogue .world,#conceptPerks62,#conceptMapTerrain62,#scene-loading';
 const worlds='#conceptMainWorld63,#conceptSystemWorld62,#conceptMessageWorld62,#conceptLoadingGround63';
 const explicitGrey=new URLSearchParams(location.search).get('backdrop')==='grey';
 const saved=new Map();let enabled=explicitGrey,queued=false;
 const properties=['background-image','background-color'];
 function applyMatte(node){
  let prior=saved.get(node);if(!prior){prior={};saved.set(node,prior);}
  for(const p of properties){
   const value=node.style.getPropertyValue(p),priority=node.style.getPropertyPriority(p);
   const wanted=p==='background-image'?'none':'rgb(48, 48, 48)';
   if(value!==wanted){prior[p]={value,priority};node.style.setProperty(p,p==='background-image'?'none':colour,'important');}
   else if(priority!=='important')node.style.setProperty(p,value,'important');
  }
 }
 function refresh(){
  queued=false;root.dataset.edgeReviewR64=enabled?'grey':'world';
  if(enabled){for(const n of doc.querySelectorAll(backgrounds))applyMatte(n);}
  const button=doc.getElementById('edgeReviewToggle64');if(button){button.textContent=enabled?'Edge test: grey':'Background: world';button.setAttribute('aria-pressed',String(enabled));}
 }
 function schedule(){if(!queued){queued=true;queueMicrotask(refresh);}}
 function set(value){
  const next=value===true||value==='grey';
  if(enabled&&!next){for(const[n,prior]of saved){for(const p of properties){const old=prior[p];if(!old)continue;if(old.value)n.style.setProperty(p,old.value,old.priority);else n.style.removeProperty(p);}}saved.clear();}
  enabled=next;refresh();return state();
 }
 function state(){return{revision:64,mode:enabled?'grey':'world',colour,previewOnly:true,worldFixturesHidden:enabled?[...doc.querySelectorAll(worlds)].map(n=>n.id):[]};}
 function installToggle(){
  const full=doc.getElementById('fullscreen'),dock=doc.getElementById('previewGlobalTools');if((!full&&!dock)||doc.getElementById('edgeReviewToggle64'))return;
  const b=doc.createElement('button');b.id='edgeReviewToggle64';b.type='button';b.title='Use a flat dark-grey background to inspect menu edges';b.addEventListener('click',()=>set(!enabled));
  if(dock)dock.append(b);else full.insertAdjacentElement('beforebegin',b);
 }
 installToggle();
 new MutationObserver(records=>{if(records.some(r=>r.type==='childList'||r.target.matches?.(backgrounds)))schedule();}).observe(doc.getElementById('screen')||doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['style']});
 // A normal Main-menu visit restores its scenery after inspecting another
 // menu on matte grey. A ?backdrop=grey QA session remains explicitly opted in.
 window.addEventListener('ouroboros-route-changed',()=>{const main=doc.getElementById('scene-main');if(!explicitGrey&&main&&!main.hidden&&enabled)set(false);else schedule();});window.addEventListener('resize',schedule);
 window.OuroborosEdgeReview64={set,state,refresh};refresh();
})();
