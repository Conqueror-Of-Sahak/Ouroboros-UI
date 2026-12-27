/* Per-instance inventory fixtures for the offline preview. The game queries
   actual enchantments directly and the spell taught by the actual book. */
(()=>{
'use strict';
const NS='http://www.w3.org/2000/svg';
const metals=[
 ['Common','#a7a9a6','#d6d8d2'],['Uncommon','#72ca67','#c1f6a3'],
 ['Rare','#59b4ed','#bbe6ff'],['Exquisite','#b18ae8','#e5c4ff'],['Gold','#e5b340','#ffe9a4']
];
const schools={
 Alteration:['#59b798','Oakflesh'],Conjuration:['#8773cd','Bound Sword'],Destruction:['#cb7952','Flames'],
 Illusion:['#5cb5c3','Clairvoyance'],Restoration:['#cead64','Healing']
};
const tomes={player:'Destruction',inigo:'Restoration',lucien:'Alteration',auri:'Illusion',serana:'Conjuration'};
const samples={
 player:{
  0:[[2,'+4 Stamina']],4:[[1,'1 fire damage on hit']],6:[[2,'+3 Stamina']],
  13:[[3,'+8 Light Armor'],[2,'3% lower Destruction cost'],[3,'+6 Stamina'],[3,'3% magic resistance']],
  14:[[3,'+6 Light Armor'],[2,'3% lower Destruction cost'],[2,'1% magic resistance']],
  35:[[2,'+5 Light Armor'],[2,'+3 Stamina']]
 },
 inigo:{4:[[2,'2 fire damage on hit']]},lucien:{14:[[1,'2% lower Destruction cost']]},
 auri:{9:[[2,'1% magic resistance']]},serana:{13:[[3,'+6 Light Armor'],[3,'4% lower Destruction cost']]},
 taliesin:{}
};
const cuts=[
 [],
 [[0,5,5,0,1]],
 [[0,6,3,6,0],[3,6,3,3,1],[3,3,6,3,0],[6,3,6,0,1]],
 [[0,6,4,2,1],[4,2,7,3,0],[7,3,3,7,1],[3,7,2,4,0],[2,4,6,0,1]],
 [[0,10,4,6,1],[4,6,3,3,0],[3,3,6,4,1],[6,4,10,0,0],[1,7,4,6,0],[4,6,6,4,1],[6,4,7,1,1],
  [1,1,3,1,1],[3,1,4,2,0],[4,2,3,3,1],[3,3,1,1,0]]
];
function info(owner,id){
 const affixes=samples[owner]?.[id]||[],score=affixes.reduce((n,row)=>n+row[0],0);
 const band=Math.min(4,Math.ceil(score/3)),school=id===17?tomes[owner]:null;
 return {band,score,affixes,metal:metals[band],school,title:school?'Spell Tome · '+schools[school][1]:null};
}
const style=document.createElement('style');
style.textContent=`
#screen [data-rarity] {isolation:isolate}
#screen #backpack :is(#boardInner,.side-cells65)>.bag-item:is(:hover,:focus-visible,.active,.held57){z-index:6!important}
#screen .loot-frame {position:absolute!important;inset:0!important;width:100%!important;height:100%!important;z-index:5!important;
 pointer-events:none!important;overflow:visible;display:block;filter:none!important;box-shadow:none!important}
#screen .loot-frame path {fill:none;stroke-linecap:butt;stroke-linejoin:bevel;vector-effect:non-scaling-stroke}
#screen .loot-frame .edge {stroke-width:1.15;opacity:.42}
#screen .loot-frame .facet {opacity:.34}
#screen .loot-frame .binding {stroke-width:1.15;opacity:.7}
#screen .loot-frame .focus-glow {stroke-width:6;opacity:0}
#screen .loot-frame .focus-cut {stroke-width:1.7;opacity:0}
#screen #backpack .bag-item[data-rarity=Common]>.loot-frame .edge {opacity:.18}
#screen #backpack .bag-item[data-rarity=Common]>.loot-frame .facet {opacity:.25}
#screen [data-rarity]:is(:hover,:focus-visible,.active,.held57)>.loot-frame .edge {stroke-width:1.15;opacity:.65}
#screen [data-rarity]:is(:hover,:focus-visible,.active,.held57)>.loot-frame :is(.focus-cut,.binding) {opacity:1}
#screen [data-rarity]:is(:hover,:focus-visible,.active,.held57)>.loot-frame .focus-glow {opacity:.24}
html #screen #menuWindow48 #scene-inventory #invCanvas[data-forged] #backpack :is(#boardInner,.side-cells65)>.bag-item[data-rarity],
html #screen #menuWindow48 #scene-inventory #invCanvas[data-forged] #equipment>.slot42[data-rarity]{outline:0!important;box-shadow:none!important}
html #screen #scene-inventory [data-rarity]>:is(.selection-outline,.selection48-border,.grid-selection34,.control47-frame,.square-focus,.focus-halo-r27){display:none!important}
#screen #backpack :is(#boardInner,.side-cells65)>.bag-item[data-rarity]{
 background:transparent!important;
 border:0!important;border-radius:0!important;margin:0!important;box-sizing:border-box}
#screen #backpack :is(#boardInner,.side-cells65)>.bag-item[data-rarity=Common]{background:transparent!important}
#screen #backpack :is(#boardInner,.side-cells65)>.bag-item[data-rarity]:is(:hover,:focus-visible,.active,.held57){
 background:linear-gradient(145deg,#1884b514,#1884b500)!important}
#screen #equipment .slot42 .loot-frame .edge{opacity:.72;stroke-width:.95}
#screen #equipment .slot42 .loot-frame .facet{opacity:.8}
#screen #inventoryInspect57 .loot-details {display:block;margin-top:4px;font:13px/1.24 Georgia,serif;color:#d8d3c6}
`;document.head.append(style);
const state=new WeakMap(),visible=new Set();
const svgNode=(name)=>document.createElementNS(NS,name);
function svgPath(svg,commands,klass,color){
 const path=svgNode('path');path.setAttribute('d',commands.join(' '));path.setAttribute('class',klass);
 path.setAttribute('stroke',color);svg.append(path);
}
function render(el){
 const item=state.get(el);if(!item||!el.isConnected)return;
 const r=el.getBoundingClientRect(),w=r.width,h=r.height;
 if(Math.min(w,h)<8)return;
 const {meta,svg}=item,key=[w.toFixed(2),h.toFixed(2),meta.band,meta.school].join('/');
 if(item.key===key)return;item.key=key;
 svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.replaceChildren();
 // Grid tiles meet at the cell boundary. Only the stroke's half-width is
 // inset, so the outline is contained without adding a black gutter.
 const unit=Math.min(w,h),gap=el.classList.contains('bag-item')?1.15/2:Math.min(2.5,unit*.15),cell=el.classList.contains('bag-item')?
     Math.min(w/Number(el.dataset.w||1),h/Number(el.dataset.h||1)):unit;
 const size=Math.min(12,cell*.34),base=[],bevel=[],active=[];
 const xy=(x,y)=>x.toFixed(2)+' '+y.toFixed(2);
 const seg=(a,x,y,u,v)=>a.push('M'+xy(x,y)+'L'+xy(u,v));
 const rectangle=g=>'M'+xy(g,g)+'H'+(w-g)+'V'+(h-g)+'H'+g+'Z';
 base.push(rectangle(gap));
 for(const dx of [1,-1])for(const dy of [1,-1]){
  const cx=dx===1?gap:w-gap,cy=dy===1?gap:h-gap;
  const cut=(into,x,y,u,v)=>seg(into,cx+dx*x*size/10,cy+dy*y*size/10,cx+dx*u*size/10,cy+dy*v*size/10);
  cut(bevel,0,0,5,0);cut(bevel,0,0,0,3);
  for(const [x,y,u,v,light] of cuts[meta.band])cut(light?bevel:base,x,y,u,v);
  if(!el.classList.contains('bag-item')){cut(active,7,2,10,2);cut(active,2,7,2,10);}
 }
 // The school colours the actual outer rim; a second inset rectangle crossed
 // the book artwork and looked like a stray selection box.
 svgPath(svg,base,meta.school?'edge binding':'edge',meta.school?schools[meta.school][0]:meta.metal[1]);
 svgPath(svg,bevel,'edge facet',meta.metal[2]);
 active.push(rectangle(el.classList.contains('bag-item')?1.4:gap+2.5));
 svgPath(svg,active,'focus-glow','#168cd8');svgPath(svg,active,'focus-cut','#9be9ff');
}
const resize=new ResizeObserver(entries=>{for(const entry of entries)render(entry.target);});
function fitVisible(){
 for(const el of visible){if(el.isConnected)render(el);else {resize.unobserve(el);visible.delete(el);}}
}
window.addEventListener('resize',()=>requestAnimationFrame(fitVisible));
window.addEventListener('ouroboros-route-changed',()=>requestAnimationFrame(fitVisible));
new ResizeObserver(fitVisible).observe(document.getElementById('viewport'));
function attach(el,owner,id){
 const previous=state.get(el);
 if(!Number.isInteger(id)){
  if(previous){previous.svg.remove();resize.unobserve(el);state.delete(el);visible.delete(el);}
  delete el.dataset.rarity;delete el.dataset.school;return;
 }
 const meta=info(owner,id),key=owner+'-'+id;
 if(previous?.identity!==key){
  const svg=previous?.svg||svgNode('svg');
  svg.setAttribute('class','loot-frame');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  svg.setAttribute('preserveAspectRatio','none');
  state.set(el,{svg,meta,identity:key,key:''});
  el.dataset.rarity=meta.metal[0];el.style.setProperty('--rarity-metal',meta.metal[1]);if(meta.school)el.dataset.school=meta.school;else delete el.dataset.school;
  visible.add(el);resize.observe(el);
 }
 const current=state.get(el);if(current.svg.parentNode!==el)el.append(current.svg);
 if(previous?.identity!==key||!current.key)render(el);
 // A board rebuild detaches the old tiles, including their observers.
 if(visible.size>110)fitVisible();
}
window.OuroborosLootFrames={attach,info,fitVisible};
})();
