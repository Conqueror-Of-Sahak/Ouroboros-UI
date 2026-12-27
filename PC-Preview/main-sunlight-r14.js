/* R37: static original relief buttons. Ambient lighting is owned by caustics. */
(()=>{'use strict';
if(typeof OuroborosMainButtonsConfigR14==='undefined')return;
const cfg=OuroborosMainButtonsConfigR14,imgs=new Map(),records=[];
function image(name){if(!imgs.has(name)){const im=new Image();im.onload=sync;im.src=asset(name);imgs.set(name,im)}return imgs.get(name)}
const style=document.createElement('style');style.textContent=`#scene-main .main50-mist{display:none!important}#scene-main .main-actions button.main-button-r14-ready>img,#scene-main .main-actions button.main-button-r14-ready>.surface47{visibility:hidden!important}#scene-main .main-actions button>.canopy-button-r14{position:absolute;left:50%;top:50%;width:143.1px;height:35.8px;margin-left:-71.55px;margin-top:-17.9px;pointer-events:none;z-index:2;transition:transform .22s cubic-bezier(.33,0,.67,1)}#scene-main:not([data-browsing60]):not([data-modal62]) .main-actions button:not(:disabled):is(:hover,:focus-visible,.active)>.canopy-button-r14{transform:scale(1.20)}`;document.head.append(style);
function sync(){for(const r of records){const b=cfg.buttons[r.index],label=image('ouroboros_main_button_'+b.key+'_pc.png');if(!label.naturalWidth)continue;
 const modern=window.OuroborosReferenceArt37?.ready('prompt'),frames=modern?[]:cfg.pieces.map(p=>image(p.asset));if(!modern&&frames.some(i=>!i.naturalWidth))continue;
 const d=modern?OuroborosReferenceArt37.density(r.canvas,b.width,b.height):800/b.width;r.canvas.width=Math.ceil(b.width*d);r.canvas.height=Math.ceil(b.height*d);
 const x=r.canvas.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,b.width,b.height);x.fillStyle='#08090b';x.fillRect(cfg.band,cfg.band,b.width-2*cfg.band,b.height-2*cfg.band);
 if(modern){for(const q of OuroborosReferenceArt37.pieces('prompt',b.width,b.height,.75))x.drawImage(OuroborosReferenceArt37.image(q.image),q.sx,q.sy,q.sw,q.sh,q.x,q.y,q.w,q.h);r.canvas.dataset.frameRevision='R43';}
 else cfg.pieces.forEach((p,i)=>x.drawImage(frames[i],...p.src,...p.dst));
 const [u,v,w,h]=cfg.labelCrop;x.drawImage(label,u,v,w,h,(.5+(u/800-.5)*.86)*b.width,(.5+(v/200-.5)*.86)*b.height,w/800*b.width*.86,h/200*b.height*.86);r.node.classList.add('main-button-r14-ready');}}
for(const[index,node]of [...document.querySelectorAll('#scene-main .main-actions button:not([data-main=settings])')].entries()){const canvas=document.createElement('canvas');canvas.className='canopy-button-r14';canvas.width=800;canvas.height=200;canvas.ariaHidden='true';node.append(canvas);records.push({index,node,canvas});}
document.addEventListener('ouroboros-frame-art-ready43',sync);window.addEventListener('resize',()=>requestAnimationFrame(sync));new MutationObserver(()=>requestAnimationFrame(sync)).observe(document.getElementById('screen'),{attributes:true,attributeFilter:['style']});new MutationObserver(()=>requestAnimationFrame(sync)).observe(document.getElementById('scene-main'),{attributes:true,attributeFilter:['hidden']});
const api={ready:true,sync,pause(){},play(){},seek(){},get running(){return false},get elapsedMs(){return 0},get frameIndex(){return 0},state:()=>({ambient:'water-caustics-r37',running:false,retiredCanopy:true})};window.OuroborosSunlightR14=window.OuroborosSunlightR13=window.OuroborosSunlightR11=window.OuroborosSunlightR10=api;sync();
})();
