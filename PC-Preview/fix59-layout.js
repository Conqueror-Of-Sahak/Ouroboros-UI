/* Source Fix59 geometry. This is a browser preview, not an engine render. */
(()=>{'use strict';
const F=OuroborosFitted52,style=document.createElement('style');style.id='fix59-layout';
style.textContent=`
.main-actions button{width:164.736px!important;height:35.776px!important;top:631.632px!important}
.pause-shell:before{display:none!important}
.book59-surface{position:absolute;inset:0;z-index:-2;pointer-events:none;opacity:var(--book47-opacity)}
.book59-surface>svg{width:100%;height:100%;display:block}
#scene-pause .pause-content{grid-template-columns:360px 1fr}
#scene-pause[data-pause-tab="JOURNAL"] #pauseSide button{font-size:21.42px!important}
#scene-loading{background:#000}
#scene-loading>.world{display:none}
#scene-main #mainLoad .keyline{left:80px!important;bottom:28px!important;right:50px;flex-wrap:wrap}
#scene-main .save-shot:before,#scene-main .save-shot:after{display:none!important}
.load-caption .loading-tip-text{left:30px!important;top:18px!important;width:340px!important;height:77px!important}
.loading-prompts59{position:absolute;left:44px;right:44px;top:110px;height:22px;display:flex;justify-content:space-between;align-items:center;font:14px OuroborosPreview,serif}
.loading-prompts59 button{border:0;background:transparent;padding:0 7px;min-height:22px;font:inherit}
#popup{left:280px!important;top:50%!important;transform:translateY(-50%);width:720px!important;height:auto!important;max-height:656px;min-height:200px;padding:32px 46px!important;display:flex;flex-direction:column;gap:18px}
#popupTitle{margin:0;font:24px OuroborosPreview,serif}
#popupText{margin:0;min-height:24px;max-height:440px;overflow:auto;font:19px/1.45 OuroborosPreview,serif;white-space:pre-line}
#popup .buttons{position:static!important;display:flex;justify-content:center!important;gap:20px;flex-wrap:wrap;flex:none}
#popup .buttons button{min-width:138px;flex:none}
.sample-message{padding:32px 44px!important;display:flex;flex-direction:column;justify-content:center;gap:20px}
.sample-message p{margin:0!important;max-height:160px;overflow:auto}
.sample-message .keyline{position:static;flex-wrap:wrap;flex:none}
.pause-foot{bottom:24px!important;left:60px!important;right:60px!important}
.pause-foot .keyline{gap:16px;flex-wrap:wrap}
`;
document.head.append(style);
for(const b of document.querySelectorAll('.main-actions button')){
 const x=parseFloat(getComputedStyle(b).left);
 b.style.left=(x+(253.44-164.736)/2)+'px';
}
function book(w,h){return window.OuroborosBookCovers.svg(w,h);}
const pause=document.querySelector('.pause-shell'),surface=document.createElement('span');
surface.className='book59-surface';surface.setAttribute('aria-hidden','true');pause.prepend(surface);
let bookSize='';new ResizeObserver(()=>{const w=pause.clientWidth,h=pause.clientHeight,key=w+':'+h;if(w>0&&h>0&&key!==bookSize){bookSize=key;surface.innerHTML=book(w,h);}}).observe(pause);
const tip=document.querySelector('.load-caption'),prompts=document.createElement('div');prompts.className='loading-prompts59';
prompts.innerHTML='<button type="button" aria-label="Previous loading tip"><span class="key" data-keyboard="Q" data-gamepad="LT">Q</span> Previous</button><button type="button" aria-label="Next loading tip">Next <span class="key" data-keyboard="R" data-gamepad="RT">R</span></button>';
tip.append(prompts);
const tips=['Mara is the goddess of love and compassion. She has a temple in Riften.','Nirnroot grows near water and gives off a distinctive chime.','A shield can block an attack, leaving an opening to strike.'];let index=0;
for(const [i,b] of [...prompts.children].entries())b.onclick=()=>{index=(index+(i?1:tips.length-1))%tips.length;document.getElementById('loadingTipText').textContent=tips[index];};
updatePrompts();
window.OuroborosLayout59={book,showMissingContent(){
 popup('Missing content','The following content is not present:\n\nExampleQuestExpansion.esp\nExampleWorldPatch.esp\n\nDo you wish to continue loading this save?',()=>{});
}};
})();
