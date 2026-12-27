/* Loading artwork and material-matched selection states, shared with the compiled skins. */
(()=>{'use strict';
const config=DATA.previewBuild.loading_indicator;
const style=document.createElement('style');style.id='fix48-loading-selection';
style.textContent=`
.selection48-host{isolation:isolate}
.selection48-border{display:none;position:absolute;inset:0;z-index:3;pointer-events:none;overflow:hidden;filter:none}
.selection48-host:is(:hover,:focus-visible,.active,.selected,[aria-selected="true"])>.selection48-border{display:block}
#screen .engraved-button>.selection48-border{display:block;opacity:.72;filter:none}
#screen .engraved-button:is(:hover,:focus-visible,.active,.selected,[aria-selected="true"])>.selection48-border{opacity:1;filter:none}
#screen .magic61-category>.selection48-border{display:none!important}
#screen .magic61-category .category-plate62>.ornate-border22{opacity:.70}
#screen .magic61-category:is(:hover,:focus-visible,.active) .category-plate62>.ornate-border22{opacity:1}
#screen .control47-frame{overflow:hidden;opacity:.70}
#screen .surface-control47:is(:hover,:focus-visible,.active)>.control47-frame{opacity:1}
#screen .selectable{padding-left:16px!important;padding-right:16px!important}
#screen .magic61-category:is(:hover,:focus-visible,.active,[aria-selected="true"])>.selection48-border{opacity:1;filter:none}
#screen .engraved-button>.engraved-normal,#screen .engraved-button>.engraved-glow{clip-path:inset(17% 6.875%);transform:none!important;scale:.86}
#screen [data-engraved="general_stats"]>.engraved-normal,#screen [data-engraved="general_stats"]>.engraved-glow{scale:.80!important;transform-origin:center!important}
#screen .selectable:is(.active,:hover,:focus-visible):after{background-image:none!important;background-color:rgba(216,198,180,.10)!important;inset:7px!important}
#screen .selection48-host:is(:hover,:focus-visible,.active,[aria-selected="true"])>.fit52-layer,
#screen .selection48-host:is(:hover,:focus-visible,.active,[aria-selected="true"])>.control47-frame{filter:none}
#screen .engraved-button:focus-visible{outline:0;outline-offset:0}
.selectable.active:before,.selectable:hover:before{background-image:none!important;border:0!important}
.magic42-row[aria-selected=true]{box-shadow:none!important}
#scene-main .main-actions button>.selection48-border{display:none!important}
#scene-main .main-actions button>.selection48-border{display:none!important}
#scene-loading .load-spinner{display:none!important;animation:none!important}
#scene-loading .load-object{width:130px!important;height:175px!important;left:575px!important;top:257.5px!important;filter:none!important;object-fit:contain}
#scene-loading .level-banner:before,#scene-loading .location-banner:before{content:'';position:absolute;display:block;inset:3px 7px;z-index:-1;pointer-events:none;background:var(--book47) center/cover no-repeat!important;opacity:var(--book47-opacity)!important}
#scene-loading .load-caption:before{content:'';position:absolute;inset:6px 28px;background:var(--book47) center/cover no-repeat;opacity:var(--book47-opacity);z-index:-1}
#scene-loading .load-caption{isolation:isolate}
#scene-loading .location-banner:before{inset:2px 5px}
#scene-loading .loading-tip-text{font-family:OuroborosPreview,serif!important}
.lake48{position:absolute;right:${config.inset}px;bottom:${config.inset}px;width:${config.width*config.scale}px;height:${config.height*config.scale}px;pointer-events:none}
.lake57-art{position:relative;width:220px;height:${config.height}px;transform:scale(${config.scale});transform-origin:0 0}
.lake48-hand-mask{position:absolute;left:0;top:0;width:220px;height:252px;overflow:hidden}
.lake48-hand{position:absolute;left:22px;top:16px;width:172px;height:258px;object-fit:contain}
.lake48-water{position:absolute;left:8px;top:192px;width:200px;height:100px;object-fit:contain}
.lake57-ripple{position:absolute;left:8px;top:192px;width:200px;height:100px;transform-origin:${config.ripple_anchor[0]+72}px ${config.ripple_anchor[1]+28}px;filter:brightness(${config.ripple_brightness})}
.lake57-mist{position:absolute;left:8px;top:192px;width:200px;height:100px;filter:brightness(${config.mist_brightness})}
`;
document.head.append(style);
const loading=document.getElementById('scene-loading');
const lake=document.createElement('div');lake.className='lake48';lake.setAttribute('aria-label','Still raised sword with gentle water ripples');
function paintedLayer(patches){
 const url=asset('ouroboros_loading_water_v048.png');
 return `<svg width="200" height="100" viewBox="0 0 200 100" aria-hidden="true">${patches.map(p=>`<svg x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" viewBox="${p.x} ${p.y} ${p.w} ${p.h}" opacity="${p.alpha}"><image href="${url}" width="200" height="100"/></svg>`).join('')}</svg>`;
}
lake.innerHTML=`<div class="lake57-art"><div class="lake48-hand-mask"><img class="lake48-hand" src="${asset('ouroboros_loading_hand_v048.png')}" alt="Painted female hand holding the Runed Iron Sword"></div><div class="lake48-water">${paintedLayer(config.water_patches)}</div></div>`;
loading.append(lake);
const content=lake.querySelector('.lake57-art'),animations=[],frames=config.seconds*30+1;
for(let j=0;j<config.ripple_count;j++){
 const ripple=document.createElement('div');ripple.className='lake57-ripple';ripple.setAttribute('aria-hidden','true');
 ripple.innerHTML=paintedLayer(config.ripple_patches);content.append(ripple);
 const keys=[];for(let i=0;i<frames;i++){const t=i/(frames-1),phase=(t*2+j*.5)%1;keys.push({offset:t,transform:`scale(${config.ripple_scale_min+(1-config.ripple_scale_min)*phase})`,opacity:config.ripple_opacity*Math.sin(Math.PI*phase)**2});}
 animations.push(ripple.animate(keys,{duration:config.seconds*1000,iterations:Infinity}));
}
for(let j=0;j<(config.trail_count||0);j++){
 const ripple=document.createElement('div');ripple.className='lake57-ripple lake59-trail';ripple.setAttribute('aria-hidden','true');
 ripple.innerHTML=paintedLayer(config.trail_patches);content.append(ripple);
 const keys=[];for(let i=0;i<frames;i++){const t=i/(frames-1),phase=(t*2+j/config.trail_count)%1;keys.push({offset:t,transform:`translateY(${config.trail_travel*phase}px) scale(${1+.10*phase})`,opacity:config.trail_opacity*Math.sin(Math.PI*phase)*(1-phase)**1.1});}
 animations.push(ripple.animate(keys,{duration:config.seconds*1000,iterations:Infinity}));
}
const fogScatterLayers=[];
for(const [j,l] of [].entries()){ // R37: ambient mist is removed.
 const img=document.createElement('div');img.className='lake57-mist';img.setAttribute('aria-hidden','true');
 img.innerHTML=paintedLayer(l.patches);content.append(img);
 const keys=[];for(let i=0;i<frames;i++){const t=i/(frames-1),phase=(t*2+l.phase)%1,enter=Math.min(1,phase/.18);keys.push({offset:t,transform:`translateY(${-l.travel*phase}px)`,opacity:l.opacity*enter*enter*(3-2*enter)*(1-phase)**1.6});}
 animations.push(img.animate(keys,{duration:config.seconds*1000,iterations:Infinity}));
 const wrap=document.createElement('div');wrap.className='lake-r11-scatter-wrap';wrap.style.cssText='position:absolute;inset:0;opacity:0;pointer-events:none;mix-blend-mode:plus-lighter';
 const glow=img.cloneNode(true);glow.classList.add('lake-r11-scatter');glow.style.filter='brightness(2.2)';wrap.append(glow);fogScatterLayers.push(wrap);
 animations.push(glow.animate(keys,{duration:config.seconds*1000,iterations:Infinity}));
}
for(const wrap of fogScatterLayers)content.append(wrap);
let manual=false,externalLightingClock=false;
function sync(){const active=current==='loading'&&!document.hidden&&!manual&&!externalLightingClock;for(const a of animations)active?a.play():a.pause();}
new MutationObserver(sync).observe(loading,{attributes:true,attributeFilter:['class','hidden','style']});document.addEventListener('visibilitychange',sync);sync();
function border(w,h,button=false){return button?OuroborosFitted52.control27(w,h):OuroborosFitted52.bookBorder(w,h,16);}
// Grid items already paint their own icons, ground and lock state. A fitted
// single outline avoids building hundreds of invisible book-border fragments.
function gridSelection(w,h){
 const left=1,top=1,right=w-1,bottom=h-1,tip=Math.min(6,w/5,h/5),cy=h/2;
 const corners=`M${left} ${top+tip}V${top}H${left+tip} M${right-tip} ${top}H${right}V${top+tip} M${left} ${bottom-tip}V${bottom}H${left+tip} M${right-tip} ${bottom}H${right}V${bottom-tip}`;
 return `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="1" y="1" width="${w-2}" height="${h-2}" fill="none" stroke="#899997" stroke-opacity=".75"/><path d="${corners}" fill="none" stroke="#dde5de" stroke-width="1.5"/><path d="M${right-3} ${cy-3}l2 3-2 3-2-3z" fill="#c6d8d8"/></svg>`;
}
function fitSelection(b){
 const button=b.classList.contains('engraved-button');
 // Computed sizes retain fractional pixels, unlike clientWidth/clientHeight.
 const css=getComputedStyle(b),bw=button?parseFloat(css.width):b.clientWidth,bh=button?parseFloat(css.height):b.clientHeight;
 const painted=b.dataset.painted61==='true',category=b.hasAttribute('data-magic-category'),labelHeight=painted?40:category?28:bh;
 const key=bw+':'+bh+':'+button+':'+painted+':'+category,layer=b.__selection48Layer;
 if(!(bw>0&&bh>0)||!layer||b.__selection48Size===key)return;
 b.__selection48Size=key;
 const s=Math.min(bw/800,labelHeight/200),w=button?800*s:bw,h=button?200*s:labelHeight;
 const x=button?(bw-800*s)/2:0,y=button?(painted?82:0)+(labelHeight-200*s)/2:category?76:0;
 Object.assign(layer.style,{inset:'auto',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
 layer.innerHTML=b.matches('#boardInner>.bag-item')?gridSelection(w,h):border(w,h,button);
}
const watched=new WeakSet(),resize=new ResizeObserver(entries=>{for(const {target:b} of entries)decorate(b);});
const controls='button,.selectable,.equip-slot,.tile,.bag-item,[role="option"]';
function ownsFrame(b){return b.matches('.slot42,.surface-control47,.magic61-category,.main-actions button,.shoulder-control,.party43-tab,#dialogueSelect,#dialogueExit,.scroll-thumb,.scroll-track');}
function decorate(b){
 if(!b.isConnected||b.matches('.dialogue-reply')||b.closest('#unifiedNav44,[data-morph-ghost]'))return;
 if(!watched.has(b)){watched.add(b);if(getComputedStyle(b).position==='static')b.style.position='relative';b.classList.add('selection48-host');resize.observe(b);}
 const w=b.clientWidth,h=b.clientHeight;
 if(ownsFrame(b)||(w>0&&h>0&&(w<28||h<24))){b.__selection48Layer?.remove();b.__selection48Layer=null;b.__selection48Size='';return;}
 if(!w||!h)return;
 if(b.__selection48Layer?.parentNode!==b){const layer=document.createElement('i');layer.className='selection48-border';layer.setAttribute('aria-hidden','true');b.append(layer);b.__selection48Layer=layer;b.__selection48Size='';}
 fitSelection(b);
}
const roots=new Set();let scanFrame=0;
function scan(){scanFrame=0;const nodes=new Set();for(const root of roots){
 if(!root.isConnected||root.closest('#unifiedNav44,[data-morph-ghost]'))continue;
 if(root.matches(controls))nodes.add(root);
 else if(root.childElementCount)for(const n of root.querySelectorAll(controls))nodes.add(n);
 }roots.clear();for(const n of nodes)decorate(n);}
const screen48=document.getElementById('screen');
new MutationObserver(records=>{for(const r of records){
 if(r.target.nodeType===1&&r.target.matches(controls)&&r.target.__selection48Layer?.parentNode!==r.target)roots.add(r.target);
 for(const n of r.addedNodes)if(n.nodeType===1&&!n.matches('.selection48-border,.focus-halo-r27,.r52-vapor,svg,canvas,img,i'))roots.add(n);
 }if(roots.size&&!scanFrame)scanFrame=requestAnimationFrame(scan);
}).observe(screen48,{subtree:true,childList:true});
roots.add(screen48);scan();
const priorTools=drawTools;drawTools=function(){priorTools();if(current!=='loading')return;
 const label=document.createElement('label');label.textContent='Water motion ';const select=document.createElement('select');
 for(const [name,value] of [['Play','play'],['At water','0'],['Rising','1500'],['Fading','4500']])select.add(new Option(name,value));
 select.onchange=()=>{manual=select.value!=='play';for(const a of animations)if(manual){a.pause();a.currentTime=Number(select.value);}sync();};label.append(select);document.getElementById('tools').append(label);
};
window.OuroborosLoading48={animations,
driveLighting(ms,gains,scatter={7:0,8:0}){
 externalLightingClock=true;
 if(!manual)for(const animation of animations){animation.pause();animation.currentTime=ms%12000;}
 const brightness=(node,gain)=>{if(node)node.style.filter=`brightness(${gain})`;};
 brightness(lake.querySelector('.lake48-hand'),gains[2]);brightness(lake.querySelector('.lake48-water'),gains[3]);
 [...lake.querySelectorAll('.lake57-ripple:not(.lake59-trail)')].forEach((node,j)=>brightness(node,gains[4+j]));
 [...lake.querySelectorAll('.lake57-mist:not(.lake-r11-scatter)')].forEach((node,j)=>brightness(node,gains[7+j]));
 [...lake.querySelectorAll('.lake59-trail')].forEach((node,j)=>brightness(node,gains[10+j]));
 fogScatterLayers.forEach((node,j)=>node.style.opacity=String(scatter[7+j]));
},setTime(ms){manual=true;for(const a of animations){a.pause();a.currentTime=ms;}},play(){manual=false;sync();},border};drawTools();
})();
