/* Fix 50: the same two timelines and quantized alpha as the compiled SWF. */
(()=>{'use strict';
const scene=document.getElementById('scene-main');
const layers=DATA.previewBuild.main_mist_layers;
const style=document.createElement('style');
style.textContent=`#scene-main{background:#000;overflow:hidden}
#scene-main .mainArt{pointer-events:none;z-index:0}
#scene-main .main-actions{z-index:2}
#scene-main #mainLoad{z-index:3}
.main50-mist{position:absolute;height:auto;max-width:none;pointer-events:none;user-select:none;transform-origin:center;z-index:1}`;
document.head.append(style);
const animations=[];let externalLighting=false;
for(const layer of layers){
 const image=document.createElement('img');image.className='main50-mist';
 image.src=asset('ouroboros_main_mist_v049.png');image.alt='';image.setAttribute('aria-hidden','true');
 image.style.left=`${(1280-layer.width)/2}px`;image.style.top=`${layer.top}px`;image.style.width=`${layer.width}px`;
 scene.insertBefore(image,document.getElementById('mainArt'));
 const frames=layer.seconds*30,keys=[];
 for(let i=0;i<=frames;i++){
  const phase=2*Math.PI*(i/frames+layer.phase);
  const x=Math.round(layer.direction*layer.travel*Math.sin(phase)*20)/20;
  const y=Math.round(layer.lift*Math.sin(2*phase)*20)/20;
  const opacity=Math.round((layer.opacity+layer.pulse*Math.sin(phase+Math.PI/3))*256)/256;
  keys.push({offset:i/frames,transform:`translate(${x}px,${y}px) scaleX(${layer.mirror?-1:1})`,opacity});
 }
 animations.push(image.animate(keys,{duration:layer.seconds*1000,iterations:Infinity}));
}
const art=document.getElementById('mainArt');art.setAttribute('role','img');
art.setAttribute('aria-label','Skyrim dragon emblem above the save list on dark etched stone');
function sync(){for(const animation of animations)!externalLighting&&current==='main'&&!document.hidden?animation.play():animation.pause();}
new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',sync);sync();
window.OuroborosMain50={animations,setExternalLighting(active){externalLighting=!!active;sync();},setTime(ms){for(const animation of animations){animation.pause();animation.currentTime=ms;}},play:sync,inscription:DATA.previewBuild.main_inscription_translation};
})();
