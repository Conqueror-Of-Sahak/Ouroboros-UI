/* R20: passive fixed geometry for selection and missing frame returns. */
(()=>{'use strict';
const style=document.createElement('style');style.textContent=`
#screen .engraved-pressed{visibility:hidden!important;display:none!important}
#screen .engraved-normal{visibility:visible!important;opacity:1!important;transform:none!important}
#screen .engraved-glow{transform:none!important;translate:none!important}
#screen button:is(.active,.selected,[aria-selected="true"],:focus-visible){outline:0!important;box-shadow:none!important}
#screen button:hover:not(:disabled){box-shadow:none!important}
#inventoryTabs button,#screen .magic61-category,#scene-main .main-actions button{transform:none!important}
#screen .scroll-up,#screen .scroll-down{display:none!important}
#screen ::-webkit-scrollbar-button{display:none!important;height:0!important;width:0!important}
.joined-frame22{position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;overflow:hidden}
.joined-frame22>svg{display:block;width:100%;height:100%}
[data-joined-frame22]>.pause-frame44,[data-joined-frame22]>.menu-skin{display:none!important}
.inner-returns20{display:none!important}
`;document.head.append(style);
const records=new WeakMap();
function fit(n,footer=false){
 if(!n)return;const w=n.clientWidth,h=n.clientHeight;if(!w||!h)return;
 const k=[w,h,footer].join(':');let e=n.querySelector(':scope>.joined-frame22');
 if(records.get(n)===k&&e)return;records.set(n,k);n.dataset.joinedFrame22='true';
 n.querySelector(':scope>.inner-returns20')?.remove();
 if(!e){e=document.createElement('i');e.className='joined-frame22';e.setAttribute('aria-hidden','true');n.append(e)}
 e.innerHTML=OuroborosFitted52.housing(w,h,29.45,footer);
}
const resize=new ResizeObserver(()=>scan());
function scan(){for(const [selector,footer]of [['.pause-shell',true],['.sample-message',false],['#scene-dialogue .choices',false]]){const n=document.querySelector(selector);if(n){if(!records.has(n))resize.observe(n);fit(n,footer)}}}
const previous=showScene;showScene=function(){const v=previous.apply(this,arguments);requestAnimationFrame(scan);return v};scan();
new MutationObserver(scan).observe(document.getElementById('screen'),{childList:true,subtree:true});
})();
