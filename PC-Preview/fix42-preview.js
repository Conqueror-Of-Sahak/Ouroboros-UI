(function(){
'use strict';
const css=document.createElement('style');css.textContent=`
#scene-inventory .side-stats{width:342px;height:772px;overflow:visible}
.stats42{position:absolute;inset:0;font-family:OuroborosPreview,Georgia,serif;line-height:1.1;color:white;overflow:hidden}
.stats42 *{box-sizing:border-box}.stats42 .t{position:absolute;white-space:nowrap;line-height:1;font-size:15px}
.stats42 .center{text-align:center}.stats42 .right{text-align:right}
.stats42 .rule42{position:absolute;left:5px;width:332px;height:5px;background:var(--divider-vine) center/100% 5px no-repeat}
.stats42 .portrait42{position:absolute;left:12px;top:38px;width:117px;height:110px;background:#080b0e;border:7px solid transparent;border-image:var(--frame) 120 stretch;overflow:hidden}
.stats42 .portrait42 .face{position:absolute;inset:0;background-size:427px 640px;background-position:-76px -36px}
.stats42 .ic{position:absolute;object-fit:contain}
.stats42 .bar42{position:absolute;background:#050709;border:1px solid #697174aa;border-radius:999px;overflow:visible}
.stats42 .bar42>i{position:absolute;inset:-.4px auto -.4px -.4px;width:75%;border-radius:999px;background:var(--color);box-shadow:inset 0 1px #f8fffda0,inset 0 -2px #0008;overflow:hidden}
.stats42 .bar42:before,.stats42 .bar42:after{content:'';position:absolute;z-index:2;top:-3px;height:calc(100% + 6px);width:8px;background:var(--cap42) center/100% 100% no-repeat}
.stats42 .bar42:before{left:-3px}.stats42 .bar42:after{right:-3px}
.stats42 .arch42{position:absolute;pointer-events:none}
#scene-inventory #equipment{display:block!important;position:absolute;left:12px;top:504px;width:318px;height:262px;padding:0;margin:0;overflow:visible;transform:none}
#equipment .slot42{position:absolute;padding:0;border:0;background:none;box-shadow:none;border-radius:0;isolation:isolate}
#equipment .square42{position:absolute;isolation:isolate}
#equipment .square42>svg{position:absolute;inset:0;z-index:2;pointer-events:none;filter:brightness(.8)}
#equipment .equipment-symbol-r31{position:absolute;inset:7%;overflow:hidden;pointer-events:none}
#equipment .equipment-symbol-r31>img{position:absolute;max-width:none;max-height:none;opacity:.82;pointer-events:none}
#equipment .loadouts42{position:absolute;left:0;right:0;top:0;height:28px;display:flex;gap:5px;font-size:18px}
#equipment .loadouts42 button,#equipment .more42{padding:1px 7px;font-size:18px;line-height:24px;background:#171318bd;border-color:#70626777}
#equipment .more42{position:absolute;left:294px;top:236px}
.stats42 .sample-placeholder{color:#777;text-align:center;margin:35px 0;font:13px Georgia}
`;document.head.append(css);
const side=document.querySelector('.side-stats'),stats=document.querySelector('.stat-content');stats.className='stats42';stats.innerHTML='';
side.style.setProperty('--cap42','url("'+asset('ouroboros_endcap_v042.png')+'")');
function put(html){stats.insertAdjacentHTML('beforeend',html);}
const textLayout31={"14:161":[14,160,134,21],"106:162":[14,183,34,17],"42:460":[202,161,46,18],"252:460":[253,161,75,20],"12:284":[12,288,318,24],"20:369":[20,381,148,20],"176:369":[176,381,146,20],"90:457":[12,478,318,24],"167:40":[167,40,103,22],"278:40":[272,40,56,28],"15:243":[15,231,100,20],"16:258":[16,251,98,28],"40:391":[42,405,220,22],"267:391":[267,405,55,24],"167:76":[167,76,103,22],"278:76":[272,76,56,28],"121:243":[121,231,100,20],"122:258":[122,251,98,28],"40:412":[42,428,220,22],"267:412":[267,428,55,24],"167:112":[167,112,103,22],"278:112":[272,112,56,28],"227:243":[227,231,100,20],"228:258":[228,251,98,28],"40:433":[42,451,220,22],"267:433":[267,451,55,24],"16:343":[16.0,348,71,24],"95.5:343":[95.5,348,71,24],"175:343":[175.0,348,71,24],"254.5:343":[254.5,348,71,24]};
function text(x,y,w,t,size=15,align='',id=''){const anchor=x+':'+y;[x,y,w,size]=textLayout31[anchor]||[x,y,w,size];put(`<span ${id?'id="'+id+'"':''} data-stat-anchor42="${anchor}" class="t ${align}" style="left:${x}px;top:${y}px;width:${w}px;font-size:${size}px">${t}</span>`);}
function icon(n,x,y,w,h){put(`<img class="ic" alt="" src="${asset('ouroboros_icon_'+n+'_v042.png')}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">`);}
function rail(y){put(`<i class="rule42" style="top:${y-2.5}px"></i>`);}
function bar(x,y,w,h,color,id=''){put(`<span class="bar42" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;--color:${color}"><i ${id?'id="'+id+'"':''}></i></span>`);}
function arch(w,h){return OuroborosFitted52.arch(w,h);}

function atArch(x,y,w,h){put(`<span style="position:absolute;left:${x}px;top:${y}px">${arch(w,h)}</span>`);}
// The same straight corner/rail assembly as native RasterEquipmentSlot.
// Only the frame changes; each original slot reservation and center survives.
function squareFrame(w){
 const cap=Math.min(12,w*.23,w/8,w/5),top=cap*152/126,bottom=cap*120/126,rail=Math.max(1,Math.min(cap*.3032258,9));
 const part=(name,x,y,ww,hh,sw,sh,iw,ih)=>`<svg x="${x}" y="${y}" width="${ww}" height="${hh}" viewBox="0 0 ${sw} ${sh}" preserveAspectRatio="none"><image href="${asset(name)}" width="${iw}" height="${ih}"/></svg>`;
 let out=`<rect x="3" y="3" width="${w-6}" height="${w-6}" fill="#030708" fill-opacity=".23"/><image href="${asset('ouroboros_socket_vignette.png')}" x="3" y="3" width="${w-6}" height="${w-6}"/>`;
 for(const right of [false,true]){
  let edge=part('ouroboros_housing_cap_top_v035.png',0,0,cap,top,126,152,126,152)+part('ouroboros_housing_cap_bottom_v035.png',0,w-bottom,cap,bottom,126,120,126,120);
  const step=cap*351/126;for(let y=top;y<w-bottom-.001;y+=step){const n=Math.min(step,w-bottom-y);edge+=part('ouroboros_housing_side_v035.png',0,y,cap,n,126,351*n/step,126,351);}
  out+=`<g transform="${right?`translate(${w} 0) scale(-1 1)`:'translate(0 0)'}">${edge}</g>`;
 }
 const start=cap*.82,end=w-cap*.82,step=rail*814/52;
 for(const y of [rail*.15,w-rail*1.15])for(let x=start;x<end-.001;x+=step){const n=Math.min(step,end-x);out+=part('ouroboros_housing_rail_v035.png',x,y,n,rail,814*n/step,52,814,52);}
 return `<svg width="${w}" height="${w}" viewBox="0 0 ${w} ${w}" aria-hidden="true">${out}</svg>`;
}
text(12,2,318,'DOVAHKIIN',32.2,'center');rail(31);
put('<div class="portrait42"><div class="face" style="background-image:url('+asset('fix42_portrait_sample.png')+')"></div></div>');
['health','magicka','stamina'].forEach((n,i)=>{const y=40+36*i;icon(n,141,y+2,21,24);text(167,y,103,n.toUpperCase(),13);text(278,y,50,['200','100','100'][i],17,'right',i===2?'invStamina':'');bar(166,y+25,161,10,['#ad222d','#2771b5','#338d4c'][i]);});
rail(153);text(14,161,88,'LEVEL 1',16,'','invLevel');text(106,162,30,'EXP',12);bar(54,187,274,11,'#b1d4ea','inventoryProgress');
['armor','damage','carry'].forEach((n,i)=>{atArch(12+106*i,199,106,86);icon(n,54+106*i,210,21,21);text(15+106*i,243,100,['ARMOR','DAMAGE','CARRY SLOTS'][i],11,'center');text(16+106*i,258,98,['147','32',''][i],15,'center',i===2?'carrySlots42':'');});
text(12,284,318,'RESISTANCES',21,'center');
['fire','frost','shock','magic'].forEach((n,i)=>{const x=12+79.5*i;atArch(x,318,79.5,58);icon(n,x+29.75,329,20,20);text(x+4,343,71,['0%','50%','0%','0%'][i],13,'center');});
text(20,369,148,'Poison 0%',12);text(176,369,146,'Disease 0%',12,'right');
['health','magicka','stamina'].forEach((n,i)=>{const y=391+21*i;icon(n,17,405+23*i,19,21);text(40,y,222,n[0].toUpperCase()+n.slice(1)+' regeneration',13);text(267,y,55,['0.7%','3.0%','5.0%'][i],13,'right');});
rail(476);text(42,460,48,'Gold',12);text(252,460,71,'2,864',12,'right');text(90,457,165,'EQUIPMENT',19.6,'center');rail(503);
const eq=document.getElementById('equipment');eq.innerHTML='<div class="loadouts42"><button>1</button><button>2</button><button title="Sample loadout control">+</button></div>';
const pictures={ammo:'ammo',necklace:'amulet',head:'head',ringR:'ring',weapon:'weapon',body:'body',shieldL:'shield',gaunt:'gaunt',boots:'boots',cape:'cape'};
DATA.stats42Slots.forEach(s=>{const [x,y,w,h]=s.box,d=Math.min(w,h),b=document.createElement('button');b.className='slot42';b.dataset.kind=s.id;b.setAttribute('aria-label','Empty '+s.icon+' equipment slot');b.title='Empty '+s.icon+' slot';b.style.cssText=`left:${x}px;top:${y+30}px;width:${w}px;height:${h}px`;b.innerHTML=`<span class="square42" style="left:${(w-d)/2}px;top:${(h-d)/2}px;width:${d}px;height:${d}px">${squareFrame(d)}<span class="equipment-symbol-r31"><img alt="" data-empty-slot="${s.id}" src="${s.id==='ammo'?asset('r60/quiver.png'):asset(s.id==='cape'||s.id==='pauldron'?'ouroboros_'+s.id+'_r45.png':'ouroboros_empty_'+pictures[s.id]+'.png')}"></span></span>`;b.onclick=()=>notify('Sample '+s.id+' slot. The game keeps the existing equip and tooltip actions.');eq.append(b);});
const more=document.createElement('button');more.className='more42';more.textContent='+';more.setAttribute('aria-label','Other equipment');more.onclick=()=>notify('Other equipment retains circlet, earrings, ammo and accessory slots in the native menu.');eq.append(more);
const originalTools=drawTools;drawTools=function(){originalTools();if(current==='hud')toolsButton('Test camera slosh',()=>{hudPacket.liquidMotion={x:1,y:.35};sendHUD();setTimeout(()=>{hudPacket.liquidMotion={x:0,y:0};sendHUD();},180);});
 if(current==='inventory'){
  toolsButton('Sample carry potion: +5 slots',()=>{window.ouroborosCarry42Points=50;renderGrid();notify('Sample potion: Unlocks 5 inventory slots for 300 seconds. Use Expire to simulate its end.');});
  toolsButton('Expire carry bonus',()=>{window.ouroborosCarry42Points=0;renderGrid();notify('Sample potion expired. Permanent stamina slots remain.');});
 }
};
const oldGrid=renderGrid;renderGrid=function(){oldGrid();$('invLevel').textContent='LEVEL '+(investments+1);$('invStamina').textContent=String(previewStamina());
 const used=[...document.querySelectorAll('#boardInner .bag-item')].reduce((n,e)=>n+Number(e.dataset.w)*Number(e.dataset.h),0);
 const total=unlockedBackpackSlots();
 $('carrySlots42').textContent=used+' / '+total;
};renderGrid();drawTools();
previewFidelity.inventory='Native layout simulation · Production housing art · Sample portrait/items · In-game capture not run';updateFidelityNote();
window.OuroborosFix42Preview={slots:DATA.stats42Slots};
})();
