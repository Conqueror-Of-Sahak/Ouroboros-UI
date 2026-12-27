/* Browser interaction fixture. Skyrim rotates the actual menu-scene clone. */
(()=>{'use strict';
const $=id=>document.getElementById(id),backpack=$('backpack'),figure=$('character45');
const style=document.createElement('style');style.textContent=`
#characterPanel46{position:absolute;left:502px;top:82.2px;width:861px;height:823.6px;isolation:isolate;pointer-events:none}
#characterPanel46:before{content:'';position:absolute;inset:7.65px 38.621px;background:#09090b var(--material46) 0 0/373px 373px repeat;z-index:-1}
#characterPanel46 .perimeter46{position:absolute;inset:0;width:100%;height:100%}
#characterPanel46 .clasp46{position:absolute;left:calc(50% - 12px);top:-2px;width:24px;height:13px}
#character45{left:50%;top:114.2px;width:589px;height:753.6px;perspective:1200px}
#character45 svg{transform:rotateY(var(--yaw46,0deg)) rotateX(var(--pitch46,0deg));max-width:100%;height:100%;overflow:hidden}
#character45 figcaption{top:auto;bottom:-23px;font-size:11px}#character45 figcaption strong{display:none}#character45 figcaption span{font-size:11px}
#rightStick46,#poseButton{position:absolute;left:1251px!important;width:64px!important;height:68px!important;padding:0!important;border:0!important;background:transparent!important;color:#c6c6ca;z-index:4}
#rightStick46{top:802.8px}#poseButton{top:720.8px!important}
#rightStick46 svg{display:block;width:48px;height:48px;margin:auto}#rightStick46 span{font:12px OuroborosPreview,serif;display:block;margin-top:3px}
#rightStick46:hover{color:white}#rightStick46:focus-visible,#poseButton:focus-visible{outline:1px solid #a3a0a5;outline-offset:3px}
#scene-inventory .board{background:#09090b var(--material46) 0 0/373px 373px repeat!important;overflow:hidden!important;scrollbar-gutter:auto!important;z-index:1}
#scene-inventory .side-stats:before{background:#09090b var(--material46) 0 0/373px 373px repeat!important;opacity:1!important}
/* The frame follows the board in the DOM. Keep its backing below the entire
   board, and only the transparent metal perimeter above it. An isolated frame
   with an opaque ::before hides cells, locks and every unselected item. */
#scene-inventory .bag-frame{left:3.379px!important;width:473.242px!important;isolation:auto;z-index:auto}
#scene-inventory .bag-frame:before{content:'';position:absolute;inset:7.65px 38.621px;background:#09090b var(--material46) 0 0/373px 373px repeat;opacity:1!important;z-index:0}
#scene-inventory .bag-frame:after{background:var(--bag46) 0 0/100% 100% no-repeat!important;z-index:2}
#scene-inventory .side-stats:after{inset:-25.8px -38.621px!important;background:var(--stats46) 0 0/100% 100% no-repeat!important}
#scene-inventory .side-stats:before{inset:-18.15px 0!important}
#scene-pause,#scene-pause button,#scene-pause input,#scene-pause select,#questNotice46{font-family:OuroborosPreview,serif}
#questNotice46{position:absolute;left:0;right:0;top:86px;margin-inline:auto;width:fit-content;max-width:760px;height:auto;display:inline-flex;align-items:center;justify-content:center;gap:18px;padding:4px 8px;color:#ffffff;text-align:left;background:none;border:0;box-shadow:none;pointer-events:none;z-index:7;opacity:var(--notice-visibility,1)}
#questNotice46[hidden]{display:none}
#questNotice46::before,#questNotice46::after{content:none;display:none}
#questNotice46 .notice86-emblem{position:relative;flex:0 0 auto;overflow:hidden;display:block;filter:drop-shadow(0 2px 6px rgba(0,0,0,.95)) drop-shadow(0 0 2px rgba(0,0,0,.9))}
#questNotice46 .notice86-emblem>img{position:absolute;max-width:none;max-height:none;display:block;pointer-events:none}
#questNotice46 .notice57-copy{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;min-width:0;max-width:560px;text-align:left;text-shadow:0 2px 6px rgba(0,0,0,.95),0 0 12px rgba(0,0,0,.85)}
#questNotice46 .notice57-status,#questNotice46 .notice57-name{position:relative;margin:0;padding:0;font-weight:400;text-transform:uppercase;text-align:left;transform:none;white-space:normal}
#questNotice46 .notice57-status{font-size:19px;line-height:1.15;letter-spacing:.9px;color:#ffffff}
#questNotice46 .notice57-name{font-size:27px;line-height:1.14;letter-spacing:.5px;color:#efd7a0;overflow-wrap:break-word}
`;
document.head.append(style);
for(const [name,key] of [['material46','ouroboros_housing_surface_v035.png'],['bag46','fix46_bag_frame.svg'],['stats46','fix46_stats_frame.svg']])document.documentElement.style.setProperty('--'+name,`url("${asset(key)}")`);
const panel=document.createElement('div');panel.id='characterPanel46';
for(const [cls,key] of [['perimeter46','fix46_centre_frame.svg'],['clasp46','ouroboros_grape_leaf_centre.png']]){const img=document.createElement('img');img.className=cls;img.alt='';img.src=asset(key);panel.append(img);}
backpack.prepend(panel);
const stick=document.createElement('button');stick.id='rightStick46';stick.type='button';stick.title='Right stick: rotate and tilt character. Click to reset.';stick.setAttribute('aria-label','Right thumbstick: rotate and tilt character; activate to reset');
stick.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#15151a" stroke="#424248" stroke-width="3"/><circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="24" cy="21" r="11" fill="#17171b" stroke="currentColor" stroke-width="1.4"/><text x="24" y="27" text-anchor="middle" font-family="OuroborosPreview,serif" font-size="18" fill="currentColor">R</text></svg><span>ROTATE</span>';
backpack.append(stick);
const view={yaw:0,pitch:0};let actor='',last=0;
function active(){return current==='inventory'&&invTab==='INVENTORY'&&$('camera37').value==='player'&&!document.hidden;}
function paint(){figure.style.setProperty('--yaw46',view.yaw+'deg');figure.style.setProperty('--pitch46',-view.pitch+'deg');}
function reset(){view.yaw=view.pitch=0;paint();}
function step(x,y,seconds){
 if(!active()||![x,y,seconds].every(Number.isFinite)||seconds<=0)return;
 const length=Math.hypot(x,y);if(length<=.2)return;
 const amount=Math.min(1,(length-.2)/.8)/length,dt=Math.min(seconds,.05);
 view.yaw=((view.yaw+x*amount*135*dt+540)%360)-180;
 view.pitch=Math.max(-12,Math.min(12,view.pitch+y*amount*36*dt));paint();
}
function sync(){
 stick.hidden=!active();
 if(actor!==figure.dataset.actor){actor=figure.dataset.actor;reset();}
}
stick.onclick=reset;
// Existing wrappers keep the inventory/tab/follower ownership; the observer
// only follows visibility and actor changes, never changes prompt mode.
new MutationObserver(sync).observe(figure,{attributes:true,attributeFilter:['hidden','data-actor']});
$('camera37').addEventListener('change',sync);document.addEventListener('visibilitychange',()=>{last=0;sync();});
function frame(now){
 const dt=last?Math.max(0,(now-last)/1000):0;last=now;
 sync();
 if(active()&&!window.OuroborosStatsOverlay?.active&&$('promptMode').value==='gamepad'){
  const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected);
  if(pad)step(pad.axes[2]||0,-(pad.axes[3]||0),dt);
 }
 requestAnimationFrame(frame);
}
const notice=document.createElement('div');notice.id='questNotice46';notice.hidden=true;notice.setAttribute('role','status');$('scene-hud').append(notice);let timer,noticeRAF=0,noticeMorph,noticeTargets=[],noticeAt=0,fromVisibility=0;
const incoming=[];
const noticeMotion=matchMedia('(prefers-reduced-motion: reduce)'),noticeState={generation:0,progress:1,active:false,phase:'idle'};
const noticeTiming={entry:1500,hold:4000,exit:1500};
function stopNotice(){cancelAnimationFrame(noticeRAF);noticeRAF=0;for(const n of noticeTargets)noticeMorph?.clear(n);noticeTargets=[];noticeState.active=false;notice.removeAttribute('data-notice-morph');}
function paintNotice(now){
 const t=noticeMotion.matches?1:Math.max(0,Math.min(1,(now-noticeAt)/noticeState.duration)),out=noticeState.phase==='exiting';
 noticeState.progress=t;const smooth=t*t*(3-2*t);
 const visible=out?fromVisibility*(1-smooth):smooth;
 notice.style.setProperty('--notice-visibility',String(visible));
 for(const n of noticeTargets)noticeMorph?.paint(n,visible);
 if(t<1&&!notice.hidden)noticeRAF=requestAnimationFrame(paintNotice);
 else {if(out)notice.hidden=true;stopNotice();noticeState.phase=out?'idle':'shown';if(out&&incoming.length)displayNotice(...incoming.shift());}
}
function startNotice(out=false){
 fromVisibility=parseFloat(notice.style.getPropertyValue('--notice-visibility'))||0;
 stopNotice();noticeMorph??=window.OuroborosMorph62?.local('quest-notice-morph-r24');
 noticeState.phase=out?'exiting':'entering';noticeState.duration=out?noticeTiming.exit:noticeTiming.entry;
 if(noticeMotion.matches){notice.style.setProperty('--notice-visibility',out?'0':'1');if(out)notice.hidden=true;noticeState.phase=out?'idle':'shown';if(out&&incoming.length)displayNotice(...incoming.shift());return;}
 // One mask on the owner includes late-added side frames and its paper fill.
 noticeTargets=[notice];noticeAt=performance.now();noticeState.active=true;noticeState.progress=0;
 notice.dataset.noticeMorph=out?'out':'in';notice.style.setProperty('--notice-visibility',out?String(fromVisibility):'0');noticeMorph?.paint(notice,out?fromVisibility:0);noticeRAF=requestAnimationFrame(paintNotice);
}
function dismissNotice(){clearTimeout(timer);if(!notice.hidden)startNotice(true);}
function announce(status,index=0,queue=false){
 const q=questSamples[index%questSamples.length];
 document.dispatchEvent(new CustomEvent('ouroboros-quest-status',{detail:{status,questName:q[1],objective:q[2],category:q[0]}}));
 if(queue&&!notice.hidden){incoming.push([status,index]);return;}
 if(!queue)incoming.length=0;
 displayNotice(status,index);
}
const questEmblemBoxes={CivilWar:[-4420,-445,-2330,380,4335],Companion:[-4330,-390,-2330,385,4330],DLC01:[-5285,-405,-2330,340,5310],DLC02:[-5335,-470,-2330,285,5325],Daedric:[-4420,-375,-2330,360,4415],DarkBrotherhood:[-4950,-460,-2330,270,4945],Favor:[-4800,-210,-2330,230,4805],MagesGuild:[-5210,-405,-2330,225,5210],Main:[-5245,-375,-2330,265,5235],Misc:[-4470,-250,-2330,230,4465],ThievesGuild:[-4945,-290,-2330,225,4940]};
function formatNoticeStatus(status){const core=String(status||'Updated').replace(/[:!\s]+$/,'').replace(/^quest\s+/i,'');return 'QUEST '+(core||'Updated').toUpperCase()+'!';}
function renderSkyrimWing(slot,category,maxW,maxH,side='left'){
 if(!slot)return null;
 const b=questEmblemBoxes[category]||questEmblemBoxes.Main;
 const x0=side==='right'?2330:b[0],y0=b[1],x1=side==='right'?b[4]:b[2],y1=b[3];
 const bw=x1-x0,bh=y1-y0,scale=Math.min(maxW/bw,maxH/bh);
 const w=(bw*scale).toFixed(2)+'px',h=(bh*scale).toFixed(2)+'px';
 if(slot.style.width!==w)slot.style.width=w;
 if(slot.style.height!==h)slot.style.height=h;
 slot.style.position='relative';slot.style.overflow='hidden';slot.style.display='block';slot.style.flex='0 0 auto';
 let img=slot.querySelector('img');
 if(!img){img=document.createElement('img');img.alt='';img.setAttribute('aria-hidden','true');slot.append(img);}
 const src=asset('quest_'+(questEmblemBoxes[category]?category:'Main')+'.svg');
 if(img.dataset.wingSrc!==src){img.dataset.wingSrc=src;img.src=src;}
 img.style.position='absolute';img.style.maxWidth='none';img.style.maxHeight='none';img.style.display='block';img.style.pointerEvents='none';
 const iw=(11000*scale).toFixed(2)+'px',ih=(2000*scale).toFixed(2)+'px';
 const il=(-((x0+5500)*scale)).toFixed(2)+'px',it=(-((y0+1000)*scale)).toFixed(2)+'px';
 if(img.style.width!==iw)img.style.width=iw;
 if(img.style.height!==ih)img.style.height=ih;
 if(img.style.left!==il)img.style.left=il;
 if(img.style.top!==it)img.style.top=it;
 return img;
}
function applyNoticeEmblem(emblem,img,category){
 const rendered=renderSkyrimWing(emblem,category,156,60,'left');
 if(rendered&&rendered!==img)img.remove();
}
function syncNoticeLayout(){
 const st=notice.querySelector('.notice57-status'),cp=notice.querySelector('.notice57-copy');
 for(const stray of notice.querySelectorAll('.notice63-objective,.component-book64,.quest-frame-r27'))stray.remove();
 const wantStatus=formatNoticeStatus(notice.dataset.status||st?.textContent);
 if(st&&st.textContent!==wantStatus)st.textContent=wantStatus;
 let emblem=notice.querySelector('.notice86-emblem'),img=notice.querySelector('img');
 if(img&&(!emblem||img.parentElement!==emblem)){if(!emblem){emblem=document.createElement('span');emblem.className='notice86-emblem';notice.prepend(emblem);}emblem.append(img);}
 if(emblem&&img)applyNoticeEmblem(emblem,img,notice.dataset.category||'Main');
 if(cp&&cp.parentElement!==notice)notice.append(cp);
}
function displayNotice(status,index){
 stopNotice();noticeState.generation++;
 const idx=((index%questSamples.length)+questSamples.length)%questSamples.length;
 const q=questSamples[idx];notice.replaceChildren();
 const emblem=document.createElement('span');emblem.className='notice86-emblem';
 const img=document.createElement('img');img.alt='';img.src=asset('quest_'+q[0]+'.svg');
 emblem.append(img);
 const copy=document.createElement('div');copy.className='notice57-copy';
 const heading=document.createElement('strong');heading.className='notice57-status';heading.textContent=formatNoticeStatus(status);
 const name=document.createElement('p');name.className='notice57-name';name.textContent=q[1];
 copy.append(heading,name);notice.append(emblem,copy);
 notice.hidden=false;notice.dataset.category=q[0];notice.dataset.status=status;notice.dataset.sampleIndex=String(idx);
 applyNoticeEmblem(emblem,img,q[0]);
 requestAnimationFrame(()=>{let size=parseFloat(getComputedStyle(name).fontSize)||27;while(size>19&&name.scrollHeight>72){size=Math.max(19,size-.5);name.style.fontSize=size+'px';}});
 window.OuroborosComponentFit64?.refresh();startNotice(false);
 window.OuroborosQuestAudio24?.play(({Started:'started',Completed:'completed',Failed:'failed',Updated:'updated'})[status]||'updated');
 clearTimeout(timer);timer=setTimeout(dismissNotice,noticeTiming.entry+noticeTiming.hold);
}
const oldTools=drawTools;drawTools=function(){oldTools();
 if(current==='inventory'){
  toolsButton('Reset character view',reset);
 }
 if(current==='hud'){
  for(const status of ['Started','Completed','Failed','Updated'])toolsButton('Quest '+status.toLowerCase(),()=>announce(status,notice.hidden?0:Number(notice.dataset.sampleIndex||0),true));
  toolsButton('Next quest emblem',()=>{let idx=(Number(notice.dataset.sampleIndex??-1)+1)%questSamples.length;const cur=notice.dataset.category;if(!notice.hidden&&cur){for(let k=0;k<questSamples.length;k++){if(questSamples[idx][0]!==cur)break;idx=(idx+1)%questSamples.length;}}announce(notice.dataset.status||'Started',idx,true);});
 }
};
previewFidelity.inventory='Production materials, layout and controls · Browser mannequin demonstrates input; Skyrim renders the equipped 3D character';
previewFidelity.pause='Production quest emblems and Ouroboros font · Sample journal data';
window.OuroborosCharacter46={view,step,reset,sync,active};window.OuroborosQuestNotifications46={sync:syncNoticeLayout,renderWing:renderSkyrimWing,announce,dismiss:dismissNotice,state:noticeState,timing:noticeTiming,seek(fraction){cancelAnimationFrame(noticeRAF);noticeAt=performance.now()-Math.max(0,Math.min(1,fraction))*noticeState.duration;paintNotice(performance.now());cancelAnimationFrame(noticeRAF);noticeRAF=0;}};
sync();paint();drawTools();updateFidelityNote();requestAnimationFrame(frame);
})();
