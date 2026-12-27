/* R86: wider forged Celtic compass frame with fully transparent center window across Silver & Crimson. */
(()=>{'use strict';
const root=document.getElementById('hudNativeCompass'),ink=document.getElementById('previewCompassInk'),frame=document.getElementById('previewCompassCoordinateFrame');
if(!root||!ink||!frame)return;
const source=(typeof DATA!=='undefined'&&DATA.hud&&DATA.hud.assets&&DATA.hud.assets['hud-compass-frame-r86.png'])||'../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/hud-compass-frame-r86.png?v=123';
const url=new URL(source,document.baseURI).href;
// R92: 15% smaller overall compass (1.05 * 0.85 = 0.8925) with 40% slimmer top & bottom silver rails.
frame.setAttribute('transform','translate(958.9125 30) scale(0.8925)');
const labels=frame.querySelector('g[font-size]');
if(labels){
 labels.setAttribute('font-size','15');
 const texts=labels.querySelectorAll('text');
 if(texts.length>=3){texts[0].setAttribute('x','-168');texts[1].setAttribute('x','.725');texts[2].setAttribute('x','168');}
}
const markers=frame.querySelector('path[fill="#cbb8af"]');
if(markers)markers.setAttribute('d','M-94 21 L-89 16 L-84 21 L-89 26 Z M106 26 L111 18 L116 26 Z');
// Inner metal slot on 1016x161 spans 809px horizontally; widen horizontal span while preserving sleek vertical height.
const scaleX=458.0/809.0,scaleY=362.75/809.0;
const w=1016.0*scaleX,h=161.0*scaleY,x=0.725-w*0.5,y=22.0-81.0*scaleY;
Array.prototype.slice.call(frame.children).forEach(el=>{
 if(el.tagName&&el.tagName.toLowerCase()==='path'&&String(el.getAttribute('d')||'').indexOf('M-173')===0)el.style.display='none';
});
const bevel=root.querySelector('#previewCompassPaths');if(bevel)bevel.remove();
const oldBg=frame.querySelector('#hudCompassSlotBg');if(oldBg)oldBg.remove();
ink.innerHTML=`<image id="compassFrameArtR86" data-native-asset="Ouroboros/compass_frame_r86.swf" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" href="${url}" preserveAspectRatio="none" style="filter:drop-shadow(0 3px 6px rgba(0,0,0,.78))"/>`;
root.dataset.materialSource='r86-celtic-compass-frame';
const style=document.createElement('style');
style.textContent='#screen #hudNativeCompass text{font-family:OuroborosReferenceSerif,Georgia,serif!important;font-weight:400!important;letter-spacing:0!important}';
document.head.append(style);
})();
