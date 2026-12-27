/* R37: supplied Journal, Dialogue, Confirmation and Loading composition.
   Existing live controls, event handlers, prompts and morph owners are kept. */
(()=>{'use strict';
const style=document.createElement('style');style.id='reference-screens-r37';style.textContent=`
@font-face{font-display:swap;font-family:ReferenceSerif37;src:url('../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_fonts/OUROBOROS_REFERENCE_SERIF.ttf')}
#scene-pause *,#scene-loading .level-banner *,#scene-loading .location-banner,#scene-loading .load-caption *,#scene-dialogue .choices *,#scene-dialogue .exitbox *,#scene-messages *,#popup *{font-family:ReferenceSerif37,Georgia,serif!important;font-weight:400!important;letter-spacing:0!important}
[data-reference37]{isolation:isolate;background:none!important;border:0!important;border-image:none!important;box-shadow:none!important}
[data-reference37]:before,[data-reference37]:after{display:none!important}
[data-reference37]>.selection48-border,[data-reference37]>.control47-frame,[data-reference37]>.joined-frame22,[data-reference37]>.hooked-frame-r25,[data-reference37]>.component-book64,[data-reference37]>.book62-loading,[data-reference37]>.book59-surface,[data-reference37]>.fit52-layer,[data-reference37]>.menu-skin,[data-reference37]>.pause-frame44,[data-reference37]>.pause-footer44,[data-reference37]>.pause-skin,[data-reference37]>.loading-tip-frame,[data-reference37]>.surface47,[data-reference37]>.engraved-label50{display:none!important}
.reference-frame37{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-2}
[data-reference37]>.water-caustics37{z-index:-1!important}
#scene-pause .pause-shell{left:10px!important;top:11px!important;width:1260px!important;height:698px!important;padding:0!important}
#scene-pause .pause-head,#scene-pause .pause-content,#scene-pause .pause-foot{z-index:2!important}
#scene-pause .pause-head{position:absolute;left:27px;right:27px;top:15px;height:66px;padding:0 10px 17px!important;border:0!important;font-size:18px!important}
#scene-pause .pause-head:after,#scene-pause .pause-foot:before{content:'';position:absolute;left:-16px;right:-16px;height:3px;background:linear-gradient(#b8c5cc,#21252b 48%,#818990);pointer-events:none}
#scene-pause .pause-head:after{bottom:0;display:block!important;z-index:2}
#scene-pause .pause-tabs{gap:16px}
#scene-pause #pauseTabs button{height:45px;min-width:166px;padding:8px 14px;font-size:19px!important;position:relative;background:none!important;zoom:1!important;transform:none}
#scene-pause #pauseTabs button[data-reference37]>.reference-frame37{display:block!important}
#scene-pause .pause-content{position:absolute;left:25px;right:26px;top:106px;bottom:105px;margin:0!important;display:grid;grid-template-columns:374px minmax(0,1fr)!important;gap:40px!important}
#scene-pause .fix36-scroll-shell{height:100%!important;min-height:0!important;position:relative}
#scene-pause .pause-sidebar{height:100%!important;max-height:100%!important;padding:20px 34px 18px 17px!important;gap:1px!important;border:0!important;overflow-y:auto}
#scene-pause[data-pause-tab] #pauseSide button{font-size:21px!important;min-height:46px!important;padding:10px 20px!important;position:relative;flex:none;background:none!important;border:0!important}
#scene-pause #pauseSide .tracked-knot42{right:10px;width:21px;height:21px}
#scene-pause #pauseSide button:not(.active)>.reference-frame37{display:none!important}
#scene-pause .fix36-scrollbar{right:12px!important;top:27px!important;bottom:27px!important;width:10px!important;filter:none!important}
#scene-pause .pause-right{padding:32px 12px 0!important;min-width:0;min-height:0!important}
#scene-pause .quest-heading{isolation:auto!important;height:76px!important;position:relative;margin:0 0 22px!important}
#scene-pause .quest-heading img{display:none!important;position:absolute;inset:0;width:100%!important;height:62px!important;object-fit:fill}
#scene-pause .quest-heading h2{transform:none!important;position:relative;display:flex;align-items:center;justify-content:center;inset:auto!important;height:62px!important;width:100%!important;margin:0!important;font-size:28px!important;padding:0 120px!important;background:none!important}
#scene-pause #pauseRight h3{font-size:28px!important;line-height:1.4;margin:18px 0 22px;font-weight:400}
#scene-pause #pauseRight p{font-size:20px!important;line-height:1.55!important;max-width:none}
#scene-pause .pause-foot{left:28px!important;right:28px!important;bottom:20px!important;height:47px;align-items:center;font-size:22px}
#scene-pause .pause-foot:before{top:-18px}
#scene-pause .pause-foot button,#scene-dialogue .exitbox button{position:relative;background:none!important;border:0!important;padding:4px 10px!important;font-size:21px!important}
#scene-pause .pause-foot button:before,#scene-pause .pause-foot button:after,#scene-dialogue .exitbox button:before,#scene-dialogue .exitbox button:after{display:none!important}
#scene-pause .pause-foot .keyline{gap:18px!important}
#scene-pause .pause-foot button>canvas,#scene-pause .pause-foot .surface47,#scene-dialogue .exitbox .surface47,#scene-dialogue .exitbox .hooked-frame-r25{display:none!important}
#scene-pause .pause-foot .key,#scene-dialogue .exitbox .key,.loading-prompts59 .key{border:0!important;background:none!important;box-shadow:none!important;padding:0 6px!important;font:14px ReferenceSerif37!important;min-width:0!important}
#scene-loading>.review-background-r7,#scene-loading>.dynamic-sunlight-r13{display:none!important}
#scene-loading>.loading-outer{visibility:visible!important;display:block!important;inset:0!important;z-index:0;pointer-events:none}
#scene-loading>.loading-outer>.reference-frame37{z-index:0}
#screen #scene-loading>.loading-outer>.reference-frame37[data-knot-finish]{filter:none}
#scene-loading .level-banner{left:44px!important;top:38px!important;width:305px!important;height:60px!important;padding:8px 18px!important;z-index:2}
#scene-loading .level-banner label{justify-content:center!important;gap:12px;font-size:24px!important;height:31px}
#scene-loading .level-banner .xp-track{position:absolute;left:19px;right:19px;bottom:-3px;margin:0!important;height:15px!important;overflow:visible}
#scene-loading .level-banner .xp-value{font-size:14px!important;line-height:15px!important}
#scene-loading .location-banner{left:auto!important;right:43px!important;top:40px!important;width:300px!important;height:48px!important;padding:8px 18px!important;text-align:center;font-size:24px!important;z-index:2}
#scene-loading .load-object{left:575px!important;top:237px!important;width:130px!important;height:192px!important;z-index:2!important}
#scene-loading .load-caption{left:794px!important;top:240px!important;width:443px!important;height:190px!important;z-index:2}
#scene-loading .loading-tip-text{left:28px!important;top:30px!important;width:387px!important;height:106px!important;font-size:18px!important;line-height:1.45!important;text-align:left}
#scene-loading .loading-tip-text>span{font:18px/1.45 ReferenceSerif37!important}
#scene-loading .loading-tip-text>span:first-line{font-size:22px}
#scene-loading .loading-prompts59{left:34px!important;right:34px!important;top:auto!important;bottom:24px!important;height:23px!important;font-size:17px!important}
#scene-loading .lake48{right:58px!important;bottom:46px!important;z-index:2}
#scene-dialogue .choices{left:853px!important;top:332px!important;width:388px!important;height:210px!important;padding:20px 24px!important;font-size:21px!important}
#scene-dialogue .choice-list{height:169px!important;gap:1px}
#scene-dialogue .choice-list button{height:40px!important;min-height:40px!important;max-height:40px;line-height:1.1!important;padding:8px 12px!important;border:0!important;background:none!important;font-size:18px!important;white-space:nowrap;position:relative}
#screen #choiceList{--reply-metal61:rgb(190,195,196);--reply-metal-dark61:rgb(93,98,100);--reply-wash61:rgba(163,173,177,.23)}
html[data-review-edition=crimson] #screen #choiceList{--reply-metal61:rgb(184,26,38);--reply-metal-dark61:rgb(84,10,16);--reply-wash61:rgba(138,14,24,.36)}
#screen #choiceList .dialogue-reply{box-sizing:border-box;flex:none;text-align:left;color:#d7d5d0;box-shadow:none!important;text-shadow:none!important;filter:none!important;transform:none!important;outline:none;overflow:hidden}
#screen #choiceList .dialogue-reply.active{color:#fffaf0;background:linear-gradient(90deg,var(--reply-wash61),transparent 95%) 0 50%/100% calc(100% - 4px) no-repeat!important}
#screen #choiceList .dialogue-reply.active::before{content:"";display:block!important;position:absolute;inset:4px auto 4px 0;width:3px;background:linear-gradient(to right,var(--reply-metal61) 0 60%,var(--reply-metal-dark61) 60%);pointer-events:none}
#screen #choiceList .dialogue-reply::after{content:none!important}
#scene-dialogue .exitbox{left:20px!important;bottom:19px!important;top:auto!important;width:390px!important;height:35px!important;justify-content:flex-start!important;gap:20px!important;padding:0!important;isolation:isolate}
#scene-dialogue .exitbox:before,#scene-dialogue .exitbox:after{display:none!important}
#scene-dialogue .exitbox button{width:auto!important;height:35px!important;flex:none!important}
#scene-messages .sample-message{left:135px!important;top:124px!important;width:1010px!important;height:470px!important;padding:90px 75px!important;gap:62px!important}
#scene-messages .sample-message p{font-size:34px!important;line-height:1.4!important;max-height:190px}
#scene-messages .sample-message .keyline{justify-content:space-evenly;width:100%;gap:90px}
#scene-messages .sample-message .keyline button{position:relative;font-size:36px!important;background:none!important;border:0!important;min-width:140px}
#scene-messages .sample-message .keyline .key{font-size:16px!important;margin-right:14px}
#scene-messages .sample-message .keyline button:before,#scene-messages .sample-message .keyline button:after,#scene-messages .sample-message .surface47,#scene-messages .sample-message .hooked-frame-r25{display:none!important}
#popup{padding:50px 55px!important;gap:30px!important}#popup p{font-size:24px!important;line-height:1.5!important}#popup .buttons button{font-size:24px!important;background:none!important;border:0!important;position:relative}#popup .buttons button:before,#popup .buttons button:after,#popup .surface47,#popup .hooked-frame-r25{display:none!important}
#scene-pause #pauseTabs button>img,#scene-pause #pauseTabs button>.surface47{display:none!important}
#scene-pause #pauseTabs button>.reference-tab-copy37{color:#f4f4f1!important;font:19px ReferenceSerif37!important;text-transform:uppercase;position:relative;z-index:2;display:block!important}
#scene-pause .quest-heading>.quest-frame-r27,#scene-pause .quest-heading:before,#scene-pause .quest-heading:after,#scene-pause .quest-heading>.component-book64,#scene-pause .quest-heading>.joined-frame22,#scene-pause .quest-heading>.hooked-frame-r25{display:none!important}
#scene-pause .pause-foot .control47-frame,#scene-pause .pause-foot .selection48-border,#scene-pause .pause-level>*:not(.key),#scene-dialogue .exitbox .component-book64,#scene-dialogue .exitbox .fit52-layer,#scene-dialogue .exitbox .control47-frame,#scene-dialogue .exitbox .selection48-border,#scene-messages .keyline .control47-frame,#scene-messages .keyline .selection48-border,#popup .control47-frame,#popup .selection48-border{display:none!important}
#scene-pause .pause-level{background:none!important;border:0!important;box-shadow:none!important;font:22px ReferenceSerif37!important}
#scene-pause .pause-level:before,#scene-pause .pause-level:after{display:none!important}
#scene-pause .pause-foot button,#scene-dialogue .exitbox button,#scene-messages .keyline button,#popup .buttons button{box-shadow:none!important;border-radius:0!important}
#scene-pause .pause-foot button:is(:hover,:focus-visible),#scene-dialogue .exitbox button:is(:hover,:focus-visible),#scene-messages .keyline button:is(:hover,:focus-visible),#popup .buttons button:is(:hover,:focus-visible){text-shadow:0 -5px 10px #b3d3ed,0 5px 10px #b3d3ed;transform:scale(1.06)}
html[data-review-edition=crimson] .reference-frame37{filter:sepia(.22) saturate(1.2)}
`;
document.head.append(style);
const fontReady37=document.fonts.load('20px ReferenceSerif37').catch(()=>[]);
const ornamentFilter=document.createElementNS('http://www.w3.org/2000/svg','svg');ornamentFilter.setAttribute('aria-hidden','true');ornamentFilter.style.cssText='position:absolute;width:0;height:0;pointer-events:none';ornamentFilter.innerHTML='<defs><filter id="reference-ornament-alpha37" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 .4252 1.4304 .1444 0 -.16"/></filter></defs>';document.body.append(ornamentFilter);
const sizes=new WeakMap();
// Draw the actual outer frame decoded from the installed loading movie.
const loadingRim = new Image();
loadingRim.addEventListener('load',()=>skin(document.querySelector('#scene-loading .loading-outer'),'loading',false,.72));
const loadingFinish = /Crimson/i.test(location.pathname) ? 'crimson' : 'silver';
if(window.OuroborosBookCovers?.catalogue?.version!==3)loadingRim.src='art-r60/knot-loading-'+loadingFinish+'.png';
function skin(node,type,fill=false,scale=.75,light=false){
 if(!node)return;
 if(window.OuroborosBookCovers?.catalogue?.version===3&&node.matches('#scene-dialogue .choices,.sample-message,#popup,#scene-loading .loading-outer')){
  node.dataset.reference37=type;node.querySelector(':scope>.reference-frame37')?.remove();return;
 }
 if(node.closest('#scene-loading')||(window.OuroborosBookCovers&&node.matches('#scene-dialogue .choices,.sample-message,#popup')))fill=false;node.dataset.reference37=type;let c=node.querySelector(':scope>.reference-frame37');if(!c){c=document.createElement('canvas');c.className='reference-frame37';c.ariaHidden='true';node.prepend(c);}
 const useLoadingRim=type==='loading'&&loadingRim.complete&&loadingRim.naturalWidth>0;
 const w=node.clientWidth,h=node.clientHeight,key=[type,w,h,scale,fill,useLoadingRim,OuroborosReferenceArt37.density(c,w,h)].join(':');if(w>0&&h>0&&(sizes.get(node)!==key||!c.dataset.referenceReady)){sizes.set(node,key);
  if(useLoadingRim){
   const density=OuroborosReferenceArt37.density(c,w,h);
   c.width=Math.max(1,Math.round(w*density));c.height=Math.max(1,Math.round(h*density));
   const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(loadingRim,0,0,c.width,c.height);c.dataset.knotFinish=loadingFinish;c.dataset.referenceReady='true';
  }else OuroborosReferenceArt37.paint(c,type,w,h,scale,fill);}
 if(light)OuroborosCaustics37.add(node,{z:-1,strength:.85});
}
function scan(){
 // The connected menu host owns the outer frame.
 skin(document.querySelector('#scene-pause .fix36-scroll-shell')||document.getElementById('pauseSide'),'pause-well46',false,.75);
 for(const [i,n] of [...document.querySelectorAll('#pauseTabs button')].entries()){skin(n,'tab',true,.7);if(!n.querySelector('.reference-tab-copy37')){const label=document.createElement('span');label.className='reference-tab-copy37';label.textContent=['Journal','General stats','System'][i];n.append(label);}}
 // Each journal entry supplies its own native quest-family SVG beside the title.
 for(const n of document.querySelectorAll('#pauseSide button'))skin(n,'pause-choice46',false,.65);
 const loadingBackdrop=document.querySelector('#scene-loading .loading-outer');
 skin(loadingBackdrop,'loading',false,.72);
 skin(document.querySelector('#scene-loading .level-banner'),'banner',false,.75);
 skin(document.querySelector('#scene-loading .location-banner'),'banner',false,.75);
 skin(document.querySelector('#scene-loading .load-caption'),'tip',false,.75);
 skin(document.querySelector('#scene-dialogue .choices'),'choices',true,.75);
 skin(document.querySelector('.sample-message'),'modal',true,.8);skin(document.getElementById('popup'),'modal',true,.55);
 OuroborosCaustics37.sync();
}
let pending=false;function refresh(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;scan()});}
window.addEventListener('ouroboros-book-cover-changed',refresh);
const prevShow=showScene;showScene=function(){const r=prevShow.apply(this,arguments);refresh();return r};
const prevPause=renderPause;renderPause=function(){const r=prevPause.apply(this,arguments);refresh();return r};
const prevPopup=popup;popup=function(){const r=prevPopup.apply(this,arguments);refresh();return r};
new ResizeObserver(refresh).observe(document.getElementById('screen'));
new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&!n.matches('.reference-frame37,.water-caustics37,.caustic-metal39'))))refresh()}).observe(document.getElementById('screen'),{childList:true,subtree:true});
OuroborosCaustics37.add(document.getElementById('scene-main'),{z:1});
OuroborosCaustics37.add(document.getElementById('scene-loading'),{z:1});
OuroborosCaustics37.add(document.getElementById('titleReference35'),{z:1});
document.querySelector('.brand b').textContent='FIX 62 R37';
if(window.__previewDelivery)window.__previewDelivery.revision='R37';
window.OuroborosReferenceScreens37={refresh,skin,fontReady:fontReady37};scan();
})();
