/* Production geometry/materials; Skyrim supplies live NIFs, Dragon_script and records.
   Offline fixtures are explicitly labelled. No generated rune font is shipped. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=['SPELLS','POWERS','SHOUTS','EFFECTS'],keys=['spells','powers','shouts','effects'];
const state={category:0,tab:0,school:'DESTRUCTION',focus:'spells',search:'',page:0,selected:[0,0,0,0],favourites:new Set(),effectFilter:'ALL',description:0};

const categories61=[['DESTRUCTION','destruction',0,'DESTRUCTION'],['ALTERATION','alteration',0,'ALTERATION'],['CONJURATION','conjuration',0,'CONJURATION'],['ILLUSION','illusion',0,'ILLUSION'],['RESTORATION','restoration',0,'RESTORATION'],['SHOUTS','shouts',2,'ALL'],['POWERS','powers',1,'ALL'],['ACTIVE EFFECTS','effects',3,'ALL'],['ALL','all',0,'ALL']];
state.onlyFavourites=false;
const savedCategories46=new Map();
const spells=[
 {name:'Flames',school:'DESTRUCTION',rank:'Novice',cost:'14 / second',description:'A gout of fire that burns for 8 points per second. Targets on fire take extra damage.'},
 {name:'Frostbite',school:'DESTRUCTION',rank:'Novice',cost:'16 / second',description:'A blast of cold that does 8 points of damage per second to Health and Stamina.'},
 {name:'Healing',school:'RESTORATION',rank:'Novice',cost:'12 / second',description:'Heals the caster 10 points per second.'},
 {name:'Invisibility',school:'ILLUSION',rank:'Expert',cost:'285',description:'Caster is invisible for 30 seconds. Activating an object or attacking will break the spell.'},
 {name:'Oakflesh',school:'ALTERATION',rank:'Novice',cost:'103',description:'Improves the caster’s armor rating by 40 points for 60 seconds.'},
 {name:'Sparks',school:'DESTRUCTION',rank:'Novice',cost:'19 / second',description:'Lightning that does 8 points of shock damage to Health and Magicka per second.'},
 {name:'Bound Sword',school:'CONJURATION',rank:'Novice',cost:'93',description:'Creates a magic sword for 120 seconds. Sheathe it to dispel.'}
];
spells.push(
 {name:'Candlelight',school:'ALTERATION',rank:'Novice',cost:'21',description:'Creates a hovering light that lasts for 60 seconds.'},
 {name:'Stoneflesh',school:'ALTERATION',rank:'Apprentice',cost:'194',description:'Improves the caster’s armor rating by 60 points for 60 seconds.'},
 {name:'Magelight',school:'ALTERATION',rank:'Apprentice',cost:'84',description:'Ball of light that lasts 60 seconds and sticks where it strikes.'},
 {name:'Detect Life',school:'ALTERATION',rank:'Adept',cost:'100 / second',description:'Nearby living creatures can be seen through walls.'},
 {name:'Telekinesis',school:'ALTERATION',rank:'Adept',cost:'170 / second',description:'Can pull an object to you from a distance. Add it to your inventory or throw it.'});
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
// Offline demonstration only. Native recovery is stored per character in SKSE's co-save.
const forgotten62=new Map();
let archiveOpen62=false,archivePage62=0,originalPopupNodes62=null;
const archiveKey62=(tab,e)=>tab+':'+e.name;
const style=document.createElement('style');style.id='fix42-magic-style';style.textContent=`
#scene-inventory #tabLeft{left:480.5px!important}#scene-inventory #tabRight{left:1332.5px!important}
#scene-inventory #invCanvas #inventoryTabs{left:588.5px!important;width:688px!important;gap:0!important}#scene-inventory #invCanvas #inventoryTabs>button{width:172px!important;height:48px!important;flex:0 0 172px!important}
#nativePage{left:0!important;top:0!important;width:1865px!important;height:928px!important;padding:0!important;background:none!important;border:0!important;overflow:visible!important;box-shadow:none!important}#nativePage:before,#nativePage:after{display:none!important}
.magic42-tabs{position:absolute;top:88px;left:587.3px;width:690.4px;display:flex;gap:8px;height:40.8px}.magic42-tabs button{width:166.6px!important;height:40.8px!important;min-width:0!important;flex:0 0 166.6px!important;border:0!important;padding:0!important}
.magic42-trigger{position:absolute;top:92px;width:44px;height:32px;padding:0!important;border:0!important;border-radius:0!important;background:var(--magic42-plate) center/100% 100%!important;font:16px 'SkyrimPreview',sans-serif!important}
.magic42-panel{position:absolute;color:#f4f3f2;isolation:isolate}.magic42-surface{position:absolute;inset:var(--magic-fill-inset,13.7310625px);z-index:-2;opacity:1;background-color:#09090b;background-repeat:no-repeat;background-size:cover}.magic42-frame{position:absolute;inset:0;pointer-events:none;z-index:3}
.magic42-panel h2,.magic42-panel p{margin:0}.magic42-title{position:absolute;top:26px;left:56px;right:56px;font-size:25px;font-weight:400;line-height:1.25}.magic42-search{position:absolute;left:56px;top:75px;width:calc(100% - 112px);height:32px;font:17px 'SkyrimPreview',sans-serif;background:#090b0caa;color:#eee;border:1px solid #6b656d;padding:4px 10px}
.magic42-filters{position:absolute;left:56px;right:56px;top:121px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px 4px}.magic42-filters button{height:32px;font-size:14px;padding:0 7px;border:0;background:var(--magic42-plate) center/100% 100%;border-radius:0;white-space:nowrap;color:#ccc}.magic42-filters button[aria-pressed=true]{color:white;background-color:#8882}
.magic42-count{position:absolute;top:214px;left:56px;color:#bcb9bf;font-size:14px}.magic42-rule{position:absolute;left:56px;right:56px;height:3px;background:var(--magic42-rail) center/100% 3px no-repeat}
.magic42-rows{position:absolute;left:52px;right:52px;top:253px;display:grid;gap:6px}.magic42-row{min-height:53px;height:auto;position:relative;text-align:left;border:0;border-radius:0;background:transparent;padding:7px 22px;color:#f4f3f2;line-height:1.15}.magic42-row:hover{background:#96929b17}.magic42-row[aria-selected=true]{background:#aaa5b62c;box-shadow:inset 0 0 0 1px #ada8af5c}.magic42-row strong{font-size:22px;font-weight:400;display:block;white-space:normal;overflow:visible;overflow-wrap:anywhere;line-height:1.12;max-width:93%;}.magic42-row small{display:block;margin-top:4px;font-size:15px;color:#b8b5bc}.magic42-row .fav{position:absolute;right:15px;top:20px;font-size:19px}
.magic42-pager{position:absolute;bottom:23px;left:56px;right:56px;height:32px;display:flex;align-items:center;justify-content:space-between;font-size:16px;color:#bbb}.magic42-pager button{width:50px;height:32px;padding:0;background:var(--magic42-plate) center/100% 100%;border:0;border-radius:0}
.magic42-live-preview{position:absolute;left:779px;top:calc(459px - var(--header-offset62,0px));width:280px;height:280px;isolation:isolate}
.magic42-live-preview .preview-cavity{position:absolute;background:rgba(3,7,12,.902);overflow:hidden}
.magic42-live-preview .offline-model{position:absolute;inset:0;display:grid;place-content:center;color:#b5afb9;text-align:center;font-size:18px;line-height:1.5}
.magic42-live-preview .preview-label{position:absolute;top:310px;width:100%;text-align:center;letter-spacing:2px;font-size:14px;color:#bbb}
.magic42-preview-returns{position:absolute;inset:0;pointer-events:none;z-index:1}
.magic42-info .magic42-title{left:56px;right:56px;top:30px;font-size:30px;line-height:1.3}.magic42-school{position:absolute;left:56px;top:111px;font-size:15px;color:#bab5bc}.magic42-rank{position:absolute;left:56px;top:148px;font-size:25px}.magic42-cost{position:absolute;left:260px;right:56px;top:148px;font-size:23px;text-align:right}.magic42-prose{position:absolute;left:56px;right:56px;top:200px;font-size:19px;line-height:1.4;white-space:pre-wrap}.magic42-prose-pages{position:absolute;left:56px;right:56px;top:440px;display:flex;justify-content:space-between;font-size:14px}.magic42-prose-pages button{font-size:13px;padding:3px 10px}
.magic42-actions{position:absolute;left:56px;right:56px;bottom:30px;display:grid;gap:17px}.magic42-actions>button{height:36px}.magic42-actions button{border:0;border-radius:0;background:var(--magic42-plate) center/100% 100%;font-size:16px;padding:0 10px}.magic42-equip{display:flex;gap:12px}.magic42-equip button{height:39px;flex:1}
.magic42-words{position:absolute;left:56px;right:56px;top:103px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center}.magic42-word{min-width:0}.magic42-word .dragon-original{height:78px;display:grid;place-items:center;font-size:14px;color:#969199;line-height:1.3;white-space:pre-line}.magic42-word .translation{font-size:21px;margin-top:14px}.magic42-word .word-state{font-size:11px;color:#b8b3bd;margin-top:7px}.magic42-word.locked{opacity:.53}.magic42-unlocked{position:absolute;left:56px;top:273px;font-size:14px;color:#bbb}.magic42-recharge{position:absolute;left:56px;bottom:157px;font-size:24px}.magic42-recharge small{display:block;font-size:13px;color:#bbb;margin-bottom:8px}
.magic42-effects .magic42-rows{top:190px}.magic42-effects .magic42-row{height:53px;padding-left:40px}.magic42-effects .magic42-row strong,.magic42-effects .magic42-row small{max-width:75%}.magic42-effects .remaining{position:absolute;right:10px;top:16px;font-size:18px}.magic42-effect-source{position:absolute;left:56px;top:93px;font-size:18px;color:#bbb}.magic42-effect-stat{position:absolute;left:56px;top:183px;font-size:28px}.magic42-effect-stat small{display:block;font-size:13px;color:#aaa;margin-bottom:13px}
.magic42-info:has(.magic62-forget) .magic42-prose{max-height:calc(100% - 418px);overflow:auto;overflow-wrap:anywhere}
.magic62-forget{position:absolute;right:56px;bottom:137px;width:28px;height:28px;padding:0!important;border:0!important;border-radius:0!important;background:var(--magic42-plate) center/100% 100%!important;font-size:17px!important;line-height:28px;color:#eae5dd}
.magic62-archive{position:absolute;right:56px;top:126px;width:214px;height:34px;padding:0!important;border:0!important;border-radius:0!important;background:var(--magic42-plate) center/100% 100%!important;font-size:16px!important;color:#eae5dd}
#popup.spell-archive62{left:50%!important;top:50%!important;width:521.72px!important;height:425.64px!important;transform:translate(-50%,-50%);padding:0!important;background:none!important;border:0!important;box-shadow:none!important;overflow:visible!important}
#popup.spell-archive62.confirm62{height:243.02px!important}
#popup.spell-archive62:before,#popup.spell-archive62:after{display:none!important}
.spell62-canvas{position:absolute;inset:0;width:760px;height:620px;transform:scale(.68647);transform-origin:top left;color:#eae5dd;font-family:OuroborosPreview,serif}
.confirm62 .spell62-canvas{height:354px}
.spell62-material{position:absolute;inset:8px 39px;background:linear-gradient(#03070a66,#03070a66),var(--spell62-surface) center/cover no-repeat;background-color:#0c0e10;z-index:-1}
.spell62-canvas h2{position:absolute;top:43px;left:58px;width:644px;font-size:28px!important;text-align:center;line-height:1.2!important}
.spell62-canvas p{position:absolute;left:58px;width:644px;margin:0!important;text-align:center;font-size:17px!important;color:#b4b0b4}
.spell62-canvas .spell62-name{top:99px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:27px!important;color:#eae5dd}
.spell62-canvas button{position:absolute;border:0!important;border-radius:0!important;background:var(--magic42-plate) center/100% 100%!important;height:36px!important;min-height:0!important;min-width:0!important;padding:0 8px!important;font:17px OuroborosPreview,serif!important;color:#eae5dd}
.spell62-canvas button:before,.spell62-canvas button:after{display:none!important}
.spell62-canvas button:focus-visible{outline:1px solid #d8d3cf;outline-offset:2px}
.spell62-canvas button:disabled{opacity:.45}
.spell62-canvas .spell62-row{position:absolute;left:62px;width:636px;height:56px}
.spell62-row strong,.spell62-row small{display:block;width:438px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:400}
.spell62-row strong{font-size:22px}.spell62-row small{font-size:13px;color:#b4b0b4;margin-top:4px}
.spell62-row button{right:4px;top:6px;width:164px}
#nativePage *{scrollbar-width:none}#nativePage ::-webkit-scrollbar{display:none}

.magic61-categories{position:absolute;left:271.5px;top:calc(128px - var(--header-offset62,0px));width:1322px;height:104px;display:flex;gap:6px}
.magic61-category{position:relative;flex:0 0 160px;width:160px!important;height:104px!important;border:0!important;background:none!important;padding:0!important;border-radius:0!important;box-shadow:none!important;color:#dad5d3!important}
.magic61-category>.category-icon62{position:absolute;top:0;left:28px;width:104px;height:72px;object-fit:contain;pointer-events:none;opacity:1;z-index:1;mask-image:linear-gradient(#000 80%,transparent 100%)}
.magic61-category>.category-mist62{position:absolute;left:25px;top:27px;width:110px;height:55px;object-fit:contain;pointer-events:none;opacity:1;animation:none}
.magic61-category>span{position:absolute;left:0;top:76px;width:160px;height:28px;background:var(--magic42-plate) center/100% 100%;font:20px/28px OuroborosPreview,serif;white-space:nowrap;text-shadow:0 1px #000}
.magic61-category:hover>img,.magic61-category.active>img{opacity:1}
.magic61-category:hover>span,.magic61-category.active>span{color:#fff}
.magic61-category>.selection48-border{inset:auto!important;left:0!important;top:76px!important;width:160px!important;height:28px!important}
.magic61-trigger{position:absolute;top:calc(164px - var(--header-offset62,0px));width:44px;height:32px;padding:0!important;background:var(--magic42-plate) center/100% 100%;font:16px SkyrimPreview,sans-serif}
.magic61-filter{position:absolute;left:56px;top:130px;font-size:17px;display:flex;align-items:center;gap:10px;color:#dad5d3}
.magic61-filter input{accent-color:#d7d0ce}.magic61-filter select{min-width:170px;background:#151317;color:#eee;border:1px solid #776d6d;font-size:16px;padding:4px 8px}
`;document.head.append(style);
document.documentElement.style.setProperty('--magic42-plate',`url("${asset('ouroboros_tab_plate_v024.png')}")`);document.documentElement.style.setProperty('--magic42-rail',`url("${asset('ouroboros_housing_rail_v035.png')}")`);
function imagePart(name,x,y,w,h,sx,sy,sw,sh,iw,ih){return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="none"><image href="${asset(name)}" width="${iw}" height="${ih}"/></svg>`;}
function frame(w,h){return window.OuroborosInventoryFrame31?OuroborosInventoryFrame31.frame(w,h,9,'magic42-frame'):OuroborosFitted52.housing(w,h,29.45*1865/1280).replace('class="','class="magic42-frame ');}
function panel(cls,x,y,w,h,body){return `<section class="magic42-panel ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="magic42-surface" style="background-image:url('${asset('ouroboros_housing_surface_v035.png')}')"></div>${frame(w,h)}<div class="magic28-content" style="position:absolute;inset:0">${body}</div></section>`;}
function fitFrames(){
 for(const p of document.querySelectorAll('.magic42-panel')){
  const f=p.querySelector(':scope>.magic42-frame');if(!f)continue;
  const css=getComputedStyle(p),w=parseFloat(css.width),h=parseFloat(css.height),box=f.viewBox.baseVal;
  if(Math.abs(box.width-w)>.05||Math.abs(box.height-h)>.05)f.outerHTML=frame(w,h);
 }
}
// This offline browser cannot host Skyrim's Inventory3DManager render target.
// Keep the exact native window and live selection metadata; do not substitute
// generated artwork or animated 2D school icons for the game's spell model.
const previewStyle43=document.createElement('style');previewStyle43.textContent=`
.magic42-live-preview .native-preview-placeholder43{position:absolute;inset:0;display:grid;place-content:center;gap:7px;padding:32px;box-sizing:border-box;pointer-events:none;text-align:center;font:18px/1.5 OuroborosReferenceSerif,Georgia,serif!important;color:#c1bdb1}
.magic42-live-preview .native-preview-placeholder43>span{font:inherit!important}
.magic42-live-preview .native-preview-placeholder43 small{font:14px/1.5 OuroborosReferenceSerif,Georgia,serif!important;color:#908f86}
`;document.head.append(previewStyle43);
function livePreview(e){
 // Only Skyrim can supply its genuine Inventory3DManager spell render.
 // Never replace the missing game-owned capture with a painted spell image.
 return `<div class="magic42-live-preview" aria-label="Live ${esc(e.name)} spell preview is available in Skyrim"><div class="native-preview-placeholder43"><span>Live spell preview</span><small>Available in Skyrim</small></div></div>`;
}
function categoryIcon46(id,cls){
 const x=(id%3)*50,y=Math.floor(id/3)*50;
 return `<i aria-hidden="true" class="${cls} school-atlas46" style="background-position:${x}% ${y}%"></i>`;
}
function thumbnail34(e){
 const id=state.tab===2?5:state.tab===1?6:state.tab===3?7:categories61.findIndex(c=>c[3]===e.school);
 return categoryIcon46(id<0?8:id,'magic34-icon');
}
const keyOf=e=>state.tab+':'+e.name;
function filtered(){return all[state.tab].filter(e=>!forgotten62.has(archiveKey62(state.tab,e))&&e.name.toLowerCase().includes(state.search.toLowerCase())&&(state.tab!==0||state.school==='ALL'||e.school===state.school)&&(state.tab===3||!state.onlyFavourites||state.favourites.has(keyOf(e)))&&(state.tab!==3||state.effectFilter==='ALL'||(state.effectFilter==='PASSIVE')===e.passive));}
function pager(count,capacity){const pages=Math.max(1,Math.ceil(count/capacity));state.page=Math.min(state.page,pages-1);return `<div class="magic42-pager"><button data-page="-1" aria-label="Previous page" ${pages===1?'disabled':''}>&lt;</button><span>${state.page+1} / ${pages}</span><button data-page="1" aria-label="Next page" ${pages===1?'disabled':''}>&gt;</button></div>`;}
function description(e,top,bottom){let pages=window.OuroborosConceptWorld62?.descriptionPages82?.(e.description,state.tab);if(!pages){const chars=state.tab===2?240:state.tab===3?720:360,words=e.description.split(' ');pages=[''];for(const word of words){if(pages.at(-1).length+word.length>chars)pages.push('');pages[pages.length-1]+=(pages.at(-1)?' ':'')+word;}}state.description=Math.min(state.description,pages.length-1);return `<p class="magic42-prose" style="top:${top}px">${esc(pages[state.description])}</p>`+(pages.length>1?`<div class="magic42-prose-pages" style="top:auto;bottom:${bottom}px"><button data-description="-1">Previous</button><span>${state.description+1} / ${pages.length}</span><button data-description="1">Next</button></div>`:'');}
// Retain navigation, painted water and unchanged panel artwork. Replacing the
// entire nativePage HTML restarted every selected mist loop on category changes.
function updateMagicDOM62(markup){
 const page=$('nativePage'),template=document.createElement('template');template.innerHTML=markup;
 const key=n=>n.matches('.magic61-categories')?'categories':n.matches('.magic61-trigger')?'trigger:'+n.dataset.magicStep:n.matches('.magic42-live-preview')?'live-preview':n.matches('.magic42-names')?'panel:names':n.matches('.magic42-info')?'panel:info':null;
 const passive=n=>n.nodeType===1&&n.matches('svg.concept62-art,.concept62-shaped-ground');
 const previous=new Map(Array.from(page.children).map(n=>[key(n),n]).filter(([k])=>k));
 const desired=Array.from(template.content.children).map(fresh=>{
  const old=previous.get(key(fresh));if(!old){fresh.dataset.body28=fresh.innerHTML;return fresh;}
  if(fresh.matches('.magic61-categories')){
   Array.from(old.querySelectorAll(':scope>button.magic61-category')).forEach((button,i)=>{const next=fresh.querySelectorAll(':scope>button.magic61-category')[i];if(!next)return;button.classList.toggle('active',next.classList.contains('active'));button.setAttribute('aria-selected',next.getAttribute('aria-selected'));});
  }else if(fresh.matches('.magic61-trigger'))old.textContent=fresh.textContent;
  else if(fresh.matches('.magic42-panel')){
   if(old.dataset.body28===fresh.innerHTML)return old;old.dataset.body28=fresh.innerHTML;
   old.style.cssText=fresh.style.cssText;
   for(const child of Array.from(old.children))if(!child.matches('.magic42-surface,.magic42-frame')&&!passive(child))child.remove();
   const frame=old.querySelector(':scope>.magic42-frame'),nextFrame=fresh.querySelector(':scope>.magic42-frame');
   if(frame&&nextFrame&&frame.getAttribute('viewBox')!==nextFrame.getAttribute('viewBox'))frame.replaceWith(nextFrame);
   for(const child of Array.from(fresh.children))if(!child.matches('.magic42-surface,.magic42-frame'))old.append(child);
  }
  return old;
 });
 let cursor=page.firstChild;
 for(const node of desired){if(node===cursor)cursor=cursor.nextSibling;else page.insertBefore(node,cursor);}
 for(const node of Array.from(page.childNodes))if(!desired.includes(node)&&!passive(node)&&!(node.nodeType===1&&node.matches('#conceptWorldShell62')))node.remove();
}
let mountedMagic52=null,mountedPrompt58=null;
function ensureMagic(){
 const current=$('nativePage').querySelector('.magic42-panel');
 if(current && current===mountedMagic52 && mountedPrompt58===promptDevice){$('nativePage').hidden=false;return;}
 drawMagic();
}
function drawMagic(){
 $('inventoryPrompts').hidden=true;
 const focus=document.activeElement?.id==='magic42-search',caret=focus?document.activeElement.selectionStart:0;
 const list=filtered(),capacity=state.tab===3?4:6;
 const selected=list.find(e=>all[state.tab].indexOf(e)===state.selected[state.tab])||list[0];
 if(selected){
  state.selected[state.tab]=all[state.tab].indexOf(selected);
  state.page=Math.floor(list.indexOf(selected)/capacity);
 }else{state.page=0;state.selected[state.tab]=-1;}
 const paging=pager(list.length,capacity);
 const filterHTML=state.tab===3?`<label class="magic61-filter" style="top:82px">Show <select id="magic61-effects-filter" aria-label="Filter status effects">${['ALL','TIMED','PASSIVE'].map(f=>`<option ${f===state.effectFilter?'selected':''}>${f}</option>`).join('')}</select></label>`:`<label class="magic61-filter"><input id="magic61-favourites" type="checkbox" ${state.onlyFavourites?'checked':''}> Favourites only</label>`;
 const rows=`<div class="magic42-rows" role="listbox" aria-label="${names[state.tab]}">${list.slice(state.page*capacity,(state.page+1)*capacity).map(e=>`<button class="magic42-row" role="option" aria-selected="${e===selected}" data-record="${all[state.tab].indexOf(e)}"><strong>${esc(e.name)}</strong><small>${esc(state.tab===0?e.rank:state.tab===3?e.source:state.tab===2?'VOICE':'POWER')}</small>${state.tab===3?`<span class="remaining">${esc(e.remaining)}</span>`:state.favourites.has(keyOf(e))?'<span class="fav">✧</span>':''}</button>`).join('')}${list.length?'':`<p>${state.focus==='schools'?'Select a school':'No entries match this selection.'}</p>`}</div>`;
 const tabs=`<div class="magic61-categories" role="tablist" aria-label="Magic categories">${categories61.map(([label,key],i)=>`<button class="magic61-category${state.category===i?' active':''}" data-magic-category="${i}" role="tab" aria-label="${label}" aria-selected="${state.category===i}">${categoryIcon46(i,'category-icon62')}<img class="category-mist62" alt="" src="${asset('ouroboros_tab_mist_v062.png')}"><span>${label}</span></button>`).join('')}</div>`;
 let info='';if(selected){const e=selected;
 info=`<h2 class="magic42-title" title="${esc(e.name)}">${esc(e.name)}</h2><div class="magic42-rule" style="top:57px"></div>`;
 if(state.tab===3){info+=`<i class="effect-art59" aria-hidden="true"></i><p class="magic42-effect-source">${esc(e.source)}</p><div class="magic42-effect-stat"><small>${e.passive?'DURATION':'TIME REMAINING'}</small>${esc(e.remaining)}</div><div class="magic42-effect-stat" style="left:53%"><small>STRENGTH</small>${esc(e.strength)}</div>`+description(e,325,40);}
 else {
  info+=livePreview(e);
  const labels=state.tab===2?['TYPE','WORDS UNLOCKED','RECHARGE']:state.tab===1?['TYPE','EQUIP SLOT','MAGICKA COST']:['SCHOOL','RANK','MAGICKA COST'];
  const values=state.tab===0?[e.school[0]+e.school.slice(1).toLowerCase(),e.rank,e.cost]:state.tab===2?['Shout',e.unlocked+' / '+e.words.length,e.recharge.join(' / ')+' s']:['Power','Voice','0'];
  info+=`<div class="spell34-facts">${labels.map((name,i)=>`<div>${OuroborosFitted52.arch(144,130)}<small>${name}</small><strong>${esc(values[i])}</strong></div>`).join('')}</div>`;
  if(state.tab===2)info+=`<div class="magic34-words">${e.words.map((w,i)=>`${esc(w)}: ${esc(e.meanings[i])} (${i<e.unlocked?'unlocked':'locked'})`).join(' · ')}</div>`;
  info+=description(e,592,8);
  // The footer opens these actions; retain the original handlers and archive.
  if(state.tab<2)info+=`<button hidden id="magic62-forget" aria-label="Forget ${esc(e.name)}">Forget</button>`;
  info+=`<button hidden id="magic42-favourite">${state.favourites.has(keyOf(e))?'REMOVE':'ADD'} FAVOURITE</button>`;
 }
 } else {
  const msg=state.focus==='schools'?'Select a school':state.tab===3?'No active effects in this category':state.onlyFavourites?'No favourites in this category':'No entries in this category';
  info=(state.tab===3?'':'<div class="magic42-live-preview vanilla3d43" aria-hidden="true"></div>')+`<h2 class="magic42-title empty46">${msg}</h2>`;
 }
 const body=`<h2 class="magic42-title">${categories61[state.category][0]}</h2><div class="magic42-rule" style="top:57px"></div>`+filterHTML+rows+`<div class="magic42-count">${list.length} ${names[state.tab].toLowerCase()}</div>`+paging+(state.tab!==3?`<button class="magic62-archive" id="magic62-archive">FORGOTTEN (${forgotten62.size})</button>`:'');
 updateMagicDOM62(tabs+panel('magic42-names',342,96,585,716,body)+panel('magic42-info',939,96,573,716,info));
 window.OuroborosReference34?.refresh();
 $('nativePage').querySelectorAll('[data-magic-category]').forEach(b=>b.onclick=()=>selectCategory(Number(b.dataset.magicCategory),true));
 $('nativePage').querySelectorAll('[data-magic-step]').forEach(b=>b.onclick=()=>step(Number(b.dataset.magicStep)));
 if($('magic61-favourites'))$('magic61-favourites').onchange=e=>{state.onlyFavourites=e.target.checked;state.selected[state.tab]=-1;state.page=state.description=0;drawMagic();};
 if($('magic61-effects-filter'))$('magic61-effects-filter').onchange=e=>{state.effectFilter=e.target.value;state.selected[state.tab]=-1;state.page=state.description=0;drawMagic();};
 $('nativePage').querySelectorAll('[data-record]').forEach(b=>{
 b.onpointerenter=()=>{const id=Number(b.dataset.record);if(state.selected[state.tab]!==id){state.selected[state.tab]=id;state.description=0;drawMagic();}};
 const choose=left=>{state.selected[state.tab]=Number(b.dataset.record);state.description=0;equip(left);drawMagic();};
 b.onclick=()=>choose(false);b.oncontextmenu=e=>{e.preventDefault();choose(true);};
});
 const listArea=$('nativePage').querySelector('.magic42-rows');if(listArea)listArea.onwheel=e=>{if(!$('popup').hidden||OuroborosMorph62.state.active)return;e.preventDefault();moveSelection34(e.deltaY>0?1:-1);};
 $('nativePage').querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{const pages=Math.max(1,Math.ceil(list.length/capacity));state.page=(state.page+Number(b.dataset.page)+pages)%pages;
   const first=list[state.page*capacity];if(first){state.selected[state.tab]=all[state.tab].indexOf(first);state.description=0;}drawMagic();});
 $('nativePage').querySelectorAll('[data-description]').forEach(b=>b.onclick=()=>{state.description=Math.max(0,state.description+Number(b.dataset.description));drawMagic();});
 $('nativePage').querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>notify('Preview: '+selected.name+' · '+b.dataset.equip.toLowerCase()+'. The native menu equips the game record.'));
 if($('magic42-favourite'))$('magic42-favourite').onclick=()=>{const key=keyOf(selected);if(state.favourites.has(key))state.favourites.delete(key);else state.favourites.add(key);drawMagic();};
  if($('magic62-forget'))$('magic62-forget').onclick=()=>confirmForget62(selected);
  if($('magic62-archive'))$('magic62-archive').onclick=()=>openArchive62();
  if($('magic42-search'))$('magic42-search').oninput=e=>{state.search=e.target.value;state.page=state.description=0;drawMagic();};
 mountedMagic52=$('nativePage').querySelector('.magic42-panel');mountedPrompt58=promptDevice;
 if(focus&&$('magic42-search')){$('magic42-search').focus();$('magic42-search').setSelectionRange(caret,caret);}
}

function closeArchive62(redraw=true){
 if(!archiveOpen62)return;
 const morph=window.OuroborosMorph62;
 // Escape is handled at window capture, before the shared button gate.
 // Route that path through the same complete-popup exit as the Close button.
 if(redraw&&morph&&!morph.isForwarding()){
  if(morph.state.scope==='modal'&&morph.state.phase==='entering')morph.finishEntry();
  return morph.action(()=>closeArchive62(redraw),'modal-close',{scope:'modal',enter:false,focus:()=>$('magic62-archive')});
 }
 archiveOpen62=false;
 const popup=$('popup');popup.replaceChildren(...originalPopupNodes62);originalPopupNodes62=null;
 popup.classList.remove('spell-archive62','confirm62');popup.removeAttribute('aria-label');
 popup.hidden=$('veil').hidden=true;
 if(redraw){drawMagic();$('magic62-archive')?.focus();}
}
function shell62(confirm,body){
 const popup=$('popup');
 if(!archiveOpen62){originalPopupNodes62=[...popup.childNodes];archiveOpen62=true;}
 popup.classList.add('spell-archive62');popup.classList.toggle('confirm62',confirm);
 popup.setAttribute('aria-label',confirm?'Forget spell':'Forgotten spells');
 popup.style.setProperty('--spell62-surface',`url("${asset('ouroboros_housing_surface_v035.png')}")`);
 popup.innerHTML=`<div class="spell62-canvas"><div class="spell62-material"></div>${frame(760,confirm?354:620)}${body}</div>`;
 popup.hidden=$('veil').hidden=false;
 $('popupNo').onclick=()=>closeArchive62();$('popupNo').focus();
}
function confirmForget62(entry){
 if(!entry||state.tab>1||archiveOpen62)return;
 const tab=state.tab,key=archiveKey62(tab,entry);
 shell62(true,`<h2>FORGET THIS SPELL?</h2><p class="spell62-name">${esc(entry.name)}</p><p style="top:150px">You can bring it back from Forgotten spells.</p><p style="top:179px;font-size:16px!important">Your favourite setting will be kept for restoration.</p><button id="popupNo" style="left:179px;top:252px;width:186px">KEEP</button><button id="popupYes" style="left:395px;top:252px;width:186px">FORGET</button>`);
 $('popupYes').onclick=()=>{
  if(!forgotten62.has(key))forgotten62.set(key,{entry,tab,favourite:state.favourites.has(key),plugin:'Skyrim.esm'});
  state.favourites.delete(key);
  if(state.lastEquip?.name===entry.name)state.lastEquip=null;
  closeArchive62();
 };
}
function openArchive62(reset=true){
 const morph=window.OuroborosMorph62;
 if(!archiveOpen62&&morph&&!morph.isForwarding())return morph.action(()=>openArchive62(reset),'modal-open',{scope:'modal',exit:false});
 if(reset)archivePage62=0;
 const entries=[...forgotten62.entries()],pages=Math.max(1,Math.ceil(entries.length/3));archivePage62=Math.min(archivePage62,pages-1);
 const rows=entries.slice(archivePage62*3,(archivePage62+1)*3).map(([key,row],i)=>`<div class="spell62-row" style="top:${126+i*60}px"><strong>${esc(row.entry.name)}</strong><small>${esc(row.plugin)}</small><button data-spell-restore="${esc(key)}">RESTORE</button></div>`).join('');
 shell62(false,`<h2>FORGOTTEN SPELLS</h2><p style="top:86px">Restore a spell and its previous favourite status.</p>${rows||'<p style="top:260px;font-size:20px!important">No forgotten spells in this preview.</p>'}<button data-archive-page="-1" aria-label="Previous forgotten spells" style="left:62px;top:503px;width:60px" ${pages===1?'disabled':''}>&lt;</button><p style="top:511px">${archivePage62+1} / ${pages}</p><button data-archive-page="1" aria-label="Next forgotten spells" style="left:638px;top:503px;width:60px" ${pages===1?'disabled':''}>&gt;</button><button id="popupNo" style="left:290px;top:554px;width:180px">CLOSE</button>`);
 $('popup').querySelectorAll('[data-spell-restore]').forEach(b=>b.onclick=()=>{
  const key=b.dataset.spellRestore,row=forgotten62.get(key);if(!row)return;
  if(row.favourite)state.favourites.add(key);forgotten62.delete(key);drawMagic();openArchive62(false);
 });
 $('popup').querySelectorAll('[data-archive-page]').forEach(b=>b.onclick=()=>{archivePage62=(archivePage62+Number(b.dataset.archivePage)+pages)%pages;openArchive62(false);});
}
window.addEventListener('keydown',e=>{
 if(!archiveOpen62)return;
 e.stopImmediatePropagation();
 if(e.code==='Escape'){e.preventDefault();closeArchive62();return;}
 const buttons=[...$('popup').querySelectorAll('button:not(:disabled)')];
 if(e.code==='Tab'||e.code==='ArrowLeft'||e.code==='ArrowRight'||e.code==='ArrowUp'||e.code==='ArrowDown'){
  e.preventDefault();const backwards=e.shiftKey||['ArrowLeft','ArrowUp'].includes(e.code),index=buttons.indexOf(document.activeElement);
  buttons[(index+(backwards?-1:1)+buttons.length)%buttons.length]?.focus();
 }else if(e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat&&buttons.includes(document.activeElement))document.activeElement.click();}
},true);

window.addEventListener('keydown',e=>{
 if(current!=='inventory'||invTab!=='MAGIC'||archiveOpen62||!$('popup').hidden||
    document.activeElement?.matches('input,textarea,select'))return;
 if(e.code==='Enter'&&state.focus==='schools'){
    e.preventDefault();e.stopImmediatePropagation();state.focus='spells';drawMagic();
 }else if(e.code==='Escape'&&state.focus==='spells'){
    e.preventDefault();e.stopImmediatePropagation();state.focus='schools';drawMagic();
 }
},true);
let requestedCategory28=state.category;
function highlightCategory28(category){for(const b of document.querySelectorAll('.magic61-category')){const active=Number(b.dataset.magicCategory)===category;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));}window.OuroborosTabWater62?.decorate();}
function selectCategory(category,enter=false){if(archiveOpen62)return;
category=(category+categories61.length)%categories61.length;requestedCategory28=category;highlightCategory28(category);
if(window.OuroborosMorph62 && !OuroborosMorph62.isForwarding() && (category!==state.category||OuroborosMorph62.state.active)){OuroborosMorph62.action(()=>selectCategory(category,enter),'category',{keepFrames:(state.tab===3)===(categories61[category][2]===3),journalPanels:true});return;}
category=(category+categories61.length)%categories61.length;const changed=category!==state.category;if(changed){
 savedCategories46.set(state.category,state.selected[state.tab]);
 document.dispatchEvent(new CustomEvent('ouroboros-category-before-change'));
}
state.category=category;if(enter)state.focus='spells';const entry=categories61[category];state.tab=entry[2];
if(changed)state.selected[state.tab]=savedCategories46.get(category)??-1;state.school=entry[3];state.page=state.description=0;state.search='';drawMagic();if(changed)document.dispatchEvent(new CustomEvent('ouroboros-category-change'));}
function selectTab(tab){selectCategory([0,6,5,7][(tab+4)%4]);}
function step(direction){if(current!=='inventory'||invTab!=='MAGIC'||!$('popup').hidden||document.activeElement?.matches('input,textarea,select'))return;const order=[0,1,2,3,4,5,6,7,8],at=order.indexOf(requestedCategory28);state.focus='schools';selectCategory(order[(Math.max(0,at)+(direction<0?-1:1)+order.length)%order.length]);}
function drawNativeHandoff(){
 const page=$('nativePage');page.hidden=true;
 if(page.childNodes.length)page.replaceChildren();
 mountedMagic52=null;
}
let previousMagicTab68='';const original=renderInvTabs;renderInvTabs=function(){if(invTab==='EFFECTS'){invTab='MAGIC';state.tab=3;state.category=7;}if(invTab==='MAGIC'&&previousMagicTab68!==invTab)state.focus='spells';previousMagicTab68=invTab;original();if(invTab==='MAGIC'){
 ensureMagic();
 }else if(invTab==='MAP'||invTab==='PERK TREE')drawNativeHandoff();$('inventoryPrompts').hidden=invTab!=='INVENTORY';};
const priorPrompts=updatePrompts;updatePrompts=function(){priorPrompts();if(invTab==='MAGIC')ensureMagic();};
const originalScene=showScene;showScene=function(name){closeArchive62(false);originalScene(name);if(name==='inventory'&&invTab==='MAGIC')ensureMagic();};
function equip(left){
 if(state.focus!=='spells'||state.tab===3 || !filtered().length)return;
 if(current!=='inventory'||invTab!=='MAGIC'||state.tab===3||!$('popup').hidden||document.activeElement?.matches('input,textarea,select'))return;
 const entry=all[state.tab][state.selected[state.tab]];if(!entry||forgotten62.has(archiveKey62(state.tab,entry)))return;
 const slot=state.tab===0?(left?'left':'right'):'voice';
 state.lastEquip={name:entry.name,slot};
 notify('Preview: '+entry.name+' · '+slot+'. Skyrim equips the actual record.');
}
document.addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat)equip(false);});
const previous=new Map();function poll(){const present=new Set();for(const p of navigator.getGamepads?.()||[]){
 if(!p||p.mapping!=='standard')continue;present.add(p.index);
 const now=[6,7,12,13,0,1].map(i=>!!p.buttons[i]?.pressed),old=previous.get(p.index)||[false,false,false,false,false,false];
 if(!window.OuroborosReference34&&document.visibilityState==='visible'&&promptDevice==='gamepad'){
  if(state.focus==='spells'){if(now[0]&&!old[0])equip(true);if(now[1]&&!old[1])equip(false);}
  if(now[2]&&!old[2]&&!now[3]){state.focus==='schools'?step(-1):moveSelection34(-1)}
  if(now[3]&&!old[3]&&!now[2]){state.focus==='schools'?step(1):moveSelection34(1)}
  if(now[4]&&!old[4]&&state.focus==='schools'){state.focus='spells';drawMagic();}
  if(now[5]&&!old[5]&&state.focus==='spells'){state.focus='schools';drawMagic();}
 }previous.set(p.index,now);
}for(const id of previous.keys())if(!present.has(id))previous.delete(id);requestAnimationFrame(poll);}requestAnimationFrame(poll);
previewFidelity.inventory='Production layout/materials · Offline sample values · Skyrim supplies live 3D models and original dragon-script glyphs';
function moveSelection34(delta){
 if(state.focus!=='spells'||archiveOpen62||OuroborosMorph62.state.active)return;
 const list=filtered();if(!list.length)return;
 let i=list.findIndex(e=>all[state.tab].indexOf(e)===state.selected[state.tab]);i=Math.max(0,Math.min(list.length-1,i+delta));
 state.selected[state.tab]=all[state.tab].indexOf(list[i]);state.page=Math.floor(i/6);state.description=0;drawMagic();
}
window.OuroborosMagic61={revision:'R68',moveSelection:moveSelection34,favourite(){const e=all[state.tab][state.selected[state.tab]];if(state.tab===3||!e||!filtered().includes(e))return;const key=keyOf(e);if(state.favourites.has(key))state.favourites.delete(key);else state.favourites.add(key);drawMagic();},forget(){const e=all[state.tab][state.selected[state.tab]];if(state.tab<2&&filtered().includes(e))confirmForget62(e)},toggleFilter(){if(state.tab===3)return;state.onlyFavourites=!state.onlyFavourites;state.selected[state.tab]=-1;state.description=0;drawMagic();},state,categories:categories61,selectCategory,selectTab,step,equip,draw:drawMagic,fitFrames,records:all,spellManager:{forgotten:forgotten62,get isOpen(){return archiveOpen62},open:openArchive62,close:closeArchive62}};window.OuroborosMagic42=window.OuroborosMagic61;renderInvTabs();updateFidelityNote();
})();
