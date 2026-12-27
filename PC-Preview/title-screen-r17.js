/* Mirrors the real AS2 title gate. Elden Ring-inspired intro & "Press A to Start"
   followed by Moving Black Ink -> Main Menu Logo -> Menu Texts & Button Glow. */
(()=>{'use strict';
const scene=document.getElementById('scene-main'), screen=document.getElementById('screen');
const style=document.createElement('style');style.textContent=`
#scene-main[data-title-gated] .main-actions,#scene-main[data-title-gated] #mainCaption60,#scene-main[data-title-gated] #mainLoad,#scene-main[data-title-gated] .game-version{visibility:hidden!important;pointer-events:none!important}
#titleScreen17{position:absolute;inset:0;z-index:18;pointer-events:none;isolation:isolate;overflow:hidden}
#titlePivot17{position:absolute;left:640px;top:292px;width:0;height:0;transform-origin:0 0}
#titleLetters17{position:absolute;left:-265px;top:-178px;width:530px;height:324px;filter:drop-shadow(0 0 22px rgba(218,202,162,.28)) drop-shadow(0 8px 24px #000)}
html[data-review-edition=crimson] #titleLetters17{filter:drop-shadow(0 0 24px rgba(168,18,30,.44)) drop-shadow(0 8px 24px #000)}
#titleBrand36{position:absolute;left:-125px;top:154px;width:250px;height:26px;filter:drop-shadow(0 0 12px rgba(218,202,162,.25)) drop-shadow(0 2px 6px #000)}
#titleMainLogo20{position:absolute;left:440px;top:64px;width:400px;height:192px;display:none!important}
#titleLetters17>svg,#titleBrand36>svg{display:block;width:100%;height:100%;overflow:visible}
#titleReference35{position:absolute;inset:0;z-index:-2;background:#020305}
#titleReference35>svg{width:100%;height:100%;display:block}
#titleRealFog35{display:none!important}
@keyframes eldenPromptPulse86{0%,100%{opacity:.78;filter:brightness(1)}50%{opacity:1;filter:brightness(1.22)}}
@keyframes eldenEmberFloat86{0%,100%{transform:translate3d(0,0,0);opacity:.55}50%{transform:translate3d(-8px,-14px,0);opacity:.92}}
#screen #scene-main #titlePrompt17{position:absolute!important;left:310px!important;top:568px!important;width:660px!important;height:48px!important;margin:0!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:12px!important;text-align:center!important;font:normal 18px/48px var(--concept63-system-type,OuroborosPreview),Georgia,serif!important;letter-spacing:4.5px!important;text-transform:uppercase!important;color:#e8dfc8!important;text-shadow:0 0 14px rgba(226,210,170,.45),0 2px 4px #000!important;background:radial-gradient(ellipse at 50% 50%,rgba(214,198,154,.10) 0%,rgba(0,0,0,0) 70%)!important}
#screen #scene-main #titlePrompt17[hidden]{display:none!important}
#screen #scene-main #titlePrompt17::before,
#screen #scene-main #titlePrompt17::after{content:''!important;position:absolute!important;left:10%!important;right:10%!important;height:1px!important;width:auto!important;background:linear-gradient(90deg,transparent 0%,rgba(198,184,148,.42) 22%,rgba(246,236,208,.88) 50%,rgba(198,184,148,.42) 78%,transparent 100%)!important;box-shadow:0 0 8px rgba(232,216,176,.35)!important;pointer-events:none!important}
#screen #scene-main #titlePrompt17::before{top:0!important}
#screen #scene-main #titlePrompt17::after{bottom:0!important}
#screen #scene-main #titlePrompt17 .elden-key-badge86{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;border:1.5px solid #d8caa8;background:radial-gradient(circle at 35% 30%,#384830 0%,#182414 65%,#0a1008 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 0 10px rgba(164,218,112,.45),0 1px 3px #000;color:#f2eedc;font:700 13px/1 Arial,sans-serif;letter-spacing:0;margin:0 2px}
#titleReference35 .elden-embers86{animation:eldenEmberFloat86 9s ease-in-out infinite}
#titleInkWave86{position:absolute;inset:0;z-index:26;pointer-events:none;overflow:hidden}
#titleInkWave86[hidden]{display:none!important}
#titleInkWave86>svg{width:100%;height:100%;display:block}
`;document.head.append(style);
scene.dataset.titleGated='';
const layer=document.createElement('div');layer.id='titleScreen17';layer.hidden=true;
layer.innerHTML='<div id="titlePivot17"><div id="titleLetters17"></div><div id="titleBrand36"></div></div><p id="titlePrompt17" hidden>Press A to start</p>';
scene.append(layer);
const inkWave=document.createElement('div');inkWave.id='titleInkWave86';inkWave.hidden=true;inkWave.setAttribute('aria-hidden','true');
const edition=location.pathname.includes('Crimson')?'Crimson':'Ultra_Silver';
inkWave.style.background=edition==='Crimson'
 ?'radial-gradient(ellipse 92% 84% at 50% 45%, rgba(20,4,7,0.82) 0%, rgba(5,2,4,0.95) 66%, #020203 100%)'
 :'radial-gradient(ellipse 92% 84% at 50% 45%, rgba(8,12,18,0.80) 0%, rgba(3,5,8,0.95) 66%, #020203 100%)';
scene.append(inkWave);
const pivot=layer.querySelector('#titlePivot17'),letters=layer.querySelector('#titleLetters17'),prompt=layer.querySelector('#titlePrompt17');
const brand=layer.querySelector('#titleBrand36');
const artwork=OuroborosTitleMetal19[edition];
const titleRegions36=[{outer:[0,0,770,460],aperture:[45,10,680,440],asset:'ouroboros_title_logo_r41.png'},{outer:[0,0,275,45],aperture:[12,6,251,33],asset:'ouroboros_title_brand_r41.png'}];
function titlePart36(node,region){const [,,r,b]=region.outer,[u,v,w,h]=region.aperture;node.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r} ${b}" aria-hidden="true"><image href="../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/${region.asset}" x="${u}" y="${v}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/></svg>`;}
titlePart36(letters,titleRegions36[0]);titlePart36(brand,titleRegions36[1]);
const referenceBack=document.createElement('div');referenceBack.id='titleReference35';
const glowCol=edition==='Crimson'?'#9e1422':'#c8b688',glowSub=edition==='Crimson'?'#40070d':'#465866';
referenceBack.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice">
 <defs>
  <radialGradient id="eldenCoreGlow86" cx="0.5" cy="0.40" r="0.46">
   <stop offset="0%" stop-color="${glowCol}" stop-opacity="0.22"/>
   <stop offset="38%" stop-color="${glowSub}" stop-opacity="0.11"/>
   <stop offset="75%" stop-color="#05070a" stop-opacity="0.96"/>
   <stop offset="100%" stop-color="#020305" stop-opacity="1"/>
  </radialGradient>
  <radialGradient id="eldenRingHalo86" cx="0.5" cy="0.34" r="0.24">
   <stop offset="0%" stop-color="${glowCol}" stop-opacity="0"/>
   <stop offset="72%" stop-color="${glowCol}" stop-opacity="0.16"/>
   <stop offset="86%" stop-color="#fff6dc" stop-opacity="0.26"/>
   <stop offset="100%" stop-color="${glowCol}" stop-opacity="0"/>
  </radialGradient>
 </defs>
 <rect width="1672" height="941" fill="#020305"/>
 <rect width="1672" height="941" fill="url(#eldenCoreGlow86)"/>
 <ellipse cx="836" cy="312" rx="340" ry="340" fill="url(#eldenRingHalo86)"/>
 <g class="elden-embers86" fill="${glowCol}" opacity="0.65">
  <circle cx="520" cy="640" r="1.8"/><circle cx="610" cy="520" r="1.3"/><circle cx="715" cy="690" r="2.1"/>
  <circle cx="836" cy="610" r="1.5"/><circle cx="965" cy="670" r="1.9"/><circle cx="1080" cy="540" r="1.4"/>
  <circle cx="1145" cy="630" r="1.7"/><circle cx="680" cy="240" r="1.4"/><circle cx="990" cy="220" r="1.6"/>
  <circle cx="755" cy="440" r="1.2"/><circle cx="920" cy="450" r="1.3"/>
 </g>
 <image href="../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_intro_backdrop_r41.png" width="1672" height="941" preserveAspectRatio="none" opacity="0.88"/>
</svg>`;
layer.prepend(referenceBack);
const realFog=document.createElement('div');realFog.id='titleRealFog35';realFog.hidden=true;referenceBack.after(realFog);

const menuLogo=document.createElement('div');menuLogo.id='titleMainLogo20';menuLogo.innerHTML=artwork.menuSvg;menuLogo.hidden=true;layer.append(menuLogo);
const morph=OuroborosMorph62.local('title-morph-r17',true),brandMorph=OuroborosMorph62.local('title-brand-r36',true);
let manualPrompt36=false;
document.getElementById('promptMode').addEventListener('change',()=>{manualPrompt36=true;updatePrompt36()});
function updatePrompt36(){
 const pad=manualPrompt36?promptDevice==='gamepad':promptDevice==='gamepad'||Array.from(navigator.getGamepads?.()||[]).some(p=>p?.connected);
 const text=pad?'Press A to start':'Press a key to start';
 if(prompt.dataset.device!==(pad?'gamepad':'keyboard')||!prompt.dataset.styled86){
  prompt.dataset.device=pad?'gamepad':'keyboard';prompt.dataset.styled86='true';
  prompt.setAttribute('aria-label',text);
  prompt.innerHTML=pad?'PRESS <span class="elden-key-badge86">A</span> TO START':'PRESS ANY KEY TO START';
 }
 if(blocked())screen.setAttribute('aria-label','Skyrim title screen. '+text.toLowerCase()+'.');
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const state={phase:'inactive',elapsed:0,scale:1,y:292,presses:0,completed:false,loaded:true};
let last=0,exitAt=0,lastPress=-1000,held=new Set(),previousPads=new Map(),inertNodes=[];
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const blocked=()=>current==='main'&&!['inactive','menu'].includes(state.phase);
function gate(on){
 if(on){scene.dataset.titleGated='';for(const n of scene.querySelectorAll('.main-actions,#mainLoad')){inertNodes.push([n,n.inert]);n.inert=true;}}
 else{delete scene.dataset.titleGated;for(const[n,v]of inertNodes)n.inert=v;inertNodes=[];}
}
function clearStagedMain86(){
 delete scene.dataset.inkStage86;
 inkWave.hidden=true;
 const logo=$('conceptMainLogo86');if(logo){logo.style.removeProperty('opacity');logo.style.removeProperty('transform');logo.style.removeProperty('filter');}
 for(const b of scene.querySelectorAll('.main-actions>button')){
  b.style.removeProperty('opacity');b.style.removeProperty('transform');
  const lbl=b.querySelector('.portal-label49'),gem=b.querySelector('.portal-gem49');
  if(lbl){lbl.style.removeProperty('opacity');lbl.style.removeProperty('transform');}
  if(gem){gem.style.removeProperty('opacity');gem.style.removeProperty('transform');gem.style.removeProperty('filter');}
 }
 const cap=$('mainCaption60');if(cap)cap.style.removeProperty('opacity');
}
function paint(){
 const pose=OuroborosTitleCues.pose(state.elapsed);updatePrompt36();
 const formP=reduced.matches?1:ease(Math.min(1,state.elapsed/1800));
 const brandProgress=reduced.matches?1:ease((state.elapsed-600)/1100);
 brand.hidden=brandProgress<=0;
 brand.style.opacity=String(brandProgress);
 state.y=292;state.scale=reduced.matches?1:(0.92+0.08*formP);
 pivot.style.filter=`brightness(${reduced.matches?1:(0.35+0.75*formP)})`;
 pivot.style.top=state.y+'px';pivot.style.transform=`scale(${state.scale})`;
 letters.style.opacity=String(reduced.matches?1:Math.max(0.15,formP));
 morph.clear(letters);brandMorph.clear(brand);
 const promptP=reduced.matches?1:ease((state.elapsed-400)/900);
 prompt.hidden=promptP<=0||!['forming','ready','exiting'].includes(state.phase);
 if(state.phase==='forming'||state.phase==='ready'){
  const pulse=0.78+0.22*(0.5+0.5*Math.sin(state.elapsed/520));
  prompt.style.opacity=String(reduced.matches?1:promptP*pulse);
 }
 referenceBack.hidden=false;referenceBack.style.opacity='1';realFog.hidden=true;
 layer.hidden=!state.loaded;
}
function start(){
 OuroborosMorph62.stop();clearStagedMain86();gate(false);gate(true);held.clear();
 state.phase='forming';state.elapsed=0;state.completed=false;last=0;layer.style.opacity='1';pivot.hidden=false;pivot.style.opacity='1';referenceBack.hidden=false;referenceBack.style.opacity='1';realFog.hidden=true;morph.clear(referenceBack);menuLogo.hidden=true;morph.clear(menuLogo);
 inkWave.hidden=true;inkWave.style.removeProperty('opacity');
 screen.setAttribute('aria-label','Skyrim title screen. Press A to start.');
 paint();window.OuroborosAudioPreview?.restartTitle();
}
function beginInkTransition86(now){
 state.phase='exiting';exitAt=now;
 morph.clear(letters);brandMorph.clear(brand);
 inkWave.hidden=false;inkWave.style.opacity='0';
 const logo=$('conceptMainLogo86');if(logo)logo.style.setProperty('opacity','0','important');
 for(const b of scene.querySelectorAll('.main-actions>button')){
  const lbl=b.querySelector('.portal-label49'),gem=b.querySelector('.portal-gem49');
  if(lbl)lbl.style.setProperty('opacity','0','important');
  if(gem)gem.style.setProperty('opacity','0','important');
 }
 const cap=$('mainCaption60');if(cap)cap.style.setProperty('opacity','0','important');
 scene.dataset.inkStage86='ink';
}
function press(id,repeat=false){
 if(!blocked())return false;
 if(held.has(id)||repeat)return true;held.add(id);
 const now=performance.now();if(now-lastPress<180)return true;lastPress=now;state.presses++;
 if(state.phase==='forming'||state.phase==='ready'){
  beginInkTransition86(now);
 }
 return true;
}
function release(id){held.delete(id);}
function consume(e){e.preventDefault();e.stopImmediatePropagation();}
window.addEventListener('keydown',e=>{
 if(!blocked()||e.target.closest?.('.top-actions,#tools,#previewControlsDock,input,select,textarea'))return;
 if(!e.ctrlKey&&!e.altKey&&!e.metaKey)press('key:'+e.code,e.repeat);consume(e);
},true);
window.addEventListener('keyup',e=>{release('key:'+e.code);if(blocked())consume(e);},true);
window.addEventListener('pointerdown',e=>{if(blocked()&&screen.contains(e.target)){press('pointer:'+e.pointerId);consume(e);}},true);
window.addEventListener('pointerup',e=>{release('pointer:'+e.pointerId);if(blocked()&&screen.contains(e.target))consume(e);},true);
window.addEventListener('click',e=>{if(blocked()&&screen.contains(e.target))consume(e);},true);
window.addEventListener('blur',()=>held.clear());
function pads(){
 const next=new Map();for(const p of navigator.getGamepads?.()||[]){if(!p?.connected)continue;
  const old=previousPads.get(p.index),buttons=p.buttons.map(b=>b.pressed);next.set(p.index,buttons);
  for(let i=0;i<buttons.length;i++){const id='pad:'+p.index+':'+i;if(old&&buttons[i]&&!old[i])press(id);if(!buttons[i])release(id);}
 }
 for(const id of held)if(id.startsWith('pad:')&&!next.has(Number(id.split(':')[1])))held.delete(id);
 previousPads=next;
}
function tick(now){
 if(current==='main'&&state.phase==='inactive')start();
 if(document.hidden||current!=='main'){last=0;held.clear();previousPads=new Map();requestAnimationFrame(tick);return;}
 pads();const dt=last?Math.max(0,now-last):0;last=now;
 if(state.phase==='forming'||state.phase==='ready'){
  if(state.loaded){
   window.OuroborosAudioPreview?.sync();
   const clock=window.OuroborosAudioPreview?.titleClock();
   if(clock?.status===2)state.elapsed=clock.ms;
   else if(clock?.status!==1){if(clock?.status===3)state.elapsed=Math.max(state.elapsed,clock.ms);state.elapsed+=dt;}
  }
  if(state.elapsed>=1800)state.phase='ready';paint();
 }else if(state.phase==='exiting'){
  // Smooth, atmospheric cross-dissolve veil (0..1050ms) with gentle scale drift.
  const elapsedExit=now-exitAt,p=reduced.matches?1:Math.min(1,elapsedExit/1050);
  inkWave.hidden=false;
  const veilIn=ease(p/0.38),veilOut=1-ease((p-0.46)/0.54);
  const veilAlpha=Math.max(0,Math.min(0.84,0.84*Math.min(veilIn,veilOut)));
  inkWave.style.opacity=String(veilAlpha.toFixed(4));
  const titleFade=1-ease((p-0.06)/0.44);
  const driftScale=1+0.032*ease(p/0.6);
  prompt.style.opacity=String(Math.max(0,1-ease(p/0.26)).toFixed(3));
  pivot.style.opacity=String(titleFade.toFixed(3));
  pivot.style.transform=`scale(${(state.scale*driftScale).toFixed(4)})`;
  pivot.style.filter=`brightness(${(1+0.12*(1-titleFade)).toFixed(3)}) blur(${(4*(1-titleFade)).toFixed(2)}px)`;
  referenceBack.style.opacity=String(titleFade.toFixed(3));
  layer.style.opacity=String(titleFade.toFixed(3));
  if(p>=0.44&&!referenceBack.hidden){
   prompt.hidden=true;pivot.hidden=true;referenceBack.hidden=realFog.hidden=true;layer.hidden=true;
   pivot.style.removeProperty('filter');
   OuroborosMorph62.stop();gate(false);
   window.OuroborosAudioPreview?.sync();
  }
  if(p>=0.46){
   const earlyLogoP=ease((p-0.46)/0.54)*0.72;
   const logo=$('conceptMainLogo86');
   if(logo){
    logo.style.setProperty('opacity',String(earlyLogoP.toFixed(4)),'important');
    logo.style.setProperty('transform',`scale(${(0.97+0.03*(earlyLogoP/0.72)).toFixed(4)})`,'important');
   }
  }
  if(p>=1&&!held.size){
   inkWave.hidden=true;inkWave.style.removeProperty('opacity');
   state.phase='entering';exitAt=now;
   scene.dataset.inkStage86='logo';
  }
 }else if(state.phase==='entering'){
  const elapsedEnter=now-exitAt,total=980,p=reduced.matches?1:Math.min(1,elapsedEnter/total);
  const logo=$('conceptMainLogo86');
  const logoP=reduced.matches?1:(0.72+0.28*ease(elapsedEnter/420));
  const isCrimson=document.documentElement.dataset.weatheredFinish==='crimson'||edition==='Crimson';
  const haloRgb=isCrimson?'188,20,34':'140,220,245';
  if(logo){
   logo.style.setProperty('opacity',String(logoP.toFixed(4)),'important');
   logo.style.setProperty('transform',`scale(${(0.985+0.015*logoP).toFixed(4)})`,'important');
   logo.style.setProperty('filter',`brightness(${(0.85+0.25*logoP).toFixed(2)}) drop-shadow(0 0 ${Math.round(16*logoP)}px rgba(${haloRgb},0.46))`,'important');
  }
  const buttons=[...scene.querySelectorAll('.main-actions>button')];
  buttons.forEach((b,i)=>{
   const rowStart=120+i*65,rowP=reduced.matches?1:ease((elapsedEnter-rowStart)/380);
   const lbl=b.querySelector('.portal-label49'),gem=b.querySelector('.portal-gem49');
   if(lbl){
    lbl.style.setProperty('opacity',String(rowP.toFixed(4)),'important');
    lbl.style.setProperty('transform',`translateX(${(-8*(1-rowP)).toFixed(1)}px)`,'important');
   }
   if(gem){
    const isActive=b.classList.contains('active')||b.hasAttribute('data-locked-r51');
    const glowP=reduced.matches?1:ease((elapsedEnter-420)/420);
    gem.style.setProperty('opacity',String(isActive?glowP.toFixed(4):0),'important');
    if(isActive&&glowP>0){
     const s=0.82+0.18*glowP;
     gem.style.setProperty('transform',`scale(${s.toFixed(3)})`,'important');
    }
   }
  });
  const cap=$('mainCaption60');
  if(cap)cap.style.setProperty('opacity',String(reduced.matches?1:ease((elapsedEnter-360)/420)),'important');
  if(p>=1&&!held.size){
   clearStagedMain86();
   state.phase='menu';state.completed=true;screen.removeAttribute('aria-label');
   scene.querySelector('[data-main="continue"]:not(:disabled),[data-main="new"]:not(:disabled)')?.focus({preventScroll:true});window.OuroborosAudioPreview?.sync();
  }
 }
 requestAnimationFrame(tick);
}
const oldTools=drawTools;drawTools=function(){oldTools();if(current==='main')toolsButton('Replay title screen',start);};
window.OuroborosTitle17={state,blocked,replay:start,press,release,seek(ms){state.elapsed=Math.max(0,ms);state.phase=ms>=1800?'ready':'forming';window.OuroborosAudioPreview?.seekTitle(state.elapsed);paint();},musicPhase:()=>blocked()&&state.phase!=='entering'};
document.addEventListener('visibilitychange',()=>{last=0;held.clear();});
drawTools();requestAnimationFrame(tick);
})();
