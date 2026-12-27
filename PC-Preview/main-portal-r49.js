/* Presentation for the native-shaped portal. Title, audio, caustic, pop and
   transition owners keep their existing nodes and clocks. */
(() => {
'use strict';
const scene=document.querySelector('#scene-main'),art=document.querySelector('#mainArt');
if(!scene||!art)return;
const dir='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/';
const source=name=>inventoryMaterial('ouroboros_portal_'+name+'_r49.png');
const plate=inventoryMaterial('ouroboros_portal_r49.png');
const points=[[495,284],[408,378],[360,472],[408,565],[495,658]];
const unit=1280/1672;
const style=document.createElement('style');style.textContent=`
#screen #scene-main #mainArt{position:absolute;inset:0!important;width:100%!important;height:100%!important;background:#000 url("${plate}") center/cover no-repeat!important;opacity:1!important;visibility:visible!important;transform:none!important}
#screen #scene-main #mainArt>:not(canvas),#screen #scene-main>.review-background-r7{display:none!important}
#screen #scene-main .main-actions button[data-main]:before,#screen #scene-main .main-actions button[data-main]:after{content:none!important}
#screen #scene-main .main-actions button[data-main]>.portal-gem49{visibility:visible!important}
#screen #scene-main .main-actions button[data-main]>.caustic-metal39{left:4px!important;top:3px!important;margin:0!important;width:38px!important;height:38px!important;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);opacity:.8}

#screen #scene-main .main-actions{inset:0!important;width:100%!important;height:100%!important;pointer-events:none}
#screen #scene-main .main-actions button[data-main]{width:198px!important;height:44px!important;padding:0!important;pointer-events:auto;display:flex;align-items:center;text-align:left;border:0!important;background:none!important;box-shadow:none!important}
#screen #scene-main .main-actions button[data-main]>:not(.portal-label49):not(.portal-gem49):not(.dynamic-light-r14):not(.caustic-metal39):not(.water-caustics37){display:none!important}
#screen #scene-main .portal-label49{position:absolute;left:49px;top:0;line-height:44px;font-family:Georgia,"Times New Roman",serif!important;font-size:22px!important;letter-spacing:.65px;font-weight:400;color:#e7dfd0;white-space:nowrap;pointer-events:none}
#screen #scene-main .portal-gem49{position:absolute;left:-10px;top:-11px;width:66px;height:66px;opacity:0;pointer-events:none;object-fit:contain;transition:opacity .12s linear,transform .22s cubic-bezier(.33,0,.67,1)}
#screen #scene-main:not([data-browsing60]):not([data-modal62]) .main-actions button.active:not(:disabled)>.portal-gem49{opacity:1}
#screen #scene-main .main-actions button.active .portal-label49{color:#e7f8ff;text-shadow:0 0 11px #68bce8}
#screen #scene-main .main-actions button:disabled .portal-label49{color:#807d79}
#screen #scene-main #mainCaption60{left:528px!important;top:552px!important;width:510px!important;font:normal 15px/1.4 OuroborosReferenceSerif,Georgia,serif!important;color:#bdb7ac!important;letter-spacing:.45px!important}
#screen #scene-main #mainLoad{left:525px!important;top:205px!important;width:945px!important}
#screen #scene-main #portalSettings49{position:absolute;left:530px;top:300px;width:340px;padding:22px;background:#101216f5;color:#e8e3d6;border:1px solid #676a67;font:18px Georgia,serif;z-index:10}
#screen #scene-main #portalSettings49 button{margin:8px 0;background:#202126;color:inherit;border:1px solid #797b74;padding:5px 12px}
#screen #scene-main .portal-label49,#screen #portalSettings49,#screen #portalSettings49 button{font-family:OuroborosReferenceSerif,Georgia,serif!important}
#screen #scene-main .portal-image49{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
@media(prefers-reduced-motion:reduce){#screen #scene-main .portal-gem49{transition:none}}
`;document.head.append(style);
art.setAttribute('aria-label','Weathered Norse portal with the carved Skyrim title');
const captions={continue:'Continue',new:'New Game',load:'Load',settings:'Settings',quit:'Quit'};
const rowIds=Object.keys(captions),labelOffsets=[43,48,62,55,46];
for(const button of scene.querySelectorAll('.main-actions button[data-main]')){
 const id=button.dataset.main,index=rowIds.indexOf(id);if(index<0)continue;
 const [x,y]=points[index];button.style.setProperty('left',(x*unit-22)+'px','important');button.style.setProperty('top',(y*720/941-22)+'px','important');
 for(const c of [...button.childNodes])if(c.nodeType===Node.TEXT_NODE)c.remove();
 const name=document.createElement('span');name.className='portal-label49';name.textContent=captions[id];name.style.left=(22+labelOffsets[index]*unit)+'px';
 const gem=new Image();gem.className='portal-gem49';gem.alt='';gem.src=source('focus');button.append(gem,name);button.setAttribute('aria-label',captions[id]);
}
const settings=scene.querySelector('[data-main="settings"]');
const pane=document.createElement('section');pane.hidden=true;pane.id='portalSettings49';pane.setAttribute('aria-label','Main-menu settings');scene.append(pane);
const heading=document.createElement('strong');heading.textContent='Main-menu settings';
const toggle=document.createElement('button'),back=document.createElement('button');toggle.type=back.type='button';back.textContent='Back';
pane.append(heading,document.createElement('br'),toggle,document.createElement('br'),back);
let on=true;try{on=localStorage.getItem('ouroboros-main-captions')!=='off';}catch{}
function setting(){toggle.textContent='Companion captions · '+(on?'On':'Off');scene.toggleAttribute('data-portal-captions-off',!on);}
const hide=document.createElement('style');hide.textContent='#scene-main[data-portal-captions-off] #mainCaption60,#scene-main[data-portal-settings] #mainCaption60{display:none!important}';document.head.append(hide);
function close(){pane.hidden=true;scene.removeAttribute('data-portal-settings');scene.querySelector('.main-actions').inert=false;settings?.focus();}
settings?.addEventListener('click',()=>{pane.hidden=false;scene.setAttribute('data-portal-settings','');scene.querySelector('.main-actions').inert=true;toggle.focus();});
toggle.onclick=()=>{on=!on;try{localStorage.setItem('ouroboros-main-captions',on?'on':'off');}catch{}setting();};
back.onclick=close;setting();
document.addEventListener('keydown',e=>{if(pane.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}
 else if(['ArrowUp','ArrowDown','Tab'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();const controls=[...pane.querySelectorAll("button,input,select")].filter(n=>!n.disabled),i=controls.indexOf(document.activeElement),step=e.key==="ArrowUp"||(e.key==="Tab"&&e.shiftKey)?-1:1;controls[(i+step+controls.length)%controls.length]?.focus();}},true);
})();
