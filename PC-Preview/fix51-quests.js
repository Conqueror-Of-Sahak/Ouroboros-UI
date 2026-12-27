/* Fit the plain quest backing to the original ornament and title. */
(()=>{'use strict';
const style=document.createElement('style');style.id='fix51-quests';
style.textContent=`
.quest-heading:after,#scene-questart .quest-card:after{display:none}
.quest-heading:before,.quest-card:before{inset:0}
.quest-heading{height:var(--quest53-height,64px)}
.quest-heading:before{left:var(--quest53-inset,0px);right:var(--quest53-inset,0px)}
`;
document.head.append(style);
function fit(target){
 if(!target)return;
 let w=target.clientWidth,h=target.clientHeight;
 if(!(w>0&&h>0))return;
 if(target.classList.contains('quest-heading')){
  const img=target.querySelector('img'),title=target.querySelector('h2');
  const q=DATA.questEmblems.find(q=>img?.src.endsWith(asset('quest_'+q.label+'.svg')));
  if(q&&title){
   const b=q.bounds_twips,scale=Math.min(img.clientWidth/550,img.clientHeight/100);
   const range=document.createRange();range.selectNodeContents(title);
   const box=target.getBoundingClientRect(),text=range.getBoundingClientRect(),unit=box.width/target.clientWidth;
   const half=Math.max((Math.max(Math.abs(b[0]),Math.abs(b[1]))+14)/20*scale,text.width/(2*unit));
   w=Math.min(w,Math.ceil(half*2+24));
   h=Math.ceil(Math.max(64,((b[3]-b[2]+25)/20)*scale+24,text.height/unit+24));
   target.style.setProperty('--quest53-inset',Math.max(0,(target.clientWidth-w)/2)+'px');
   target.style.setProperty('--quest53-height',h+'px');
  }
 }
 const key=w+':'+h;
 if(target.__quest51Size!==key){
  target.__quest51Size=key;window.OuroborosComponentFit64?.refresh();
 }
}
const watched=new WeakSet(),resize=new ResizeObserver(entries=>{
 for(const {target} of entries)fit(target.classList.contains('quest-heading')||target.classList.contains('quest-card')?target:target.closest('.quest-heading'));
});
function scan(){
 for(const node of document.querySelectorAll('.quest-heading,.quest-card')){
  if(watched.has(node))continue;watched.add(node);
  resize.observe(node);
  if(node.classList.contains('quest-heading')){
   const img=node.querySelector('img'),title=node.querySelector('h2');
   if(img){resize.observe(img);img.addEventListener('load',()=>fit(node));}
   if(title)resize.observe(title);
  }
  fit(node);
 }
}
new MutationObserver(scan).observe(document.getElementById('screen'),{subtree:true,childList:true});scan();
document.fonts.ready.then(()=>document.querySelectorAll('.quest-heading,.quest-card').forEach(fit));
})();
