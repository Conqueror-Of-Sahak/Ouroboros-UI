/* R40: reflected-water bands, leather response and coupled metal reflections.
   The legacy API name preserves preview integrations. No transition ownership. */
(()=>{'use strict';
const colours={crimson:[168,16,28],silver:[239,243,249],ultraSilver:[238,247,255]},specular={crimson:[224,52,66],silver:[245,248,251],ultraSilver:[232,245,255]};
const sources=[
 '../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/diffuse-0.png',
 '../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/diffuse-1.png',
 '../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/diffuse-2.png',
 '../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/diffuse-3.png'
],highlightSources=[
 '../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/specular-0.png',
 '../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/specular-1.png',
 '../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/specular-2.png',
 '../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/specular-3.png'
];
const materialURLs={
 main70:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r70-water/main.png?v=113',
 intro70:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r70-water/intro.png',
 level70:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r70-water/level.png',
 location70:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r70-water/location.png',
 upperBook:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r51/upper-response.png',
 responseMain:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r70-water/main-response.png?v=113',
 responseIntro:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r70-water/intro-response.png',
 responseSilverLoading:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r58/loading-response.png',
 responseLoading:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r40/loading-response.png',
 loading:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r39/loading-relief.png',
 main:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r39/main-relief.png',
 intro:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r39/intro-relief.png',
 button:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/caustics-r39/button-relief.png'
};
function load(src){const im=new Image();im.onload=()=>sync();im.src=src;return im}
const textures=sources.map(load),highlightTextures=highlightSources.map(load),materials=Object.fromEntries(Object.entries(materialURLs).map(([k,v])=>[k,load(v)]));
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const surface=canvas(512,288),buffer=surface.getContext('2d'),illumination=canvas(512,288),light=illumination.getContext('2d'),projection=canvas(1280,720),project=projection.getContext('2d');let bufferKey='';
function ready(){return [...textures,...highlightTextures,...Object.values(materials)].every(im=>im.complete&&im.naturalWidth>0)}
function frame(ctx,index,alpha,sequence){const local=index%24;ctx.globalAlpha=alpha;ctx.drawImage(sequence[Math.floor(index/24)],local%4*512,Math.floor(local/4)*288,512,288,0,0,512,288)}
function field(ms,edition){const phase=((ms%20000)+20000)%20000/20000*96,first=Math.floor(phase),blend=phase-first,key=edition+':'+phase.toFixed(4);
 if(key===bufferKey)return;bufferKey=key;
 for(const[ctx,sequence]of [[light,textures],[buffer,highlightTextures]]){ctx.clearRect(0,0,512,288);ctx.globalCompositeOperation='source-over';frame(ctx,first,1-blend,sequence);ctx.globalCompositeOperation='lighter';frame(ctx,(first+1)%96,blend,sequence);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-in';ctx.fillStyle=`rgb(${colours[edition]||colours.ultraSilver})`;ctx.fillRect(0,0,512,288);ctx.globalCompositeOperation='source-over';}
}
const upper=canvas(1280,720),upperCtx=upper.getContext('2d');
function draw(ctx,w,h,ms,edition='ultraSilver',strength=1,kind='Loading'){ctx.clearRect(0,0,w,h);if(!ready())return;field(ms,edition);
 project.clearRect(0,0,1280,720);project.globalCompositeOperation='source-over';project.drawImage(illumination,0,0,1280,720);
 if(kind!=='Loading'){
  upperCtx.globalCompositeOperation='source-over';upperCtx.clearRect(0,0,1280,720);
  upperCtx.save();upperCtx.translate(0,720);upperCtx.scale(1,-1);upperCtx.drawImage(illumination,0,0,1280,720);upperCtx.restore();
  upperCtx.globalCompositeOperation='destination-in';upperCtx.drawImage(materials.upperBook,0,0,1280,720);
  project.globalCompositeOperation='screen';project.drawImage(upper,0,0);
 }
 project.globalCompositeOperation='destination-in';const im=kind==='Loading'&&edition==='ultraSilver'?materials.responseSilverLoading:materials['response'+kind];project.drawImage(im,0,0,1280,720);project.globalCompositeOperation='lighter';project.drawImage(projection,0,0);project.globalCompositeOperation='source-over';
 ctx.save();ctx.globalAlpha=.95*strength;ctx.drawImage(projection,0,0,w,h);ctx.restore();
}
let records=[],raf=0,last=-1,elapsed=0,previous=0,paused=false;const gleams=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
function add(owner,options={}){if(!owner||!['scene-main','scene-loading','titleReference35'].includes(owner.id))return;let rec=records.find(r=>r.owner===owner);if(rec)return rec.canvas;
 const c=canvas(1,1);c.className='water-caustics37';c.ariaHidden='true';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;';if(options.z!=null)c.style.zIndex=options.z;owner.append(c);rec={owner,canvas:c,context:c.getContext('2d'),strength:options.strength||1};records.push(rec);sync();return c;
}
function visible(r){if(r.owner.id==='scene-main'&&r.owner.hasAttribute('data-title-gated'))return false;return r.owner.isConnected&&r.owner.getClientRects().length&&getComputedStyle(r.owner).visibility!=='hidden';}
function maskFor(node,type,w,h,scale){const mask=canvas(w,h),x=mask.getContext('2d');
 if(type.endsWith('70')){x.drawImage(materials[type],0,0,w,h);return mask;}
 if(['main','intro'].includes(type)){x.drawImage(materials[type],0,0,w,h);return mask;}
 if(type==='button'){x.save();x.scale(w/143.1,h/35.8);for(const q of OuroborosReferenceArt37.pieces('prompt',143.1,35.8,.75))x.drawImage(OuroborosReferenceArt37.image(q.image),q.sx,q.sy,q.sw,q.sh,q.x,q.y,q.w,q.h);x.restore();return mask;}
 for(const q of OuroborosReferenceArt37.pieces(type,w,h,scale)){if(!(q.w>0&&q.h>0))continue;const source=OuroborosReferenceArt37.image?.(q.image)||materials.loading;x.save();if(q.flipY){x.translate(q.x,q.y+q.h);x.scale(1,-1);x.drawImage(source,q.sx,q.sy,q.sw,q.sh,0,0,q.w,q.h);}else x.drawImage(source,q.sx,q.sy,q.sw,q.sh,q.x,q.y,q.w,q.h);x.restore();}return mask;
}
function gleam(node,type,scene,edition,scale=.75){if(!node||node.closest('.load-caption')||node.dataset.frameless73==='true'||!node.getClientRects().length)return;if(!type.endsWith('70')&&!['main','intro'].includes(type)&&!OuroborosReferenceArt37.ready(type==='button'?'prompt':type,scale))return;let r=gleams.get(node);const w=type==='button'?800:Math.max(1,node.clientWidth),h=type==='button'?200:Math.max(1,node.clientHeight),key=[type,w,h,scale].join(':');
 if(!r){const c=canvas(w,h);c.className='caustic-metal39';c.ariaHidden='true';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;mix-blend-mode:screen;';if(type==='button'){c.classList.add('canopy-button-r14');c.style.cssText='pointer-events:none;z-index:3;mix-blend-mode:screen';}node.append(c);r={canvas:c,context:c.getContext('2d')};gleams.set(node,r);}
 // Live Location text updates replace its children; restore only the passive
 // glint canvas, whose Loading visibility is owned by the R42 frame phase.
 if(!r.canvas.isConnected)node.append(r.canvas);
 if(type==='main70'){r.canvas.style.setProperty('display','block','important');r.canvas.style.setProperty('visibility','visible','important');r.canvas.style.setProperty('clip-path','none','important');r.canvas.style.setProperty('z-index','4','important');}
 if(r.key!==key){r.key=key;r.canvas.width=w;r.canvas.height=h;r.mask=maskFor(node,type,w,h,scale)}
 const a=r.canvas.getBoundingClientRect(),b=scene.getBoundingClientRect(),x=r.context;if(!a.width||!b.width)return;
 x.clearRect(0,0,w,h);x.globalCompositeOperation='source-over';x.drawImage(surface,(b.left-a.left)/a.width*w,(b.top-a.top)/a.height*h,b.width/a.width*w,b.height/a.height*h);x.globalCompositeOperation='destination-in';x.drawImage(r.mask,0,0);x.globalCompositeOperation='source-in';x.fillStyle=`rgb(${specular[edition]||specular.ultraSilver})`;x.fillRect(0,0,w,h);x.globalCompositeOperation='lighter';x.save();x.filter='blur(2.4px)';x.globalAlpha=.85;x.drawImage(r.canvas,0,0);x.restore();x.globalCompositeOperation='source-over';
}
function metal(r,edition){const n=r.owner;
 if(document.documentElement.hasAttribute('data-concept62')){
  if(n.id==='titleReference35')gleam(n,'intro70',n,edition);
  else if(n.id==='scene-main')gleam(n,'main70',n,edition);
  else if(n.id==='scene-loading'){gleam(n.querySelector('.level-banner'),'level70',n,edition);gleam(n.querySelector('.location-banner'),'location70',n,edition);}
  return;
 }
 if(n.id==='titleReference35')gleam(n,'intro',n,edition);else if(n.id==='scene-loading'){
 gleam(n.querySelector('.loading-outer'),'loading',n,edition,.72);for(const q of n.querySelectorAll('.level-banner,.location-banner'))gleam(q,'banner',n,edition,.75);
 }else if(n.id==='scene-main'){gleam(n,'main',n,edition);for(const q of n.querySelectorAll('.main-actions button'))gleam(q,'button',n,edition);}}
function paint(force=false){const f=Math.floor(elapsed/50);if(!force&&last===f)return;last=f;const edition=document.documentElement.dataset.reviewEdition||'ultraSilver';
 for(const r of records){if(!visible(r))continue;const w=Math.max(1,Math.min(1280,r.owner.clientWidth)),h=Math.max(1,Math.round(w*r.owner.clientHeight/Math.max(1,r.owner.clientWidth)));if(r.canvas.width!==w||r.canvas.height!==h){r.canvas.width=w;r.canvas.height=h;}draw(r.context,w,h,elapsed,edition,r.strength,r.owner.id==='scene-main'?'Main':r.owner.id==='titleReference35'?'Intro':'Loading');if(ready())metal(r,edition);}
 for(const[n,g]of gleams)if(!n.isConnected||n.closest('.load-caption')||n.dataset.frameless73==='true'){g.canvas.remove();gleams.delete(n);}
}
function tick(now){raf=0;if(paused||document.hidden||!records.some(visible))return;elapsed+=previous?Math.min(80,now-previous):16;previous=now;paint();raf=requestAnimationFrame(tick);}
function sync(){records=records.filter(r=>r.owner.isConnected);if(paused||document.hidden||!records.some(visible)){if(raf){cancelAnimationFrame(raf);raf=0;previous=0;}return;}paint(true);if(!raf)raf=requestAnimationFrame(tick);}
const css=document.createElement('style');css.textContent='.water-caustics37{contain:strict;mix-blend-mode:screen}#scene-loading>.water-caustics37{clip-path:inset(10px round 14px)}#scene-main>.water-caustics37{clip-path:inset(20px round 20px)}#titleReference35>.water-caustics37{clip-path:inset(28px 44px round 24px)}.caustic-metal39{contain:strict}#titleRealFog35,.main50-mist,.dynamic-sunlight-r13{display:none!important}';document.head.append(css);
document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
new MutationObserver(rs=>{if(rs.some(r=>r.oldValue!==r.target.getAttribute(r.attributeName)))sync()}).observe(document.getElementById('screen'),{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden','data-title-gated']});
window.OuroborosCaustics37={add,draw,sync,pause(){paused=true;sync()},play(){paused=false;sync()},seek(ms){elapsed=Math.max(0,Number(ms)||0);paint(true)},state(){return {revision:'R40',kind:'water-caustics',textureReady:ready(),textureCache:ready()?1:0,method:'Directional reflected-water bands on a vertical receiver, with material response and coupled metal glints',globalLightFloor:0,maximumFootprintArea:.54,frames:96,loopSeconds:20,frame:Math.floor(elapsed%20000/20000*96),runtimeSimulation:false,edition:document.documentElement.dataset.reviewEdition,colour:colours[document.documentElement.dataset.reviewEdition]||colours.ultraSilver,elapsed,running:!!raf,surfaces:records.length,visible:records.filter(visible).length,metalSurfaces:gleams.size,ambientFog:false,backgroundExposureChanged:false}}};
})();
