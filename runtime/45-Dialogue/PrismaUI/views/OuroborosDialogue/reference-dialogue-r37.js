/* R43 shared thin Nordic-Gothic speech and portrait framing. The live
   speaker packet, portrait capture rectangle and subtitle behavior are kept. */
(()=>{'use strict';
const css=document.createElement('style');css.textContent=`
@font-face{font-display:swap;font-family:ReferenceSerif37;src:url('assets/OUROBOROS_REFERENCE_SERIF.ttf')}
#dialogue{left:2vw!important;width:62vw!important;bottom:10vh!important;align-items:stretch;gap:12px}
#dialogue .speech{margin:0!important;padding:22px 28px!important;min-height:150px}
#dialogue .speech:before,#dialogue .speech:after,.speech-book64,.pause-housing{display:none!important}
#dialogue h1,#dialogue #subtitle{font-family:ReferenceSerif37,Georgia,serif!important}
#dialogue h1{font-size:clamp(20px,1.71875vw,44px)!important}
#dialogue #subtitle{font-size:clamp(18px,1.40625vw,36px)!important;line-height:1.5!important}
.portrait-frame{left:0!important;flex-basis:13%!important;align-self:flex-end}
.portrait-frame:after{display:none!important}
.portrait-window{inset:4px!important;clip-path:none!important;-webkit-clip-path:none!important}
#portrait{left:0!important;top:0!important;width:100%!important;height:100%!important;object-fit:cover!important;object-position:50% 38%!important}
.speech>canvas,.portrait-frame>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.speech>canvas{z-index:-1}.portrait-frame>canvas{z-index:3}
.subtitle-well{height:4.8em!important}
`;document.head.append(css);document.fonts.load('20px ReferenceSerif37').catch(()=>[]);
// The portrait keeps its approved frame. Speech is owned by the V13 renderer.
const records=[['.portrait-frame','selection',false,.75]].map(([selector,type,fill,scale])=>{const node=document.querySelector(selector),canvas=document.createElement('canvas');canvas.ariaHidden='true';node.prepend(canvas);return{node,canvas,type,fill,scale,key:''};});
function fit(){for(const r of records){const w=r.node.clientWidth,h=r.node.clientHeight,k=[w,h,OuroborosReferenceArt37.density(r.canvas,w,h)].join(':');if(w&&h&&k!==r.key){r.key=k;OuroborosReferenceArt37.paint(r.canvas,r.type,w,h,r.scale,r.fill);}}}
const ro=new ResizeObserver(fit);for(const r of records)ro.observe(r.node);window.OuroborosReferenceDialogue37={fit};
try{if(window.parent!==window){window.parent.addEventListener('resize',fit,{passive:true});window.addEventListener('unload',()=>window.parent.removeEventListener('resize',fit));}}catch{}
fit();
})();
