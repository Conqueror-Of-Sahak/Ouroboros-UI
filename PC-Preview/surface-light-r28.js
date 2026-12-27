/* Foreground metal catches the existing canopy. No backdrop/exposure writes. */
(()=>{'use strict';
const config=window.OuroborosSurfaceLightConfigR28;
const fields=config.fieldsHex.map(s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16)));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function sample(index,m,x,y){
 const dx=x-m[4],dy=y-m[5],det=m[0]*m[3]-m[1]*m[2];
 const px=clamp(((m[3]*dx-m[2]*dy)/det+1024)/32-.5,0,63),py=clamp(((-m[1]*dx+m[0]*dy)/det+704)/32-.5,0,43);
 const ix=Math.min(62,Math.floor(px)),iy=Math.min(42,Math.floor(py)),fx=px-ix,fy=py-iy,a=fields[index],at=iy*64+ix;
 return ((a[at]*(1-fx)+a[at+1]*fx)*(1-fy)+(a[at+64]*(1-fx)+a[at+65]*fx)*fy)/255;
}
function gain(light,ms,x,y){
 const row=light.state(ms),spec=light.spec;let sun=sample(0,row,x,y)*sample(1,row.subarray(6),x,y);
 for(let i=0;i<spec.leaves.length;i++){
  const o=spec.leafOffset+i*spec.leafStride,dx=x-row[o+4],dy=y-row[o+5],det=row[o]*row[o+3]-row[o+1]*row[o+2];
  const u=(row[o+3]*dx-row[o+2]*dy)/det,v=(-row[o+1]*dx+row[o]*dy)/det,d=Math.hypot(u,v)*2.55;
  if(d>=255)continue;let shadow=0;for(let j=1;j<spec.shadowStops.length;j++){const[a,av]=spec.shadowStops[j-1],[b,bv]=spec.shadowStops[j];if(d<=b){shadow=av+(bv-av)*(d-a)/(b-a);break}}
  sun*=1-.88*shadow;
 }
 const centre=1+.35*Math.exp(-(((x-640)/460)**2+((y-360)/280)**2));
 const glint=Math.max(0,Math.cos(4*2*Math.PI*(ms%12000)/12000+x*.013+y*.009))**8;
 sun=Math.sqrt(sun);
 return Math.min(1.65,.94+.08*(centre-1)/.35+.48*sun+.36*centre*sun*glint);
}
const selectors='#scene-main #mainLoad .hooked-frame-r25,#scene-loading .hooked-frame-r25';
let dirty=true,entries=[],last=-1;
function discover(){
 const screen=document.getElementById('screen'),origin=screen.getBoundingClientRect(),scale=origin.width/1280;
 entries=[...document.querySelectorAll(selectors)].filter(n=>!n.closest('.component-book64')&&n.getClientRects().length).map(node=>{
  const b=node.getBoundingClientRect();return {node,scene:node.closest('section[id^="scene-"]')?.id||node.closest('[id^="scene-"]')?.id,x:(b.left+b.width/2-origin.left)/scale,y:(b.top+b.height/2-origin.top)/scale};
 });dirty=false;
}
const ro=new ResizeObserver(()=>dirty=true);ro.observe(document.getElementById('screen'));
// One invalidation per DOM batch. No rescans or measurements in an unchanged frame.
new MutationObserver(()=>dirty=true).observe(document.getElementById('screen'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
window.OuroborosSurfaceLightR28={gain,refresh(){dirty=true;},paint(scene,ms,light){
 if(!['main','loading'].includes(scene))return;
 const frame=Math.floor(ms*15/1000);if(!dirty&&last===frame)return;
 last=frame;if(dirty)discover();
 for(const e of entries)if(e.scene==='scene-'+scene&&e.node.isConnected){const g=gain(light,ms,e.x,e.y);e.node.style.filter=`brightness(${g.toFixed(4)})`;e.node.dataset.sunGain28=g.toFixed(4);}
},state(){return{targets:entries.length,clockSeconds:12,backgroundChanged:false}}};
})();
