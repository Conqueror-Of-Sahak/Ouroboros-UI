/* One visible plate per control, fixed input layout, artwork-only focus pop. */
(()=>{'use strict';
const style=document.createElement('style');style.id='control-motion-r30';style.textContent=`
#screen button{--control-pop30:1}
#screen button:is(:hover,:focus-visible,.active,.selected,[aria-selected="true"],[aria-pressed="true"]):not(:disabled){--control-pop30:1.08}
#screen .engraved-button>.engraved-normal,#screen .engraved-button>.engraved-glow{scale:calc(.86 * var(--control-pop30))!important;transition:scale .183333s ease,opacity .12s linear;will-change:auto;backface-visibility:visible}
#screen [data-engraved="general_stats"]>.engraved-normal,#screen [data-engraved="general_stats"]>.engraved-glow{scale:calc(.80 * var(--control-pop30))!important}
#screen button>.selection48-border,#screen button>.surface47,#screen button>.control47-frame,#screen button>.category-plate62,#screen button>.component-book64,#screen button>.focus-halo-r27,#screen button>.control-label-r30,#screen .magic61-category>span{scale:var(--control-pop30);transform-origin:center;transition:scale .183333s ease,opacity .125s ease;will-change:auto;backface-visibility:visible}
#screen .main-actions button{--control-pop30:1}
#screen #scene-main:not([data-browsing60]):not([data-modal62]) .main-actions button:is(:hover,:focus-visible,.active):not(:disabled){--control-pop30:1.20}
#screen .main-actions button>.selection48-border{display:none!important}
#screen .engraved-button,#screen .surface-control47{box-shadow:none!important;background-image:none!important;border:0!important;border-image:none!important;outline:0!important}
#screen .engraved-button:before,#screen .engraved-button:after{display:none!important}
#screen .surface-control47:before{display:none!important}
#screen .magic42-row[aria-selected="true"]{box-shadow:none}
#screen .control47-frame,#screen .selection48-border{overflow:visible;filter:none;image-rendering:auto}
.control-label-r30{display:inline-block;pointer-events:none}
@media(prefers-reduced-motion:reduce){#screen button>*{transition:none!important}}
`;document.head.append(style);
let queued=false;
function refresh(){queued=false;
 for(const button of document.querySelectorAll('#screen .surface-control47,#scene-pause button,#popup button')){
  if(button.classList.contains('engraved-button'))continue;
  for(const child of [...button.childNodes])if(child.nodeType===Node.TEXT_NODE&&child.textContent.trim()){
   const label=document.createElement('span');label.className='control-label-r30';child.replaceWith(label);label.append(child);
  }
 }
 window.OuroborosControlFocusR27?.refresh();
}
new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(refresh)}}).observe(document.getElementById('screen'),{childList:true,subtree:true});
refresh();
})();
