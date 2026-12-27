/* Fix60: same compact main navigation and companion copy as the SWF. */
(()=>{'use strict';
const scene=document.getElementById('scene-main'),load=document.getElementById('mainLoad'),popup=document.getElementById('popup');
const settings=document.createElement('button');settings.dataset.main='settings';settings.textContent='Settings';
const quit=scene.querySelector('[data-main="quit"]');quit.before(settings);
const buttons=[...scene.querySelectorAll('.main-actions button')],copy=DATA.previewBuild.main_text;
let selected=0,set=copy.default;
const style=document.createElement('style');style.textContent=`
#scene-main .main-actions button{left:124px!important;top:calc(382px + var(--row60)*54px)!important}
#scene-main .main-actions button>img,#scene-main .main-actions button>.surface47,#scene-main .main-actions button>.selection48-border{transform:scale(1)!important;transform-origin:center;backface-visibility:visible;transition:transform .22s cubic-bezier(.33,0,.67,1),opacity .12s linear}
#scene-main:not([data-browsing60]):not([data-modal62]) .main-actions button:not(:disabled):is(:hover,:focus-visible,.active)>img,
#scene-main:not([data-browsing60]):not([data-modal62]) .main-actions button:not(:disabled):is(:hover,:focus-visible,.active)>.surface47,
#scene-main:not([data-browsing60]):not([data-modal62]) .main-actions button:not(:disabled):is(:hover,:focus-visible,.active)>.selection48-border{transform:scale(1.20)!important}
@media(prefers-reduced-motion:reduce){#scene-main .main-actions button>*{transition:none!important}}
#scene-main #mainLoad{left:334px!important;top:310px!important;width:1152px!important;transform:scale(.75);transform-origin:top left}
.main-caption60{position:absolute;left:318px;width:680px;margin:0;font:18px/30px OuroborosPreview,Georgia,serif;color:#dbd7d1;pointer-events:none;z-index:2;text-shadow:0 1px 3px #000}
.main-text-picker60{display:inline-flex;align-items:center;gap:6px;font:12px Arial,sans-serif;white-space:nowrap}.main-text-picker60 select{max-width:155px}
`;
document.head.append(style);
const caption=document.createElement('p');caption.className='main-caption60';caption.id='mainCaption60';caption.setAttribute('aria-live','polite');scene.append(caption);
const picker=document.createElement('label');picker.className='main-text-picker60';picker.textContent='Menu text ';
const select=document.createElement('select');select.id='mainTextSet60';select.setAttribute('aria-label','Main-menu companion text');
for(const item of copy.sets){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;select.append(option)}select.value=set;picker.append(select);(document.getElementById('previewGlobalTools')||document.querySelector('.top-actions')).prepend(picker);
const settingsLines={journey:'Shape the realm to your liking',road:'Tend your gear before the road ahead',veil:'Attune the weave of shadow and sight',embers:'Trim the flame before you walk',poe:'From a wild weird clime that lieth, sublime',off:''};
function sync(){
 const browsing=!load.hidden;scene.toggleAttribute('data-browsing60',browsing);
 scene.toggleAttribute('data-modal62',!popup.hidden);
 const lines=copy.sets.find(s=>s.id===set).lines;
 const key=buttons[selected].dataset.main;
 const line=key==='settings'?(settingsLines[set]??''):(lines[{continue:0,new:1,load:2,quit:3}[key]]||'');
 caption.textContent=line;caption.style.top='441px';
 caption.hidden=current!=='main'||browsing||!popup.hidden||!line||buttons[selected].disabled;
 for(const [i,b] of buttons.entries()){b.style.setProperty('--row60',i);{b.classList.toggle('selected',i===selected);b.classList.toggle('active',i===selected)}b.setAttribute('aria-describedby','mainCaption60')}
}
select.addEventListener('change',()=>{set=select.value;sync()});
for(const [i,b] of buttons.entries()){
 b.addEventListener('pointerenter',()=>{if(load.hidden){selected=i;sync();}});
 b.addEventListener('mouseenter',()=>{if(load.hidden){selected=i;sync();}});
 b.addEventListener('focus',()=>{if(load.hidden){selected=i;sync();}});
 b.addEventListener('click',()=>{selected=i;sync();});
}
function move(direction){for(let j=1;j<=buttons.length;j++){const i=(selected+direction*j+buttons.length*2)%buttons.length;if(!buttons[i].disabled){selected=i;buttons[i].focus();sync();break}}}
document.addEventListener('keydown',e=>{
 if(current!=='main'||scene.hasAttribute('data-portal-settings')||!load.hidden||!popup.hidden||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
 if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();move(['ArrowDown','ArrowRight'].includes(e.key)?1:-1)}
},true);
new MutationObserver(sync).observe(load,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(sync).observe(popup,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:['hidden']});
document.getElementById('mainArt').setAttribute('aria-label','Silver and crimson Skyrim emblem above compact left-hand navigation on etched black stone');
window.OuroborosMain60={sync,move,choose(id){if(!copy.sets.some(s=>s.id===id))throw Error('Unknown text set');set=id;select.value=id;sync()},get selected(){return selected},get textSet(){return set}};
sync();
})();
