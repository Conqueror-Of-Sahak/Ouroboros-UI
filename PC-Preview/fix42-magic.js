/* Production geometry/materials; Skyrim supplies live NIFs, Dragon_script and records.
   Offline fixtures are explicitly labelled. No generated rune font is shipped. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=['SPELLS','POWERS','SHOUTS','EFFECTS'],keys=['spells','powers','shouts','effects'];
const state={tab:0,school:'ALL',search:'',page:0,selected:[0,0,0,0],favourites:new Set(),effectFilter:'ALL',description:0};
const spells=[
 {name:'Flames',school:'DESTRUCTION',rank:'Novice',cost:'14 / second',description:'A gout of fire that burns for 8 points per second. Targets on fire take extra damage.'},
 {name:'Frostbite',school:'DESTRUCTION',rank:'Novice',cost:'16 / second',description:'A blast of cold that does 8 points of damage per second to Health and Stamina.'},
 {name:'Healing',school:'RESTORATION',rank:'Novice',cost:'12 / second',description:'Heals the caster 10 points per second.'},
 {name:'Invisibility',school:'ILLUSION',rank:'Expert',cost:'285',description:'Caster is invisible for 30 seconds. Activating an object or attacking will break the spell.'},
 {name:'Oakflesh',school:'ALTERATION',rank:'Novice',cost:'103',description:'Improves the caster’s armor rating by 40 points for 60 seconds.'},
 {name:'Sparks',school:'DESTRUCTION',rank:'Novice',cost:'19 / second',description:'Lightning that does 8 points of shock damage to Health and Magicka per second.'},
 {name:'Bound Sword',school:'CONJURATION',rank:'Novice',cost:'93',description:'Creates a magic sword for 120 seconds. Sheathe it to dispel.'}
];
const powers=[{name:'Battle Cry',description:'Targets flee for 30 seconds.'},{name:'Voice of the Emperor',description:'Calms nearby people for 60 seconds.'}];
const shouts=[
 {name:'Become Ethereal',words:['Feim','Zii','Gron'],meanings:['Fade','Spirit','Bind'],recharge:[20,30,40],unlocked:2,description:'The Thu’um reaches out to the Void, changing your form to one that cannot harm, or be harmed.'},
 {name:'Fire Breath',words:['Yol','Toor','Shul'],meanings:['Fire','Inferno','Sun'],recharge:[30,50,100],unlocked:3,description:'Inhale air, exhale flame, and behold the Thu’um as inferno.'},
 {name:'Marked for Death',words:['Krii','Lun','Aus'],meanings:['Kill','Leech','Suffer'],recharge:[20,30,40],unlocked:3,description:"Speak, and let your Voice herald doom, as an opponent’s armor and lifeforce are weakened."},
 {name:'Slow Time',words:['Tiid','Klo','Ul'],meanings:['Time','Sand','Eternity'],recharge:[30,45,60],unlocked:1,description:'Shout at time, and command it to obey, as the world around you stands still.'},
 {name:'Unrelenting Force',words:['Fus','Ro','Dah'],meanings:['Force','Balance','Push'],recharge:[15,20,45],unlocked:3,description:'Your Voice is raw power, pushing aside anything—or anyone—who stands in your path.'},
 {name:'Whirlwind Sprint',words:['Wuld','Nah','Kest'],meanings:['Whirlwind','Fury','Tempest'],recharge:[20,25,35],unlocked:1,description:'The Thu’um rushes forward, carrying you in its wake with the speed of a tempest.'}
];
const effects=[{name:'Resist Frost',source:'Nord Blood',remaining:'Permanent',strength:'50%',passive:true,description:'Your Nord blood gives you 50% resistance to frost.'},{name:'The Warrior Stone',source:'Standing Stone',remaining:'Permanent',strength:'20%',passive:true,description:'Combat skills increase 20% faster.'},{name:'Fortify Health',source:'Potion of Health',remaining:'00:45',strength:'20 points',passive:false,description:'Health is increased by 20 points.'}];
effects.push({name:'Carry Slots',source:'Potion of Strength',remaining:'05:00',strength:'',passive:false,description:'Unlocks 5 inventory slots for 300 seconds.'});
const all=[spells,powers,shouts,effects];
const style=document.createElement('style');style.id='fix42-magic-style';style.textContent=`
#scene-inventory #tabLeft{left:480.5px!important}#scene-inventory #tabRight{left:1332.5px!important}
#scene-inventory #invCanvas #inventoryTabs{left:540.5px!important;width:784px!important;gap:0!important}#scene-inventory #invCanvas #inventoryTabs>button{width:196px!important;height:48px!important;flex:0 0 196px!important}
#nativePage{left:0!important;top:0!important;width:1865px!important;height:928px!important;padding:0!important;background:none!important;border:0!important;overflow:visible!important;box-shadow:none!important}#nativePage:before,#nativePage:after{display:none!important}
.magic42-tabs{position:absolute;top:88px;left:587.3px;width:690.4px;display:flex;gap:8px;height:40.8px}.magic42-tabs button{width:166.6px!important;height:40.8px!important;min-width:0!important;flex:0 0 166.6px!important;border:0!important;padding:0!important}
.magic42-trigger{position:absolute;top:92px;width:44px;height:32px;padding:0!important;border:0!important;border-radius:0!important;background:var(--magic42-plate) center/100% 100%!important;font:16px 'SkyrimPreview',sans-serif!important}
.magic42-panel{position:absolute;color:#f4f3f2;isolation:isolate}.magic42-surface{position:absolute;inset:var(--magic-fill-inset,13.7310625px);z-index:-2;opacity:1;background-color:#09090b;background-repeat:no-repeat;background-size:cover}.magic42-frame{position:absolute;inset:0;pointer-events:none;z-index:3}
.magic42-panel h2,.magic42-panel p{margin:0}.magic42-title{position:absolute;top:26px;left:56px;right:56px;font-size:25px;font-weight:400;line-height:1.25}.magic42-search{position:absolute;left:56px;top:75px;width:calc(100% - 112px);height:32px;font:17px 'SkyrimPreview',sans-serif;background:#090b0caa;color:#eee;border:1px solid #6b656d;padding:4px 10px}
.magic42-filters{position:absolute;left:56px;right:56px;top:121px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px 4px}.magic42-filters button{height:32px;font-size:14px;padding:0 7px;border:0;background:var(--magic42-plate) center/100% 100%;border-radius:0;white-space:nowrap;color:#ccc}.magic42-filters button[aria-pressed=true]{color:white;background-color:#8882}
.magic42-count{position:absolute;top:214px;left:56px;color:#bcb9bf;font-size:14px}.magic42-rule{position:absolute;left:56px;right:56px;height:3px;background:var(--magic42-rail) center/100% 3px no-repeat}
.magic42-rows{position:absolute;left:52px;right:52px;top:263px;display:grid;gap:7px}.magic42-row{height:65px;position:relative;text-align:left;border:0;border-radius:0;background:transparent;padding:8px 16px;color:#f4f3f2;line-height:1.15}.magic42-row:hover{background:#96929b17}.magic42-row[aria-selected=true]{background:#aaa5b62c;box-shadow:inset 0 0 0 1px #ada8af5c}.magic42-row strong{font-size:22px;font-weight:400;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:95%}.magic42-row small{display:block;margin-top:6px;font-size:12px;color:#b8b5bc}.magic42-row .fav{position:absolute;right:15px;top:20px;font-size:19px}
.magic42-pager{position:absolute;bottom:23px;left:56px;right:56px;height:32px;display:flex;align-items:center;justify-content:space-between;font-size:16px;color:#bbb}.magic42-pager button{width:50px;height:32px;padding:0;background:var(--magic42-plate) center/100% 100%;border:0;border-radius:0}
.magic42-arch{position:absolute;left:779px;top:218px;width:280px;height:470px}.magic42-arch svg{position:absolute;inset:0;pointer-events:none}.magic42-arch .offline-model{position:absolute;left:34px;right:34px;top:46%;color:#b5afb9;text-align:center;font-size:18px;line-height:1.5}.magic42-arch .preview-label{position:absolute;top:498px;width:100%;text-align:center;letter-spacing:2px;font-size:17px;color:#bbb}
.magic42-info .magic42-title{left:56px;right:56px;top:30px;font-size:30px;line-height:1.3}.magic42-school{position:absolute;left:56px;top:111px;font-size:15px;color:#bab5bc}.magic42-rank{position:absolute;left:56px;top:148px;font-size:25px}.magic42-cost{position:absolute;left:260px;right:56px;top:148px;font-size:23px;text-align:right}.magic42-prose{position:absolute;left:56px;right:56px;top:200px;font-size:19px;line-height:1.4;white-space:pre-wrap}.magic42-prose-pages{position:absolute;left:56px;right:56px;top:440px;display:flex;justify-content:space-between;font-size:14px}.magic42-prose-pages button{font-size:13px;padding:3px 10px}
.magic42-actions{position:absolute;left:56px;right:56px;bottom:30px;display:grid;gap:17px}.magic42-actions>button{height:36px}.magic42-actions button{border:0;border-radius:0;background:var(--magic42-plate) center/100% 100%;font-size:16px;padding:0 10px}.magic42-equip{display:flex;gap:12px}.magic42-equip button{height:39px;flex:1}
.magic42-words{position:absolute;left:56px;right:56px;top:103px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center}.magic42-word{min-width:0}.magic42-word .dragon-original{height:78px;display:grid;place-items:center;font-size:14px;color:#969199;line-height:1.3;white-space:pre-line}.magic42-word .translation{font-size:21px;margin-top:14px}.magic42-word .word-state{font-size:11px;color:#b8b3bd;margin-top:7px}.magic42-word.locked{opacity:.53}.magic42-unlocked{position:absolute;left:56px;top:273px;font-size:14px;color:#bbb}.magic42-recharge{position:absolute;left:56px;bottom:157px;font-size:24px}.magic42-recharge small{display:block;font-size:13px;color:#bbb;margin-bottom:8px}
.magic42-effects .magic42-rows{top:190px}.magic42-effects .magic42-row{height:65px;padding-left:40px}.magic42-effects .magic42-row strong,.magic42-effects .magic42-row small{max-width:75%}.magic42-effects .remaining{position:absolute;right:10px;top:22px;font-size:18px}.magic42-effect-source{position:absolute;left:56px;top:93px;font-size:18px;color:#bbb}.magic42-effect-stat{position:absolute;left:56px;top:183px;font-size:28px}.magic42-effect-stat small{display:block;font-size:13px;color:#aaa;margin-bottom:13px}
#nativePage *{scrollbar-width:none}#nativePage ::-webkit-scrollbar{display:none}
`;document.head.append(style);
document.documentElement.style.setProperty('--magic42-plate',`url("${asset('ouroboros_tab_plate_v024.png')}")`);document.documentElement.style.setProperty('--magic42-rail',`url("${asset('ouroboros_housing_rail_v035.png')}")`);
function imagePart(name,x,y,w,h,sx,sy,sw,sh,iw,ih){return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="none"><image href="${asset(name)}" width="${iw}" height="${ih}"/></svg>`;}
function frame(w,h){return OuroborosFitted52.housing(w,h,29.45*1865/1280).replace('class="','class="magic42-frame ');}
function panel(cls,x,y,w,h,body){return `<section class="magic42-panel ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="magic42-surface" style="background-image:url('${asset('ouroboros_housing_surface_v035.png')}')"></div>${frame(w,h)}${body}</section>`;}
function arch(){return `<div class="magic42-arch"><div class="offline-model">Live model appears<br>in Skyrim</div>${OuroborosFitted52.arch(280,470)}<div class="preview-label">PREVIEW</div></div>`;}
const keyOf=e=>state.tab+':'+e.name;
function filtered(){return all[state.tab].filter(e=>e.name.toLowerCase().includes(state.search.toLowerCase())&&(state.tab!==0||state.school==='ALL'||state.school==='FAVOURITES'||e.school===state.school)&&(state.school!=='FAVOURITES'||state.favourites.has(keyOf(e)))&&(state.tab!==3||state.effectFilter==='ALL'||(state.effectFilter==='PASSIVE')===e.passive));}
function pager(count,capacity){const pages=Math.max(1,Math.ceil(count/capacity));state.page=Math.min(state.page,pages-1);return `<div class="magic42-pager"><button data-page="-1" aria-label="Previous page" ${pages===1?'disabled':''}>&lt;</button><span>${state.page+1} / ${pages}</span><button data-page="1" aria-label="Next page" ${pages===1?'disabled':''}>&gt;</button></div>`;}
function description(e,top,bottom){const chars=state.tab===2?240:state.tab===3?720:560,words=e.description.split(' '),pages=[''];for(const word of words){if(pages.at(-1).length+word.length>chars)pages.push('');pages[pages.length-1]+=(pages.at(-1)?' ':'')+word;}state.description=Math.min(state.description,pages.length-1);return `<p class="magic42-prose" style="top:${top}px">${esc(pages[state.description])}</p>`+(pages.length>1?`<div class="magic42-prose-pages" style="top:auto;bottom:${bottom}px"><button data-description="-1">Previous</button><span>${state.description+1} / ${pages.length}</span><button data-description="1">Next</button></div>`:'');}
function drawMagic(){
 $('inventoryPrompts').hidden=true;
 const focus=document.activeElement?.id==='magic42-search',caret=focus?document.activeElement.selectionStart:0;
 const list=filtered(),capacity=state.tab===3?6:5,paging=pager(list.length,capacity);let selected=list.find(e=>all[state.tab].indexOf(e)===state.selected[state.tab]);if(!selected)selected=list[0];if(selected)state.selected[state.tab]=all[state.tab].indexOf(selected);
 const filters=state.tab===3?['ALL','TIMED','PASSIVE']:state.tab===0?['ALL','ALTERATION','CONJURATION','DESTRUCTION','ILLUSION','RESTORATION','FAVOURITES']:['ALL','FAVOURITES'];
 const filterHTML=`<div class="magic42-filters" ${state.tab===3?'style="top:82px;grid-template-columns:repeat(3,138px);gap:12px"':''}>${filters.map(f=>`<button data-filter="${f}" aria-pressed="${f===(state.tab===3?state.effectFilter:state.school)}">${f}</button>`).join('')}</div>`;
 const rows=`<div class="magic42-rows" role="listbox" aria-label="${names[state.tab]}">${list.slice(state.page*capacity,(state.page+1)*capacity).map(e=>`<button class="magic42-row" role="option" aria-selected="${e===selected}" data-record="${all[state.tab].indexOf(e)}"><strong>${esc(e.name)}</strong><small>${esc(state.tab===0?e.school+' / '+e.rank:state.tab===3?e.source:state.tab===2?'VOICE':'POWER')}</small>${state.tab===3?`<span class="remaining">${esc(e.remaining)}</span>`:state.favourites.has(keyOf(e))?'<span class="fav">✧</span>':''}</button>`).join('')}${list.length?'':'<p>No entries match this selection.</p>'}</div>`;
 const tabs=`<div class="magic42-tabs" role="tablist">${names.map((n,i)=>`<button class="plate${state.tab===i?' active':''}" data-magic-tab="${i}" role="tab" aria-selected="${state.tab===i}">${n}</button>`).join('')}</div><button class="magic42-trigger" style="left:533.3px" data-magic-step="-1" aria-label="Previous Magic tab">${promptDevice==='gamepad'?'D←':'&lt;'}</button><button class="magic42-trigger" style="left:1287.7px" data-magic-step="1" aria-label="Next Magic tab">${promptDevice==='gamepad'?'D→':'&gt;'}</button>`;
 let info='';if(selected){const e=selected;info=`<h2 class="magic42-title">${esc(e.name)}</h2><div class="magic42-rule" style="top:${state.tab===3?145:88}px"></div>`;
 if(state.tab===3){info+=`<p class="magic42-effect-source">${esc(e.source)}</p><div class="magic42-effect-stat"><small>${e.passive?'DURATION':'TIME REMAINING'}</small>${esc(e.remaining)}</div><div class="magic42-effect-stat" style="left:53%"><small>STRENGTH</small>${esc(e.strength)}</div>`+description(e,325,40);}
 else{if(state.tab===2){info+=`<div class="magic42-words">${e.words.map((w,i)=>`<div class="magic42-word ${i>=e.unlocked?'locked':''}"><div class="dragon-original" title="Uses the original Dragon_script font in Skyrim">${esc(w.toUpperCase())}\n(original script in game)</div><div class="translation">${esc(e.meanings[i])}</div><div class="word-state">${i<e.unlocked?'UNLOCKED':'LOCKED'}</div></div>`).join('')}</div><p class="magic42-unlocked">${e.unlocked} / 3 words unlocked</p><div class="magic42-recharge"><small>RECHARGE</small>${e.recharge.join(' / ')} seconds</div>`+description(e,315,220);}
 else{info+=`<p class="magic42-school">${esc(e.school||'POWER')}</p>`+(state.tab===0?`<p class="magic42-rank">${e.rank}</p><p class="magic42-cost">MAGICKA COST ${e.cost}</p>`:'')+description(e,200,150);}
 info+=`<div class="magic42-actions"><button id="magic42-favourite">${state.favourites.has(keyOf(e))?'REMOVE':'ADD'} FAVOURITE</button><div class="magic47-equip-hint">${state.tab===0?(promptDevice==='gamepad'?'LT · Left hand　 RT · Right hand':'RMB · Left hand　 LMB · Right hand'):(promptDevice==='gamepad'?'LT / RT · Equip':'LMB / RMB · Equip')}</div></div>`;}}
 else info='<h2 class="magic42-title">No entries in this category.</h2>';
 const body=`<h2 class="magic42-title">${state.tab===3?'ACTIVE EFFECTS':names[state.tab]}</h2>`+(state.tab!==3?`<input id="magic42-search" class="magic42-search" aria-label="Search magic" placeholder="Search..." value="${esc(state.search)}">`:'')+filterHTML+(state.tab===3?'<div class="magic42-count" style="top:143px">EFFECT / SOURCE</div>':`<div class="magic42-count">${list.length} known ${names[state.tab].toLowerCase()}</div>`)+`<div class="magic42-rule" style="top:${state.tab===3?173:244}px"></div>`+rows+paging;
 $('nativePage').innerHTML=tabs+(state.tab===3?panel('magic42-effects',128,154,866,690,body)+panel('magic42-info',1010,154,734,690,info):panel('magic42-names',128,154,600,690,body)+arch()+panel('magic42-info',1110,154,634,690,info));
 $('nativePage').querySelectorAll('[data-magic-tab]').forEach(b=>{engraveButton(b,keys[Number(b.dataset.magicTab)]);b.onclick=()=>selectTab(Number(b.dataset.magicTab));});
 $('nativePage').querySelectorAll('[data-magic-step]').forEach(b=>b.onclick=()=>step(Number(b.dataset.magicStep)));
 $('nativePage').querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{if(state.tab===3)state.effectFilter=b.dataset.filter;else state.school=b.dataset.filter;state.page=state.description=0;drawMagic();});
 $('nativePage').querySelectorAll('[data-record]').forEach(b=>{
 b.onpointerenter=()=>{state.selected[state.tab]=Number(b.dataset.record);};
 const choose=left=>{state.selected[state.tab]=Number(b.dataset.record);state.description=0;equip(left);drawMagic();};
 b.onclick=()=>choose(false);b.oncontextmenu=e=>{e.preventDefault();choose(true);};
});
 $('nativePage').querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{const pages=Math.max(1,Math.ceil(list.length/capacity));state.page=(state.page+Number(b.dataset.page)+pages)%pages;drawMagic();});
 $('nativePage').querySelectorAll('[data-description]').forEach(b=>b.onclick=()=>{state.description=Math.max(0,state.description+Number(b.dataset.description));drawMagic();});
 $('nativePage').querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>notify('Preview: '+selected.name+' · '+b.dataset.equip.toLowerCase()+'. The native menu equips the game record.'));
 if($('magic42-favourite'))$('magic42-favourite').onclick=()=>{const key=keyOf(selected);if(state.favourites.has(key))state.favourites.delete(key);else state.favourites.add(key);drawMagic();};
 if($('magic42-search'))$('magic42-search').oninput=e=>{state.search=e.target.value;state.page=state.description=0;drawMagic();};
 if(focus&&$('magic42-search')){$('magic42-search').focus();$('magic42-search').setSelectionRange(caret,caret);}
}
function selectTab(tab){state.tab=(tab+4)%4;state.school='ALL';state.page=state.description=0;state.search='';drawMagic();}
function step(direction){if(current!=='inventory'||invTab!=='MAGIC'||!$('popup').hidden||document.activeElement?.matches('input,textarea,select'))return;selectTab(state.tab+(direction<0?-1:1));}
function drawNativeHandoff(){
 const map=invTab==='MAP',title=map?'WORLD MAP':'PERK TREE',target=map?'MapMenu':'StatsMenu';
 $('nativePage').hidden=false;
 $('nativePage').innerHTML=panel('native44-handoff',430,240,1005,420,`<h2 class="magic42-title">${title}</h2><p class="magic42-prose" data-native-target="${target}" style="top:110px">Native menu handoff preview.<br><br>In game, this tab opens Skyrim’s ${map?'world map':'skill constellations'}. The browser checks navigation between tabs; it cannot run Skyrim’s native renderer.</p>`);
}
const original=renderInvTabs;renderInvTabs=function(){if(invTab==='EFFECTS'){invTab='MAGIC';state.tab=3;}original();if(invTab==='MAGIC')drawMagic();else if(invTab==='MAP'||invTab==='PERK TREE')drawNativeHandoff();$('inventoryPrompts').hidden=invTab!=='INVENTORY';};
const priorPrompts=updatePrompts;updatePrompts=function(){priorPrompts();if(invTab==='MAGIC')drawMagic();};
const originalScene=showScene;showScene=function(name){originalScene(name);if(name==='inventory'&&invTab==='MAGIC')drawMagic();};
function equip(left){
 if(current!=='inventory'||invTab!=='MAGIC'||state.tab===3||!$('popup').hidden||document.activeElement?.matches('input,textarea,select'))return;
 const entry=all[state.tab][state.selected[state.tab]];if(!entry)return;
 const slot=state.tab===0?(left?'left':'right'):'voice';
 state.lastEquip={name:entry.name,slot};
 notify('Preview: '+entry.name+' · '+slot+'. Skyrim equips the actual record.');
}
document.addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat)equip(false);});
const previous=new Map();function poll(){const present=new Set();for(const p of navigator.getGamepads?.()||[]){
 if(!p||p.mapping!=='standard')continue;present.add(p.index);
 const now=[6,7,14,15].map(i=>!!p.buttons[i]?.pressed),old=previous.get(p.index)||[false,false,false,false];
 if(document.visibilityState==='visible'&&promptDevice==='gamepad'){
  if(now[0]&&!old[0])equip(true);if(now[1]&&!old[1])equip(false);
  if(now[2]&&!old[2]&&!now[3])step(-1);if(now[3]&&!old[3]&&!now[2])step(1);
 }previous.set(p.index,now);
}for(const id of previous.keys())if(!present.has(id))previous.delete(id);requestAnimationFrame(poll);}requestAnimationFrame(poll);
previewFidelity.inventory='Production layout/materials · Offline sample values · Skyrim supplies live 3D models and original dragon-script glyphs';
window.OuroborosMagic42={state,selectTab,step,equip,draw:drawMagic,records:all};renderInvTabs();updateFidelityNote();
})();
