(function(){
'use strict';
const dom=OuroborosDOM;
const hud=document.getElementById('hud'),stage=document.getElementById('stage'),corner=document.getElementById('corner'),cluster=document.getElementById('compass-cluster');
const resourceEls=Array.prototype.slice.call(document.querySelectorAll('.resource'));
const flaskStates=[null,null,null],barStates=[null,null,null],flaskEls=[],timers=[null,null,null],extraStates=[null,null,null];
let session=null,lastTime=0,layoutKey='',shoutState=null,shoutTimer=null,surface='hidden',nativeEpoch=-1;
let fallbackTimer=null,fallbackInput=null,fallbackPaused=false;
let wheelValue=null,wheelCount=6,heartbeatTimer=null,lastHeartbeat=0,lastPacketData=null,watchdogExpired=false;
let visible={resources:false,compass:false,ammo:false};
let inputPrompts=OuroborosInputPrompts.normalise(null);
let selectedFlask=-1,lastNativeFlask=-1;
let layout={hudX:46,hudY:42,hudBottom:44,hudWidth:312,compassWidth:320,compassLeft:20,compassBottom:18};
// Offline sample art is explicitly opted in by the standalone preview. Runtime
// prefers validated installed-model captures; potion-models.js supplies a clearly
// identified type icon while a safe inventory capture is pending/unavailable.
const previewPotions=window.OuroborosPotionModelPreview===true;
const potionAssets=['hud-flask-health-v20.png','hud-flask-stamina-v20.png','hud-flask-magicka-v20.png'];
const potionNames=['Health','Stamina','Magicka'];
[0,2,1].forEach(function(i){
 const e=document.createElement('div');e.className='flask unavailable';e.dataset.type=i;
 const sampleSource=previewPotions?' src="assets/'+potionAssets[i]+'"':'';
 e.innerHTML='<div class="flask-content"><div class="glow"></div><div class="selection-rim"></div><div class="bottle">'+
  '<img class="potion-empty"'+sampleSource+' alt="">'+
  '<div class="potion-fill"></div><div class="potion-neck"></div></div><div class="charge-count">—</div><div class="slot-key"></div><div class="slot-name"></div><div class="empty-slot">+</div></div>';
 document.getElementById('flasks').appendChild(e);
 if(previewPotions)OuroborosArt.register(e.querySelector('.potion-empty'),potionAssets[i],56,84,'natural','flasks');
 flaskEls[i]={wrapper:e,content:e.querySelector('.flask-content'),socket:e.querySelector('.potion-socket'),reveal:e.querySelector('.potion-fill'),count:e.querySelector('.charge-count'),key:e.querySelector('.slot-key'),name:e.querySelector('.slot-name')};
 flaskEls[i].name.textContent='';
 OuroborosPotionModels.register(i,e);
});
function resize(){const scale=Math.min(innerWidth/1920,innerHeight/1080);stage.style.left=(innerWidth-1920*scale)/2+'px';stage.style.top=(innerHeight-1080*scale)/2+'px';stage.style.transform='scale('+scale+')';layoutKey='';applyLayout(layout);}
function applyLayout(c){
 if(!c||typeof c!=='object')return;
 const M=OuroborosHUDDesign.METRICS;
 const options=OuroborosHUDDesign.getOptions(),inv=OuroborosHUDDesign.getInvestment?OuroborosHUDDesign.getInvestment():{barWidths:[M.bars.baseW,M.bars.baseW,M.bars.baseW]};
 const key=JSON.stringify(c)+':'+options.layout+':'+options.character+':'+inv.barWidths.join(',');
 if(key===layoutKey)return;layoutKey=key;
 Object.keys(layout).forEach(function(k){if(Number.isFinite(c[k]))layout[k]=c[k];});
 layout.hudWidth=OuroborosCore.clamp(layout.hudWidth,160,800);
 const baseScale=layout.hudWidth/520;
 const promptScale=Math.max(0.72,baseScale*1.28);
 const inset=OuroborosHUDDesign.getArtInset(),scale=Math.min(innerWidth/1920,innerHeight/1080);
 if(window.OuroborosLiquidView&&typeof window.OuroborosLiquidView.setBackingScale==='function'){
  window.OuroborosLiquidView.setBackingScale(baseScale*scale*(window.devicePixelRatio||1));
 }
 // Anchor unified Modern ARPG Metallic Silver cluster cleanly to bottom-left; place clock medallion top-right.
 const hudBottom=Number.isFinite(c.hudBottom)?OuroborosCore.clamp(c.hudBottom,12,400):44;
 const hudX=Math.max(12,layout.hudX)-inset.x*baseScale-(innerWidth/scale-1920)/2;
 const hudY=1080+(innerHeight/scale-1080)/2-hudBottom-M.stageH*baseScale;
 corner.style.left=hudX+'px';corner.style.top=hudY+'px';corner.style.transform='scale('+baseScale+')';
 cluster.style.left=(1920+(innerWidth/scale-1920)/2-304)+'px';
 cluster.style.top=(4-(innerHeight/scale-1080)/2)+'px';
 cluster.style.transform='scale(1)';
 const flasks=document.getElementById('flasks'),caption=document.getElementById('wheel-caption'),ammo=document.getElementById('ammo');
 const promptLeft=hudX+14*baseScale;
 flasks.style.left=(hudX+M.potions.x*baseScale)+'px';flasks.style.top=(hudY+M.potions.y*baseScale)+'px';flasks.style.transform='scale('+baseScale+')';
 caption.style.left=promptLeft+'px';caption.style.top=(hudY+M.stageH*baseScale+6)+'px';caption.style.bottom='auto';caption.style.transform='scale('+promptScale+')';caption.style.transformOrigin='0 0';
 ammo.style.left=(promptLeft+Math.max(468*baseScale,248*promptScale))+'px';ammo.style.top=(hudY+M.stageH*baseScale+5)+'px';ammo.style.bottom='auto';ammo.style.transform='scale('+promptScale+')';ammo.style.transformOrigin='0 0';
 OuroborosHUDDesign.fitHealth();
}
function reset(){OuroborosLiquidView.reset();clearTimeout(fallbackTimer);fallbackTimer=null;fallbackInput=null;extraStates.fill(null);flaskStates.fill(null);barStates.fill(null);shoutState=null;selectedFlask=-1;lastNativeFlask=-1;document.getElementById('flask-selector').hidden=true;OuroborosHUDDesign.reset();OuroborosPotionModels.reset();lastTime=0;timers.forEach(function(t,i){clearTimeout(t);flaskEls[i].wrapper.classList.remove('used','refilled','selected');});clearTimeout(shoutTimer);document.getElementById('shout-orb').classList.remove('ready-flash');}
function pulse(i,kind){const e=flaskEls[i].wrapper;clearTimeout(timers[i]);e.classList.remove('used','refilled');void e.offsetWidth;e.classList.add(kind);timers[i]=setTimeout(function(){e.classList.remove('used','refilled');},900);}
function updateResources(d,dt,fresh){if(!Array.isArray(d.resources))return;resourceEls.forEach(function(el,i){const next=OuroborosCore.resource(barStates[i],d.resources[i],dt,fresh);if(!next)return;barStates[i]=next;dom.style(el.querySelector('.fill'),'width',(next.value*100).toFixed(2)+'%');dom.style(el.querySelector('.phantom'),'width',(next.phantom*100).toFixed(2)+'%');dom.style(el.querySelector('.penalty'),'width',(next.penalty*100).toFixed(2)+'%');dom.style(el.querySelector('.flash'),'opacity',String(next.flash));dom.set(el.dataset,'source',next.native?'truehud':'game');});OuroborosHUDDesign.resources(barStates,d.resources);}
function scheduleFallback(d){
 clearTimeout(fallbackTimer);fallbackTimer=null;fallbackInput=d;fallbackPaused=!!d.paused;
 if(fallbackPaused||!visible.resources||!barStates.some(function(s){return s&&!s.native&&s.phantom>s.value+.0001;}))return;
 fallbackTimer=setTimeout(function(){fallbackTimer=null;if(!fallbackInput||fallbackPaused||!visible.resources)return;updateResources(fallbackInput,.033,false);scheduleFallback(fallbackInput);},33);
}
function updateShout(d,fresh){const next=OuroborosCore.shout(shoutState,d,fresh);shoutState=next;const orb=document.getElementById('shout-orb');dom.toggle(orb,'cooling',next.active);const clip=document.getElementById('orb-level');dom.attr(clip,'d',OuroborosCore.shoutSector(next.level));if(next.readyPulse){clearTimeout(shoutTimer);orb.classList.remove('ready-flash');void orb.offsetWidth;orb.classList.add('ready-flash');shoutTimer=setTimeout(function(){orb.classList.remove('ready-flash');},900);}}
function updateExtras(d){
 const rail=document.getElementById('charges');let hands=0;
 ['left','right'].forEach(function(hand,i){
  const el=document.getElementById('charge-'+hand),v=Array.isArray(d.charges)?d.charges[i]:-1,active=Number.isFinite(v)&&v>=0;
  if(active)hands|=1<<i;
  // These are independent per-hand charge fractions, never an average.
  dom.set(el,'hidden',!active);dom.toggle(el,'poisoned',!!(d.poisoned&&d.poisoned[i]));dom.toggle(el,'low',active&&v<.2);
  dom.style(el.querySelector('i'),'width',(active?OuroborosCore.clamp(v,0,1)*100:0).toFixed(2)+'%');
  dom.attr(el,'role','progressbar');dom.attr(el,'aria-label',(i===0?'Left':'Right')+' weapon enchantment charge');
  dom.attr(el,'aria-valuemin','0');dom.attr(el,'aria-valuemax','100');
  dom.attr(el,'aria-valuenow',active?(OuroborosCore.clamp(v,0,1)*100).toFixed(2):'0');
 });
 dom.attr(rail,'data-hands',['none','left','right','both'][hands]);
 dom.set(rail,'hidden',d.extras===false||hands===0);
 const active=visible.ammo&&d.extras!==false&&Number.isInteger(d.ammo)&&d.ammo>=0;
 dom.set(document.getElementById('ammo'),'hidden',!active);dom.set(document.getElementById('ammo-count'),'textContent',active?String(d.ammo):'');dom.set(document.getElementById('ammo-kind'),'textContent',d.bolts?'BOLTS':'ARROWS');
}
function promptKey(element,label,gamepad){
 const button=gamepad&&!!label&&label!=='FAV';
 dom.set(element,'textContent',label);dom.toggle(element,'ouroboros-controller-key',button);
 dom.attr(element,'data-button',button?label:'');
 dom.style(element,'color',OuroborosInputPrompts.colour(label,button));
}
function updateInputPrompts(d){
 inputPrompts=OuroborosInputPrompts.normalise(d.input);
 ['left','right'].forEach(function(hand,i){
  const mapped=inputPrompts.gamepad?inputPrompts[hand]:'';
  const label=mapped||(i===0?'L':'R'),el=document.getElementById('charge-'+hand).querySelector('span');
  promptKey(el,label,inputPrompts.gamepad&&!!mapped);
  dom.attr(el,'aria-label',(i===0?'Left':'Right')+' weapon charge'+(mapped?', '+mapped:''));
 });
}
function updateSelectedPotions(d,fresh){
 const inputs=Array.isArray(d.extraPotions)?d.extraPotions:[],other=Array.isArray(d.flasks)?d.flasks.find(function(f){return f.typeIndex===3;}):null;
 // Preserve the existing read-only state contract for external favourites;
 // Fix 19 displays only the three True Flasks resource potions.
 [0,1,2].forEach(function(i){
  const next=OuroborosExtraPotions.step(extraStates[i],inputs[i]||{id:0,count:0},other,fresh);
  if(!next)return;extraStates[i]=next;
 });
}
function updateWheel(d,fresh){
 wheelValue=Number.isSafeInteger(d.wheelStep)?d.wheelStep:0;
 wheelCount=3+(Number.isInteger(d.extraPotionSlots)?Math.max(0,Math.min(3,d.extraPotionSlots)):3);
 const potM=OuroborosHUDDesign.METRICS.potions;
 const bx=potM.bottleLocalX||[58.8,145.1,237.3];
 const selector=document.getElementById('flask-selector');
 const active=selectedFlask>=0&&flaskStates[selectedFlask]&&flaskStates[selectedFlask].available&&d.hasFlasks!==false;
 dom.set(selector,'hidden',!active);
 if(active){dom.attr(selector,'data-type',String(selectedFlask));dom.style(selector,'transition',fresh?'none':'transform 200ms ease-out');dom.style(selector,'transform','translateX('+({0:0,2:Math.round(bx[1]-bx[0]),1:Math.round(bx[2]-bx[0])}[selectedFlask])+'px)');}
 flaskEls.forEach(function(e,i){dom.toggle(e.wrapper,'selected',active&&i===selectedFlask);dom.attr(e.wrapper,'data-last-used',active&&i===selectedFlask?'true':'false');});
 dom.set(document.getElementById('wheel-label'),'hidden',true);
 const useWrap=document.getElementById('wheel-hint-use'),useKey=document.getElementById('wheel-hint-use-key'),useLabel=document.getElementById('wheel-hint-use-label');
 if(inputPrompts.gamepad&&d.gamepadFlasks&&(inputPrompts.potionNext||inputPrompts.potionUse)){
  promptKey(document.getElementById('wheel-hint-key'),inputPrompts.potionNext||'D-Down',true);
  dom.set(document.getElementById('wheel-hint-label'),'textContent','Switch');
  if(useWrap&&useKey&&useLabel){
   promptKey(useKey,inputPrompts.potionUse||'X',true);
   dom.set(useLabel,'textContent','Drink');
   dom.set(useWrap,'hidden',false);
  }
  dom.set(document.getElementById('wheel-caption'),'hidden',document.getElementById('flasks').hidden);
 }else{
  if(useWrap)dom.set(useWrap,'hidden',true);
  promptKey(document.getElementById('wheel-hint-key'),inputPrompts.favorites,inputPrompts.gamepad);
  dom.set(document.getElementById('wheel-hint-label'),'textContent',inputPrompts.favorites?'Favourites':'');
  dom.set(document.getElementById('wheel-caption'),'hidden',document.getElementById('flasks').hidden||!inputPrompts.favorites);
 }
}
function heartbeat(){
 lastHeartbeat=performance.now();
 if(heartbeatTimer===null)heartbeatTimer=setTimeout(checkHeartbeat,300);
}
function checkHeartbeat(){
 heartbeatTimer=null;
 if(performance.now()-lastHeartbeat>650){window.ouroborosHide(true);return;}
 heartbeatTimer=setTimeout(checkHeartbeat,300);
}
window.ouroborosHeartbeat=function(){if(watchdogExpired&&lastPacketData)return update(lastPacketData);heartbeat();return true;};
function update(d){if(!d||typeof d!=='object')return false;if(Number.isSafeInteger(d.epoch)){if(d.epoch<nativeEpoch)return false;nativeEpoch=d.epoch;}lastPacketData=d;watchdogExpired=false;heartbeat();const fresh=session!==d.session||surface!==d.surface;if(fresh){session=d.session;surface=d.surface;reset();}visible=OuroborosCore.visibility(d);OuroborosNavigation.update(d);dom.set(corner,'hidden',!visible.resources);dom.set(cluster,'hidden',!visible.compass);dom.set(document.getElementById('flasks'),'hidden',!visible.compass);dom.attr(hud,'data-paused',d.paused?'true':'false');const now=performance.now(),dt=lastTime?Math.min((now-lastTime)/1000,.1):0;lastTime=now;applyLayout(d.layout);updateResources(d,d.paused?0:dt,fresh);scheduleFallback(d);OuroborosLiquidView.update(d,visible.resources);updateShout(d,fresh);updateExtras(d);updateInputPrompts(d);updateSelectedPotions(d,fresh);if(d.gamepadFlasks&&Number.isInteger(d.selectedFlask)&&d.selectedFlask>=0&&d.selectedFlask<=2&&(fresh||d.selectedFlask!==lastNativeFlask)){selectedFlask=d.selectedFlask;lastNativeFlask=d.selectedFlask;}if(Array.isArray(d.flasks))d.flasks.forEach(function(input){if(!input||!Number.isInteger(input.typeIndex)||input.typeIndex<0||input.typeIndex>2)return;const i=input.typeIndex,old=flaskStates[i],next=OuroborosFlasks.step(old,input,fresh);if(!next)return;flaskStates[i]=next;const e=flaskEls[i],available=d.hasFlasks!==false&&next.available;dom.toggle(e.wrapper,'unavailable',!available);dom.toggle(e.wrapper,'no-charges',next.count===0);dom.set(e.count,'textContent',available?String(next.count):'—');dom.attr(e.wrapper,'aria-label',potionNames[i]+' flask, '+(available?next.count+' charges':'unavailable'));const fill=available?next.fill:0;OuroborosPotionModels.render(i,fill,available,fresh);if(available&&next.used)selectedFlask=i;if(available&&(next.used||next.refilled))pulse(i,next.used?'used':'refilled');});updateWheel(d,fresh);OuroborosPickups.update(d.pickups,visible.compass);dom.toggle(hud,'live',visible.resources||visible.compass||visible.ammo);if(window.OuroborosHUDReveal)OuroborosHUDReveal.update(d);return true;}
window.ouroborosHide=function(timedOut){if(typeof timedOut==='string'){try{const notice=JSON.parse(timedOut);if(Number.isSafeInteger(notice.epoch)){if(notice.epoch<nativeEpoch)return false;nativeEpoch=notice.epoch;}}catch(e){}}if(window.OuroborosHUDReveal)OuroborosHUDReveal.hide();watchdogExpired=timedOut===true;if(!watchdogExpired)lastPacketData=null;OuroborosPickups.hide();clearTimeout(heartbeatTimer);heartbeatTimer=null;document.getElementById('wheel-caption').hidden=true;surface='hidden';visible={resources:false,compass:false,ammo:false};corner.hidden=true;cluster.hidden=true;document.getElementById('flasks').hidden=true;document.getElementById('ammo').hidden=true;hud.classList.remove('live');reset();return true;};
window.ouroborosUpdate=function(p){try{return update(typeof p==='string'?JSON.parse(p):p);}catch(e){console.warn('Ouroboros HUD rejected malformed data',String(e));return false;}};
window.OuroborosHUD={version:"0.4.19-candidate3",update:update,reset:reset,getState:function(){return {wheelStep:wheelValue,wheelCount:wheelCount,selectedFlask:selectedFlask,extraPotions:extraStates.map(function(s){return s&&Object.assign({},s);}),flasks:flaskStates.map(function(s){return s&&Object.assign({},s);}),resources:barStates.map(function(s){return s&&Object.assign({},s);}),shout:shoutState&&Object.assign({},shoutState),visibility:Object.assign({},visible),surface:surface};},getLayout:function(){return Object.assign({},layout);},setOptions:function(value){const result=OuroborosHUDDesign.applyOptions(Object.assign({},OuroborosHUDDesign.getOptions(),value||{}));layoutKey='';applyLayout(layout);OuroborosArt.prepare();if(window.OuroborosLiquidView&&window.OuroborosLiquidView.render)window.OuroborosLiquidView.render();return result;},getOptions:OuroborosHUDDesign.getOptions};
if(OuroborosHUDDesign.setOnScaleChange)OuroborosHUDDesign.setOnScaleChange(function(){layoutKey='';applyLayout(layout);});
window.addEventListener('resize',resize);resize();applyLayout(layout);
}());
