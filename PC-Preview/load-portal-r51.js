/* The native counterpart changes only the SaveLoad timeline and portal paint. */
(() => {
'use strict';
const scene=document.getElementById('scene-main'),load=document.getElementById('mainLoad');
if(!scene||!load)return;
const art='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r51/';
const q='#screen #scene-main #mainLoad',rows=document.getElementById('mainSaves'),thumb=load.querySelector('.save-shot');
const css=document.createElement('style');css.textContent=`
#screen #scene-main #mainArt{background-image:url("${art}portal-book.png")!important}
${q}{left:545px!important;top:164px!important;width:920px!important;height:382px!important;transform:scale(.78)!important;transform-origin:top left!important;
 z-index:10!important;padding:0!important;border:0!important;box-shadow:0 5px 19px #000a!important;background:#121414 url("${art}load-cover.png") center/100% 100% no-repeat!important;overflow:hidden!important}
${q}:before,${q}:after,${q}>:not(.load-content):not(.keyline):not(.concept-load-frame69),${q} :is(.surface47,.selection48-border,.joined-frame22,.frame34,.component-book64,.hooked-frame-r25,.control47-frame,.focus-halo-r27){display:none!important}
${q} .load-content{position:absolute!important;display:block!important;inset:0!important;padding:0!important;height:auto!important;width:auto!important}
${q} .load-content>div:first-child{position:absolute;inset:0 auto auto 24px;width:296px;height:313px}
${q} .load-content>div:first-child>div:first-child{position:absolute;top:14px;left:2px;margin:0!important;color:#f0e4ce;font-size:31px!important;line-height:39px!important;letter-spacing:1px}
${q} #mainSaves{position:absolute;left:0;top:81px;width:296px!important;height:207px!important;padding:0 7px 0 0!important;display:block!important;overflow-x:hidden;overflow-y:auto;scrollbar-color:#827867 #111416;scrollbar-width:thin}
${q} #mainSaves button{position:relative;display:block!important;width:100%!important;min-height:28px!important;height:28px!important;margin:0 0 2px!important;padding:0 8px 0 18px!important;overflow:hidden!important;white-space:nowrap;text-overflow:ellipsis;text-align:left;
 color:#dcd9cc!important;background:none!important;border:0!important;box-shadow:none!important;font-size:21px!important;line-height:27px!important;letter-spacing:.14px}
${q} #mainSaves button:before,${q} #mainSaves button:after,${q} .keyline button:before,${q} .keyline button:after{display:none!important}
${q} #mainSaves button:is(.active,:focus-visible,:active){color:#edfaff!important;background:transparent url("${art}load-selection.png") center/100% 100% no-repeat!important;text-shadow:0 0 4px #87bdce65}
${q} #mainSaves button:focus-visible{outline:1px solid #9cb6be;outline-offset:-2px}
${q} .save-shot{position:absolute!important;left:337px;top:88px;width:318px!important;height:181px!important;margin:0!important;border:0!important;box-shadow:none!important;background:radial-gradient(ellipse at 55% 26%,#263136 0,#12191c 55%,#0a0e11)!important;overflow:hidden}
${q} .save-shot:after{content:"";display:block;position:absolute;inset:0;background:url("${art}load-well.png") center/100% 100% no-repeat;pointer-events:none}
${q} .save-shot:before{content:"Save preview";position:absolute;inset:0;display:grid;place-items:center;color:#a5b2b2;font-size:18px;letter-spacing:.8px}
${q} .load-well-r51{position:absolute;inset:0!important;width:100%!important;height:100%!important;background:url("${art}load-well.png") center/100% 100% no-repeat!important;pointer-events:none;z-index:2}
${q} .save-empty-r51{position:absolute;inset:0!important;display:grid!important;place-items:center!important;color:#acb6b6!important;font-family:OuroborosInventoryIronbound,serif!important;font-style:normal!important;font-size:17px!important;letter-spacing:.7px;text-align:center}
${q} .save-shot:before,${q} .save-shot:after{content:none!important}
${q} #shotName{position:absolute;left:13px;right:13px;bottom:11px;height:auto!important;font-size:17px!important;line-height:20px;color:#d6d6c9;text-shadow:0 1px 2px #000}
${q} .save-detail{position:absolute!important;left:676px;top:77px;width:219px!important;height:239px;margin:0!important;overflow:hidden}
${q} .save-detail h2{margin:0 0 10px!important;height:35px;font-size:24px!important;line-height:29px!important;color:#eeeada;border-bottom:1px solid #676351;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${q} .facts{display:grid!important;grid-template-columns:83px minmax(0,1fr)!important;gap:4px 6px!important;font-size:17px!important;line-height:20px!important;align-items:start}
${q} .facts>div{min-width:0;margin:0!important;min-height:29px!important;font-size:18px!important;color:#e4e8e7;text-align:left!important;overflow-wrap:anywhere}
${q} .facts>div:nth-child(odd){color:#b8ad93;font-size:16px!important;letter-spacing:.2px}
${q} .keyline{position:absolute!important;left:31px!important;right:24px!important;top:331px!important;bottom:auto!important;display:flex!important;align-items:center;gap:16px!important;height:36px!important;margin:0!important;flex-wrap:nowrap!important}
${q} .keyline button{min-width:145px!important;height:33px!important;padding:3px 12px!important;display:inline-flex!important;justify-content:center;align-items:center;gap:7px;color:#e4ddc9!important;background:#16191ac9!important;border:1px solid #666050!important;border-radius:1px!important;font-size:17px!important;box-shadow:inset 0 1px 0 #a397702e,0 2px 3px #0008!important}
${q} .keyline button:is(:active,:focus-visible){color:#eafaff!important;border-color:#a4c5cd!important;box-shadow:0 0 7px #6bbbdc75!important}
${q} .keyline .key{font-size:15px!important;color:#a8ccda!important}
#screen #scene-main .main-actions button[data-locked-r51]>.portal-gem49,#screen #scene-main .main-actions button[data-pulse-r51]>.portal-gem49{opacity:1!important;visibility:visible!important;transform:scale(1.09)!important;filter:drop-shadow(0 0 4px #77dcffb3)}
#screen #scene-main .main-actions button[data-pulse-r51]>.portal-gem49{transform:scale(1.16)!important;filter:brightness(1.15) drop-shadow(0 0 8px #83e4ffcc)}
#screen #scene-main .main-actions button:is([data-locked-r51],[data-pulse-r51])>.portal-label49{color:#e0f7ff!important;text-shadow:0 0 7px #6ac5ef9c}
#screen #scene-main[data-child-r51] .main-actions button:not([data-locked-r51])>.portal-gem49{opacity:0!important}
`;document.head.append(css);
// R86: Title screen uses the centered Elden Ring-style intro in title-screen-r17.js.
const intro=document.getElementById('titleReference35');
if(intro)intro.dataset.materialSource='elden-intro-r86';

const rim=document.createElement('i');rim.className='load-well-r51';rim.setAttribute('aria-hidden','true');thumb.append(rim);
const empty=document.createElement('i');empty.className='save-empty-r51';empty.textContent='Save preview';thumb.prepend(empty);
thumb.setAttribute('aria-label','Save screenshot well. The standalone preview has no game capture.');
const buttons=[...scene.querySelectorAll('.main-actions button[data-main]')],popup=document.getElementById('popup'),prefs=document.getElementById('portalSettings49');
let last=null,pulseTimer=0,characterList=false,savedRows=null;
function pulse(b){if(!b||b.disabled)return;last=b;buttons.forEach(n=>n.removeAttribute('data-pulse-r51'));b.setAttribute('data-pulse-r51','');
 clearTimeout(pulseTimer);pulseTimer=setTimeout(()=>b.removeAttribute('data-pulse-r51'),340);}
function sync(){const id=!prefs?.hidden?'settings':!load.hidden?'load':!popup.hidden?last?.dataset.main:null;
 const mainActive=!scene.hidden;scene.toggleAttribute('data-child-r51',Boolean(id)&&mainActive);
 for(const b of buttons){b.toggleAttribute('data-locked-r51',mainActive&&b.dataset.main===id);if(['load','settings'].includes(b.dataset.main))b.setAttribute('aria-expanded',String(b.dataset.main===id&&mainActive));}
 if(load.hidden&&characterList)characters(false);
}
for(const b of buttons){
 b.addEventListener('pointerdown',e=>{if(e.button===0)pulse(b);},true);
 b.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat)pulse(b);},true);
 b.addEventListener('click',()=>{pulse(b);queueMicrotask(sync);},true);
}
for(const n of [load,prefs,popup,scene])if(n)new MutationObserver(sync).observe(n,{attributes:true,attributeFilter:['hidden']});
const headline=load.querySelector('.load-content>div:first-child>div:first-child'),charactersButton=document.getElementById('characters');
function characters(on){
 if(on===characterList)return;characterList=on;
 if(on){savedRows=document.createDocumentFragment();while(rows.firstChild)savedRows.append(rows.firstChild);
  headline.textContent='CHARACTERS';const b=document.createElement('button');b.type='button';b.className='active';b.textContent=load.querySelector('.save-detail h2').textContent;b.onclick=()=>characters(false);rows.append(b);b.focus();
 }else{rows.replaceChildren(savedRows);savedRows=null;headline.textContent='LOAD GAME';if(!load.hidden)rows.querySelector('.active')?.focus();}
}
charactersButton.onclick=()=>characters(!characterList);
window.addEventListener('click',e=>{
 if(characterList&&!load.hidden&&e.target.closest('#loadBack')){e.preventDefault();e.stopImmediatePropagation();characters(false);}
},true);
window.addEventListener('keydown',e=>{
 if(scene.hidden||load.hidden||!popup.hidden||OuroborosMorph62.state.active)return;
 if(characterList&&(e.key==='Escape'||e.key==='Tab')){e.preventDefault();e.stopImmediatePropagation();characters(false);return;}
 if(!characterList&&e.target.closest('#mainSaves')&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();e.stopImmediatePropagation();const all=[...rows.querySelectorAll('button')],i=all.indexOf(document.activeElement);
  const b=all[Math.max(0,Math.min(all.length-1,i+(e.key==='ArrowDown'?1:-1)))];b.click();b.focus();b.scrollIntoView({block:'nearest'});
 }
},true);
sync();
})();
