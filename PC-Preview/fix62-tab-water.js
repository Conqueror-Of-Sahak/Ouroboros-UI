/* Selected pools use the loading indicator's painted water. No new artwork. */
(()=>{'use strict';
const profiles=window.OuroborosTabProfiles62;
function mistFrames(name,travel,strength){
 let css=`@keyframes ${name}{`;
 for(let i=0;i<=60;i++){const p=i/60,enter=Math.min(1,p/.18),alpha=strength*enter*enter*(3-2*enter)*(1-p)**1.6;css+=`${(p*100).toFixed(4)}%{opacity:${alpha.toFixed(6)};transform:translateY(${(-travel*p).toFixed(4)}px)}`}
 return css+'}';
}
const style=document.createElement('style');style.id='fix62-tab-water';style.textContent=`
.tab-water62{position:absolute;pointer-events:none;overflow:visible;z-index:2;clip-path:polygon(-70% -100%,170% -100%,170% 100%,100% 100%,100% 150%,0 150%,0 100%,-70% 100%)}
.tab-water62>img{position:absolute;left:0;top:20px;width:110px;height:55px;object-fit:contain;pointer-events:none}
.tab-water62 .ripple62{opacity:0;transform-origin:50% 62.6%;mask-image:linear-gradient(transparent 56%,#000 64%,#000 76%,transparent 86%)}
.tab-water62>.mist62{position:absolute;left:0;top:20px;width:110px;height:55px;opacity:0;pointer-events:none}
.tab-water62 .mist62>svg{width:100%;height:100%}
.water-animated64{position:absolute;inset:0;opacity:0;transition:opacity .266666667s ease;pointer-events:none}
.water-animated64>img,.water-animated64>.mist62,.water-animated64>.ring64{position:absolute;left:0;top:20px;width:110px;height:55px;object-fit:contain;pointer-events:none}
.motion62.active .water-animated64{opacity:1}
.motion62.water-running64 .ripple62,.motion62.water-running64 .ring64{animation:tabPool62 4s linear infinite}.motion62.water-running64 .second{animation-delay:-1.333333333s}.motion62.water-running64 .third{animation-delay:-2.666666667s}
.ring64{overflow:visible;opacity:0;transform-origin:50% 62.6%}
.ring64 path{fill:none;stroke:#a6bdc2;stroke-width:.7;stroke-opacity:.44}
.motion62.water-running64 .base62{animation:paintedWater64 4.333333333s ease-in-out infinite;transform-origin:50% 62.6%}
@keyframes paintedWater64{0%,100%{transform:scaleX(1)}50%{transform:scaleX(1.018)}}
.motion62.water-running64 .mist62.left{animation:tabMistRise62Left 5s linear infinite}
.motion62.water-running64 .mist62.right{animation:tabMistRise62Right 5s linear -2.5s infinite}
@keyframes tabPool62{0%{opacity:0;transform:translateY(-4px) scale(.88)}50%{opacity:1;transform:translateY(-2.5px) scale(1.08)}100%{opacity:0;transform:translateY(-1px) scale(1.28)}}
#inventoryTabs .painted61>.tab-icon61,.magic61-category>.category-icon62{object-fit:contain;z-index:1;transform:scale(1);pointer-events:none;transition:transform .183333333s ease-in-out;backface-visibility:visible}
#inventoryTabs .painted61:is(.active,:hover,:focus-visible)>.tab-icon61,.magic61-category:is(.active,:hover,:focus-visible)>.category-icon62{transform:scale(1.12)}

#inventoryTabs>button,.magic61-category{transform:none!important;flex-shrink:0!important;transition:none!important}
.painted61:not(.active)>.selection48-border,.magic61-category:not(.active)>.selection48-border{opacity:.4}
.painted61.active>.selection48-border,.magic61-category.active>.selection48-border{opacity:1}
.painted61.active>.engraved-glow{opacity:1!important}
.painted61.active>.surface47{filter:brightness(1.45)}
#inventoryTabs .painted61>.tab-mist62,.magic61-category>.category-mist62{display:none!important}
.magic61-category>.category-plate62{position:absolute;left:0;top:70px;width:160px;height:34px;z-index:0;pointer-events:none;overflow:hidden}
.category-plate62>.category-fill62{position:absolute;inset:1.68px 2.1px;background:var(--book47) center/cover no-repeat;opacity:var(--book47-opacity);pointer-events:none}
.category-plate62>svg{position:absolute;inset:0;width:100%;height:100%;z-index:1}
.magic61-category.active>.category-plate62:after{display:none}
.magic61-category>span{top:70px!important;height:34px!important;line-height:34px!important;font-size:18px!important;background:none!important;z-index:2}
@media(prefers-reduced-motion:reduce){.motion62.active .ripple62,.motion62.water-running64 .mist62{animation:none!important;opacity:0!important}.motion62.active>.tab-icon61,.motion62.active>.category-icon62{animation:none!important}}
`+mistFrames('tabMistRise62Left',16.5,.94)+mistFrames('tabMistRise62Right',19.8,.88);document.head.append(style);
function paintedPlume(index){
 const patches=DATA.previewBuild.loading_indicator.mist_layers[index].patches,url=asset('ouroboros_tab_mist_v062.png');
 return `<svg viewBox="0 0 200 100" aria-hidden="true">${patches.map(p=>`<svg x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" viewBox="${p.x} ${p.y} ${p.w} ${p.h}" opacity="${p.alpha}"><image href="${url}" width="200" height="100"/></svg>`).join('')}</svg>`;
}
function place(icon,name,cx,cy,maxW,maxH,top){
 const a=profiles[name];if(!a||!icon)return;
 const size=Math.min(maxW/(a.x1-a.x0),maxH/(a.y1-a.y0),(cy-top)/Math.max(.01,a.ay-a.y0));
 const x=cx-a.ax*size,y=cy-a.ay*size,split=Math.max(0,Math.min(size,cy-3-y)),end=Math.max(split,Math.min(size,cy+2-y));
 icon.style.cssText=`left:${x}px!important;top:${y}px!important;width:${size}px!important;height:${size}px!important;mask-image:linear-gradient(#000 ${split}px,transparent ${end}px);transform-origin:${a.ax*100}% ${a.ay*100}%`;
 icon.dataset.contactX=String(cx);icon.dataset.contactY=String(cy);
}
function water(button,cx,cy,bottom){
 let w=button.querySelector('.tab-water62');
 if(!w){w=document.createElement('i');w.className='tab-water62';w.setAttribute('aria-hidden','true');
  const moving=document.createElement('i');moving.className='water-animated64';w.append(moving);
  for(const cls of ['base62','ripple62','ripple62 second','ripple62 third']){const img=document.createElement('img');img.alt='';img.className=cls;img.src=asset('ouroboros_tab_mist_v062.png');(cls==='base62'?w:moving).append(img)}
  for(const [i,side] of ['left','right'].entries()){const plume=document.createElement('i');plume.className='mist62 '+side;plume.innerHTML=paintedPlume(i);moving.append(plume)}
  for(const cls of ['ring64','ring64 second','ring64 third']){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class',cls);svg.setAttribute('viewBox','0 0 110 55');svg.innerHTML='<path d="M9 35 Q16 40 29 41 M31 41 Q53 47 77 41 M80 40 Q95 38 102 34"/>';moving.append(svg)}button.prepend(w);
 }
 const y=cy-55*.626-20;w.style.cssText=`left:${cx-55}px;top:${y}px;width:110px;height:${bottom-y}px`;
 w.style.clipPath='polygon(-70% -100%,170% -100%,170% 250%,112% 250%,112% 100%,-12% 100%,-12% 250%,-70% 250%)';if(!button.classList.contains('motion62'))button.classList.add('motion62');
 const selected=button.classList.contains('active');
 if(selected){clearTimeout(w._finish64);w._finish64=0;if(!button.classList.contains('water-running64'))button.classList.add('water-running64')}
 else if(button.classList.contains('water-running64')&&!w._finish64)w._finish64=setTimeout(()=>{if(!button.classList.contains('active'))button.classList.remove('water-running64');w._finish64=0},340/1.2);
}
function decorate(){
 // R43 owns compact, uniformly contained category icons and plain tabs.
 // Clear earlier placement once; keep the legacy water treatment elsewhere.
 if(document.getElementById('invCanvas')?.classList.contains('concept43')){for(const icon of document.querySelectorAll('.category-icon62:not(.school-atlas46)'))if(icon.hasAttribute('style'))icon.removeAttribute('style');return;}
 ['inventory','magic','skill_tree','map'].forEach((key,i)=>{
  const b=document.querySelectorAll('#inventoryTabs>button')[i];if(!b)return;
  if(window.OuroborosReference34){place(b.querySelector('.tab-icon61'),`ouroboros_tab_${key}_v061.png`,44,49,78,57,-6);water(b,44,49,54)}else{place(b.querySelector('.tab-icon61'),`ouroboros_tab_${key}_v061.png`,86,70,128,78,14);water(b,86,70,89)}
 });
 ['destruction','alteration','conjuration','illusion','restoration','shouts','powers','effects'].forEach((key,i)=>{
  const b=document.querySelectorAll('.magic61-category')[i];if(!b)return;
  if(window.OuroborosReference34){place(b.querySelector('.category-icon62'),`ouroboros_magic_${key}_v061.png`,42,58,72,62,-4);water(b,42,58,64)}else{place(b.querySelector('.category-icon62'),`ouroboros_magic_${key}_v061.png`,80,64,104,68,12);water(b,80,64,79)}
  if(!b.querySelector('.category-plate62')){
   const plate=document.createElement('i');plate.className='category-plate62';plate.setAttribute('aria-hidden','true');
   plate.innerHTML='<i class="category-fill62"></i>'+OuroborosFitted52.plaque(160,34);b.prepend(plate);
  }
 });
}
let queued=false;const schedule=()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;decorate()})};
new MutationObserver(schedule).observe(document.getElementById('invCanvas'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
// CSS owns the small selected-only animation; no JavaScript frame loop.
window.OuroborosTabWater62={decorate,place};decorate();
})();
