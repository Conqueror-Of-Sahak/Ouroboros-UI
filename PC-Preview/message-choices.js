/* Compact, content-sized confirmations. Native callbacks keep ownership of actions. */
(()=>{
'use strict';
const screen=document.getElementById('screen'),popup=document.getElementById('popup');
const sample=document.querySelector('#scene-messages .sample-message');
if(!screen||!popup||!sample)return;
const style=document.createElement('style');style.textContent=`
#screen :is(#popup:not(.actions34):not(.spell-archive62),.sample-message){
 left:50%!important;top:50%!important;transform:translate(-50%,-50%)!important;
 width:570px!important;max-width:calc(100% - 80px)!important;height:auto!important;min-height:0!important;
 max-height:560px!important;padding:29px 30px 22px!important;display:flex;flex-direction:column;gap:19px;
 background:linear-gradient(#090b0df2,#0b0c0df5),var(--leather) center/auto!important;
 border:0!important;border-radius:0!important;box-shadow:0 8px 22px #0008!important;
 text-align:center;isolation:isolate;
}
#screen :is(#popup:not(.actions34):not(.spell-archive62),.sample-message):is([hidden]){display:none!important}
#screen :is(#popup:not(.actions34):not(.spell-archive62),.sample-message)>:is(.menu-skin,.component-book64,.fit52-layer,.reference-frame37,.surface47,.perimeter46),
#screen :is(#popup:not(.actions34):not(.spell-archive62),.sample-message)::before,
#screen :is(#popup:not(.actions34):not(.spell-archive62),.sample-message)::after{display:none!important}
#screen .choice-metal{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;opacity:.82}
#screen #popupTitle{font:25px/1.2 OuroborosPreview,serif!important;letter-spacing:.6px;margin:0!important}
#screen :is(#popupText,#messageText){font:21px/1.5 OuroborosPreview,serif!important;margin:0!important;min-height:0!important;max-height:310px!important;overflow:auto;white-space:pre-line;color:#e4e1d8}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline){
 display:flex!important;position:relative!important;justify-content:center!important;gap:8px!important;
 width:100%;padding-top:16px;border-top:1px solid #6867608c;flex-wrap:wrap
}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline)>button{
 position:relative!important;flex:1 1 120px!important;min-width:110px!important;min-height:43px;
 padding:9px 20px!important;background:linear-gradient(180deg,#292b2b9c,#101112)!important;
 border:0!important;border-radius:0!important;color:#c6c6bf;box-shadow:none!important;
 font:21px/1.2 OuroborosPreview,serif!important;transform:none!important;outline:0!important;
 filter:none!important;opacity:1!important;isolation:isolate;overflow:hidden;
 transition:color .18s!important;
}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline)>button:is(:hover,:focus-visible,.choice-current){
 color:#fff6dd;text-shadow:0 1px #000!important;
}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline)>button::after{
 content:'';display:block!important;position:absolute;inset:8px!important;width:auto!important;height:auto!important;
 background:linear-gradient(180deg,#82998c38,#77948822)!important;opacity:0;pointer-events:none;z-index:0;
 border:0!important;box-shadow:none!important;filter:none!important;transform:none!important;
 transition:opacity .18s!important;
}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline)>button:is(:hover,:focus-visible,.choice-current)::after{opacity:1}
#screen .choice-label{position:relative;z-index:2}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline)>button>.choice-metal{
 opacity:.82!important;transition:none!important;
}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline)>button::before{
 content:'◆';position:absolute;left:12px;top:50%;transform:translateY(-50%);font:9px Georgia;color:#d8dccf;opacity:0;z-index:2
}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline)>button:is(:hover,:focus-visible,.choice-current)::before{opacity:1}
#screen :is(#popup:not(.actions34):not(.spell-archive62) .buttons,.sample-message .keyline)>button>:not(.choice-label):not(.choice-metal){display:none!important}
#screen :is(#popup:not(.actions34):not(.spell-archive62),.sample-message) :is(.key,.key34,[data-key],.pad-glyph,.control-prompt){display:none!important}
html[data-weathered-finish=crimson] #screen .choice-metal{filter:grayscale(1) url(#wireCrimson44) saturate(1.1) brightness(.85)}
`;document.head.append(style);
function choices(panel){return [...panel.querySelectorAll('.buttons>button,.keyline>button')].filter(b=>!b.disabled&&b.getClientRects().length);}
function frame(node,side){let c=node.querySelector(':scope>.choice-metal');if(!c){c=document.createElement('canvas');c.className='choice-metal';node.append(c)}
 const w=node.clientWidth,h=node.clientHeight;if(w&&h)window.OuroborosInventoryFrame31?.paintCanvas(c,w,h,side);}
function decorate(panel){
 if(panel.classList.contains('actions34')||panel.classList.contains('spell-archive62'))return;
 for(const button of panel.querySelectorAll('.buttons>button,.keyline>button')){
  let label=button.querySelector('.choice-label');if(!label){label=document.createElement('span');label.className='choice-label';
   label.textContent=/No$/.test(button.id)?'No':/Yes$/.test(button.id)?'Yes':button.textContent.trim();
   for(const n of [...button.childNodes])if(n.nodeType===3)n.remove();button.append(label);}
  frame(button,8);
 }
 frame(panel,17);
}
const panels=[popup,sample];const resize=new ResizeObserver(es=>{for(const e of es)decorate(e.target)});panels.forEach(p=>resize.observe(p));
function active(){return !popup.hidden&&!popup.classList.contains('actions34')&&!popup.classList.contains('spell-archive62')?popup:!document.getElementById('scene-messages').hidden?sample:null;}
function pick(panel,index,focus=true){const buttons=choices(panel);if(!buttons.length)return;index=(index+buttons.length)%buttons.length;
 buttons.forEach((b,i)=>b.classList.toggle('choice-current',i===index));if(focus)buttons[index].focus({preventScroll:true});return buttons[index];}
let owner=null,last=0,padState=[];
function sync(){const panel=active();if(panel!==owner){owner=panel;if(panel){decorate(panel);const bs=choices(panel);pick(panel,Math.max(0,bs.findIndex(b=>/No$/.test(b.id))),false);}}}
new MutationObserver(sync).observe(popup,{attributes:true,attributeFilter:['hidden','class']});
window.addEventListener('ouroboros-route-changed',sync);
for(const panel of panels)panel.addEventListener('pointerover',e=>{const button=e.target.closest('button');if(button)pick(panel,choices(panel).indexOf(button),false)});
function move(delta){const p=active();if(!p)return false;const bs=choices(p),i=bs.findIndex(b=>b.classList.contains('choice-current'));pick(p,(i<0?0:i)+delta);return true;}
window.addEventListener('keydown',e=>{sync();const p=active();if(!p||screen.hasAttribute('aria-busy'))return;
 if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key)){move(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);e.preventDefault();e.stopImmediatePropagation();}
 else if(e.key==='Enter'||e.key===' '){const bs=choices(p);(bs.find(b=>b.classList.contains('choice-current'))||bs[0])?.click();e.preventDefault();e.stopImmediatePropagation();}
},true);
function tick(now){sync();const p=active(),pad=typeof navigator.getGamepads==='function'?[...navigator.getGamepads()].find(Boolean):null;
 const down=pad?pad.buttons.map(b=>b.pressed):[];
 if(p&&document.getElementById('promptMode')?.value==='gamepad'&&!screen.hasAttribute('aria-busy')){
  const direction=down[14]||down[12]?-1:down[15]||down[13]?1:0;
  if(direction&&(now-last>210||[12,13,14,15].some(k=>down[k]&&!padState[k]))){move(direction);last=now;}
  if(down[0]&&!padState[0]){const bs=choices(p);(bs.find(b=>b.classList.contains('choice-current'))||bs[0])?.click();}
  if(down[1]&&!padState[1])choices(p).find(b=>/No$/.test(b.id))?.click();
 }
 padState=down;requestAnimationFrame(tick);
}
requestAnimationFrame(tick);panels.forEach(decorate);
window.OuroborosMessageChoices={move,choices,active};
})();
