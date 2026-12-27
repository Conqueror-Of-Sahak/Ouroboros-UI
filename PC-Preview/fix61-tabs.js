/* Painted navigation only. Existing panels, frames and main menu stay intact. */
(()=>{'use strict';
const canvas=document.getElementById('invCanvas'),scene=document.getElementById('scene-inventory'),tabs=document.getElementById('inventoryTabs');
const css=document.createElement('style');css.id='fix61-painted-tabs';css.textContent=`
#scene-inventory #invCanvas #inventoryTabs{top:var(--tabs-top61,2px)!important;height:122px!important;overflow:visible!important}
#scene-inventory #invCanvas #inventoryTabs>button{height:122px!important;overflow:visible!important;background:none!important;border:0!important;--tab-label-top:82;--tab-label-height:40}
#inventoryTabs .painted61>img[class^="engraved-"]{top:82px!important;bottom:auto!important;height:40px!important;object-fit:contain!important}
#inventoryTabs .painted61:before{top:82px!important;bottom:auto!important;height:40px!important;background:none!important}
#inventoryTabs .painted61>.surface47{left:20.923077px!important;top:86px!important;width:130.153846px!important;height:32px!important}
#inventoryTabs .painted61>.tab-icon61{position:absolute;left:22px;top:0;width:128px;height:84px;object-fit:contain;opacity:1;pointer-events:none;z-index:1;filter:none;transform:none;mask-image:linear-gradient(#000 80%,transparent 100%)}
#inventoryTabs .painted61.active>.tab-icon61,#inventoryTabs .painted61:hover>.tab-icon61{opacity:1}
#inventoryTabs .painted61>.tab-mist62{position:absolute;left:31px;top:33px;width:110px;height:55px;object-fit:contain;z-index:0;pointer-events:none;opacity:1;animation:none;transform:none}
#inventoryTabs .painted61.held>.tab-icon61{transform:none}
#scene-inventory #invCanvas #tabLeft,#scene-inventory #invCanvas #tabRight{top:var(--shoulders-top61,88px)!important}
#scene-inventory #invCanvas #tabLeft{left:528.5px!important}
#scene-inventory #invCanvas #tabRight{left:1284.5px!important}
`;document.head.append(css);
const keys=['inventory','magic','skill_tree','map'];
function place(){
 if(window.OuroborosReference34)return;
 const c=getComputedStyle(canvas),top=parseFloat(c.top)||0;
 const scale=new DOMMatrixReadOnly(c.transform==='none'?undefined:c.transform).a||1;
 canvas.style.setProperty('--header-offset62',(top/scale)+'px');
 window.OuroborosMagic61?.fitFrames();
 canvas.style.setProperty('--tabs-top61',(2-top/scale)+'px');
 canvas.style.setProperty('--shoulders-top61',(88-top/scale)+'px');
}
function decorate(){
 [...tabs.children].forEach((b,i)=>{
  if(i>3)return;
  if(!b.dataset.engraved)engraveButton(b,keys[i]);
  b.classList.add('painted61');b.dataset.painted61='true';
  if(!b.querySelector('.tab-icon61')){
   const icon=document.createElement('img');icon.className='tab-icon61';icon.alt='';icon.src=asset('ouroboros_tab_'+keys[i]+'_v061.png');icon.setAttribute('aria-hidden','true');b.prepend(icon);
   const mist=document.createElement("img");mist.className="tab-mist62";mist.alt="";mist.src=asset("ouroboros_tab_mist_v062.png");mist.setAttribute("aria-hidden","true");icon.after(mist);
  }
 });place();
}
// Fix62 owns the menu-pixel transition; this module now only places tabs.
const state={active:false,transitions:0,last:''};
function stop(){window.OuroborosMorph62?.stop()}
function reveal(kind='tab'){window.OuroborosMorph62?.run(kind)}
let lastTab=invTab;const previousTabs=renderInvTabs;
renderInvTabs=function(){previousTabs();decorate();lastTab=invTab;};
const previousScene=showScene;showScene=function(name){const before=current;previousScene(name);place();if(name!=='inventory')stop()};
const previousTools=drawTools;drawTools=function(){previousTools();if(current==='inventory')toolsButton('Replay fog reveal',()=>reveal('open'))};
new MutationObserver(decorate).observe(tabs,{childList:true});
new MutationObserver(place).observe(canvas,{attributes:true,attributeFilter:['class']});
window.addEventListener('resize',place);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.OuroborosTabs61={state,reveal,stop,place,decorate};decorate();drawTools();
})();
