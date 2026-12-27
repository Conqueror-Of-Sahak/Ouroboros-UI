/* Exact user-edited book material, separate from opaque frame/text layers. */
(()=>{'use strict';
const $=id=>document.getElementById(id),root=document.documentElement;
root.style.setProperty('--book47',`url("${window.OuroborosOriginal81.url('menu-leather')}")`);
root.style.setProperty('--book47-opacity','1');
const style=document.createElement('style');style.id='fix47-surfaces';style.textContent=`
#scene-inventory .board{background:transparent!important}
#characterPanel46:before,#scene-inventory .side-stats:before,#scene-inventory .bag-frame:before,
.magic42-surface,.quest-card:before,.quest-heading:before,.frame.filled:before{
 background:var(--book47) center/cover no-repeat!important;opacity:var(--book47-opacity)!important;filter:none!important}
.magic42-surface{background-color:transparent!important}
.frame.black:before{background:var(--book47) center/cover no-repeat!important}
.pause-shell:before{content:"";position:absolute;display:block;inset:5px 27px;z-index:-2;background:var(--book47) center/cover no-repeat!important;opacity:var(--book47-opacity)!important}
.choices:before,.sample-message:before,.popup:before{display:block!important;inset:5px 27px!important;z-index:-2}
.pause-skin{display:none}.menu-skin{z-index:-1}.pause-shell{background:transparent}
.quest-heading:before{content:'';position:absolute;inset:3px 12px;z-index:-2}
.quest-heading:after{content:'';position:absolute;inset:0;background:var(--quest47-frame) center/100% 100% no-repeat;z-index:-1}
.quest-card:after{border:0;background:var(--quest47-frame) center/100% 100% no-repeat}
.quest-heading,.quest-card{isolation:isolate}
#scene-main #mainLoad:before{inset:5px 27px!important}
#scene-main #mainLoad:after{content:'';display:block;border:0;background:var(--fix26-main-load) center/100% 100% no-repeat;z-index:4}
.selectable.active:after,.selectable:hover:after{content:'';position:absolute;inset:3px 6px;background:var(--book47) center/cover no-repeat;opacity:var(--book47-opacity);z-index:-2;pointer-events:none}
.magic47-equip-hint{font:17px OuroborosPreview,serif;text-align:center;line-height:1.5}
#scene-dialogue .exitbox{left:864px;width:360px;height:52px;display:flex;gap:16px;justify-content:center;align-items:center}
#scene-dialogue .exitbox button{position:relative;width:160px;height:52px;flex:0 0 160px;padding:0 16px;display:flex;align-items:center;justify-content:center;gap:6px;background:transparent;border:0;border-radius:0;isolation:isolate;font:18px/1 OuroborosPreview;white-space:nowrap}
#scene-dialogue .exitbox button:before{content:'';position:absolute;inset:3px 6px;background:var(--book47) center/cover no-repeat;opacity:var(--book47-opacity);z-index:-2;border:0}
#scene-dialogue .exitbox button:after{content:'';position:absolute;inset:0;background:var(--dialogue47-prompt) center/100% 100% no-repeat;z-index:-1;pointer-events:none}
#dialogueSelect .key,#dialogueExit .key{color:#fff}
#dialogueSelect .key[data-pad-face="A"]{color:#64d666}
#dialogueExit .key[data-pad-face="B"]{color:#ee5056}
#dialogueSelect .key:after,#dialogueExit .key:after{content:' · ';padding-left:6px;color:white}
.engraved-button{isolation:isolate}
.engraved-button .surface47{position:absolute;left:var(--book-left);top:var(--book-top);width:var(--book-width);height:var(--book-height);background:var(--book47) center/cover no-repeat;opacity:var(--book47-opacity);pointer-events:none;z-index:0}
.engraved-button>img{z-index:1}
.surface-control47{isolation:isolate;position:relative;background:none!important;border:0!important}
.surface-control47:before{content:'';position:absolute;inset:3px 6px!important;background:var(--book47) center/cover no-repeat!important;opacity:var(--book47-opacity);border:0!important;z-index:-2;pointer-events:none}
.surface-control47:after{display:none;content:'';position:absolute;inset:0;background:var(--prompt47-frame) center/100% 100% no-repeat;z-index:-1;pointer-events:none}
`;
document.head.append(style);
for(const [n,k] of [['quest47-frame','fix47_quest_frame.svg'],['dialogue47-prompt','fix47_dialogue_exit_frame.svg'],['prompt47-frame','fix47_prompt_frame.svg']])root.style.setProperty('--'+n,`url("${asset(k)}")`);
for(const img of document.querySelectorAll('.menu-skin'))img.src=asset(img.dataset.asset==='dialogue_choices.svg'?'fix47_dialogue_frame.svg':'fix47_message_frame.svg');
const exit=$('dialogueExit'),select=document.createElement('button');select.id='dialogueSelect';select.type='button';
select.innerHTML='<span class="key" data-keyboard="E" data-gamepad="A">E</span> Select';exit.before(select);
select.onclick=()=>{$('choiceList').querySelector('.active')?.click();};
// Material foregrounds retain exact 4:1 letter and cap proportions.
function plaque(w,h){return OuroborosFitted52.plaque(w,h);}

function controls(){
 for(const b of document.querySelectorAll('.engraved-button')){
  if(b.querySelector('.surface47'))continue;
  const panel=document.createElement('i');panel.className='surface47';b.prepend(panel);
  const fit=()=>{const s=Math.min(b.clientWidth/800,b.clientHeight/200),w=800*s,h=200*s;
   const fit=Math.min(w,h*3.6),side=90*h/520,top=52*h/520;
   b.style.setProperty('--book-left',((b.clientWidth-fit)/2+side)+'px');b.style.setProperty('--book-top',((b.clientHeight-h)/2+top)+'px');
   b.style.setProperty('--book-width',(fit-2*side)+'px');b.style.setProperty('--book-height',(h-2*top)+'px');};
  new ResizeObserver(fit).observe(b);fit();
 }
 for(const b of document.querySelectorAll('.keyline button,.inventory-footer button,.popup button,.magic42-filters button,.magic42-pager button,.magic42-actions button,.magic42-trigger,.magic62-archive,.magic62-forget,.magic61-trigger')){
  if(!b.classList.contains('engraved-button')){
   if(!b.__frame47){const position=getComputedStyle(b).position;if(position==='absolute'||position==='fixed')b.style.position=position;}
   b.classList.add('surface-control47');if(b.__frame47)continue;b.__frame47=true;
   const layer=document.createElement('i');layer.className='control47-frame';layer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:-1';b.append(layer);let last='';
   new ResizeObserver(()=>{const w=b.clientWidth,h=b.clientHeight,key=w+':'+h;if(w<=0||h<=0||key===last)return;last=key;layer.innerHTML=plaque(w,h);}).observe(b);
  }
 }
}
const observer=new MutationObserver(controls);observer.observe($('screen'),{subtree:true,childList:true});controls();
const transparency=0;
function setTransparency(){
 root.style.setProperty('--book47-opacity','1');
 for(const frame of document.querySelectorAll('iframe'))try{frame.contentDocument?.documentElement.style.setProperty('--background-opacity','1');}catch{}
}
$('dialogueRuntime').addEventListener('load',setTransparency);
window.OuroborosSurfaces47={setTransparency,getTransparency:()=>0,controls};setTransparency();updatePrompts();drawTools();
})();
