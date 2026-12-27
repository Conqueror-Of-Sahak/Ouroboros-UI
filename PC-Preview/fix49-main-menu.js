/* Same original Dragon_script geometry and 24-second mist trajectory as the SWF. */
(()=>{'use strict';
const scene=document.getElementById('scene-main');
const style=document.createElement('style');style.textContent=`
#scene-main{background:#000;overflow:hidden}
#scene-main .mainArt{pointer-events:none}
.main49-mist{position:absolute;left:-38px;top:310px;width:1356px;height:auto;max-width:none;opacity:${38/255};pointer-events:none;user-select:none}
`;document.head.append(style);
const image=document.createElement('img');image.className='main49-mist';image.src=asset('ouroboros_main_mist_v049.png');image.alt='';image.setAttribute('aria-hidden','true');scene.prepend(image);
document.getElementById('mainArt').setAttribute('role','img');
document.getElementById('mainArt').setAttribute('aria-label',DATA.previewBuild.main_inscription_english);
const keys=[];
for(let i=0;i<=720;i++){const t=i/720;keys.push({offset:t,transform:`translate(${18*Math.sin(2*Math.PI*t)}px,${3*Math.sin(4*Math.PI*t)}px)`});}
const animation=image.animate(keys,{duration:24000,iterations:Infinity});
function sync(){current==='main'&&!document.hidden?animation.play():animation.pause();}
new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:['hidden']});document.addEventListener('visibilitychange',sync);sync();
window.OuroborosMain49={animation,setTime(ms){animation.pause();animation.currentTime=ms;},play:sync,inscription:DATA.previewBuild.main_inscription_translation};
})();
