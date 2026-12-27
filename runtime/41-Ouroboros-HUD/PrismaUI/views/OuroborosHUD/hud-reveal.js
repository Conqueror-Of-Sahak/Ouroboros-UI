/* One post-load clock shared with native HUD compass and quest components. */
(function(){'use strict';
// R77: HUD reveals use opacity only. No procedural vapor is constructed.
function applyFog() {}
const targets=Array.from(document.querySelectorAll('#corner,#compass-cluster,#flasks,#wheel-caption,#pickup-log,#ammo'));
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
let generation=-1,start=0,duration=0,readyFrame=0,frame=0,waiting=false,visible=false,fog=false;
const state={generation:-1,progress:1,active:false,fog:false};
function paint(value){
 const p=Math.max(0,Math.min(1,value));
 if(p===state.progress&&state.generation===generation&&state.fog===fog)return;
 const eased=p*p*(3-2*p);
 state.generation=generation;state.progress=p;state.active=p<1;state.fog=fog;
 const mask=null,maskFrame=Math.round(eased*63);
 applyFog(targets,mask,maskFrame);
 for(const node of targets){
  if(p<1&&!mask)node.style.opacity=String(eased);else node.style.removeProperty('opacity');
  if(p<1)node.dataset.hudMorph=String(generation);else delete node.dataset.hudMorph;
 }
 // The offline host mirrors Skyrim's native compass with this same clock.
 if(typeof api.onFrame==='function')api.onFrame(p,mask,maskFrame);
}
function tick(){
 frame=0;if(!visible)return;
 const p=reduced&&reduced.matches?1:!start?0:(Date.now()-start)/duration;
 paint(p);
 if(p<1&&start)frame=requestAnimationFrame(tick);
}
function acknowledge(token){
 readyFrame=0;
 if(token!==generation||!visible||!waiting)return;
 if(typeof window.ouroborosHUDRevealReady!=='function'){readyFrame=requestAnimationFrame(()=>acknowledge(token));return;}
 waiting=false;
 const instant=!!(reduced&&reduced.matches);
 start=Date.now()+(instant?0:120);
 window.ouroborosHUDRevealReady(token+','+start+(instant?',reduce':''));
 if(!frame)tick();
}
function update(packet){
 const next=packet&&packet.hudReveal;
 if(!next)return;
 if(packet.surface!=='gameplay'){hide();return;}
 if(generation!==next.generation){hide();generation=next.generation;start=0;}
 visible=true;fog=false;
 duration=Math.max(0,Math.min(5000,Number(next.duration)||0));
 if(!duration){hide();return;}
 if(next.start>0)start=next.start;
 if(!frame)tick();
 if(!start&&!waiting){
  waiting=true;const token=generation;
  if(window.OuroborosArt)OuroborosArt.prepare(()=>acknowledge(token));else acknowledge(token);
 }
}
function hide(){
 visible=false;waiting=false;
 cancelAnimationFrame(readyFrame);cancelAnimationFrame(frame);readyFrame=frame=0;
 paint(1);
}
const api=window.OuroborosHUDReveal={update,hide,state,applyFog};
}());
