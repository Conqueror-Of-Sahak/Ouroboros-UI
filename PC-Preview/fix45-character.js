// Browser layout fixture only. Skyrim renders the equipped actor in the native build.
(()=>{
'use strict';
const host=document.getElementById('backpack');
const figure=document.createElement('figure');figure.id='character45';figure.setAttribute('aria-label','Centred character layout preview');
figure.innerHTML=`<svg viewBox="0 0 320 680" role="img" aria-label="Layout mannequin; the game uses your actual equipped character">
<defs><linearGradient id="armour45"><stop stop-color="#33373c"/><stop offset=".37" stop-color="#858d94"/><stop offset=".52" stop-color="#444a51"/><stop offset=".8" stop-color="#acb0b2"/><stop offset="1" stop-color="#252a30"/></linearGradient><linearGradient id="cloth45" x2="1" y2="1"><stop stop-color="#25262c"/><stop offset="1" stop-color="#111217"/></linearGradient></defs>
<ellipse cx="160" cy="652" rx="119" ry="13" fill="#060709" opacity=".55"/>
<g stroke="#24272c" stroke-width="3" stroke-linejoin="round">
<path d="M112 322L89 495L96 625L130 635L153 473L160 377L169 475L189 638L229 626L231 491L208 322Z" fill="url(#cloth45)"/>
<path d="M97 477L138 492L131 592L116 634L93 623L85 558Z M182 492L226 477L233 558L224 623L201 634L186 592Z" fill="url(#armour45)"/>
<path d="M92 614L120 621L132 644L127 656L69 658L65 647Z M200 621L227 614L251 647L250 657L192 656L188 644Z" fill="url(#armour45)"/>
<path d="M86 139L62 167L37 277L44 359L65 368L84 288L110 192 M234 139L258 167L283 277L276 359L255 368L236 288L210 192" fill="url(#cloth45)"/>
<path d="M61 252L87 263L71 338L40 331L32 289Z M233 263L259 252L288 289L280 331L249 338Z" fill="url(#armour45)"/>
<path d="M40 331L70 339L67 377L56 395L41 385L36 365Z M250 339L280 331L284 365L279 385L264 395L253 377Z" fill="url(#armour45)"/>
<path d="M117 117L87 153L105 244L100 320L160 349L220 320L215 244L233 153L203 117Z" fill="url(#armour45)"/>
<path d="M96 264L160 283L224 264L224 288L160 312L96 288Z M101 298L160 318L219 298L220 321L160 343L100 321Z" fill="#292d33"/>
<path d="M117 120L87 124L48 151L58 177L79 190L108 180L129 142Z M203 120L233 124L272 151L262 177L241 190L212 180L191 142Z" fill="url(#armour45)"/>
<path d="M111 323L160 343L209 323L215 411L194 447L160 429L125 447L105 411Z" fill="url(#cloth45)"/>
<path d="M112 331L135 339L128 419L110 409Z M185 339L208 331L211 409L193 419Z" fill="url(#armour45)"/>
<path d="M124 48L141 25L179 25L196 48L193 91L177 119L143 119L127 91Z" fill="url(#armour45)"/>
<path d="M125 62L152 72L160 61L168 72L195 62L191 82L171 88L160 106L149 88L129 82Z" fill="#10151b"/>
<path d="M160 28L160 110 M115 183L160 208L205 183 M111 224L160 245L209 224" fill="none" stroke="#b6b9bb" stroke-width="2"/>
<circle cx="160" cy="327" r="13" fill="#4d535a" stroke="#a2a5a7"/>
</g></svg><figcaption><strong id="character45Name">PLAYER</strong><span>Layout mannequin · actual equipped character in game</span></figcaption>`;
host.prepend(figure);
const style=document.createElement('style');style.textContent=`
#character45{position:absolute;left:50%;top:116px;width:650px;height:674px;transform:translateX(-50%);margin:0;pointer-events:none;display:flex;align-items:center;justify-content:center}
#character45[hidden]{display:none!important}#character45 svg{height:100%;width:auto;max-width:100%;overflow:visible;filter:drop-shadow(0 5px 12px #0008)}
#character45 figcaption{position:absolute;top:100%;left:0;width:100%;display:grid;gap:5px;text-align:center;font-family:OuroborosPreview,serif;color:#d8d3ce}
#character45 figcaption strong{font-weight:400;font-size:19px;letter-spacing:2px}#character45 figcaption span{font:12px Arial,sans-serif;color:#aaa5a5}
#playerViewHint{display:none!important}`;document.head.append(style);
const camera=document.getElementById('camera37');camera.options[0].textContent='Character in menu';camera.options[1].textContent='Character hidden';
if(camera.parentElement.firstChild?.nodeType===Node.TEXT_NODE)camera.parentElement.firstChild.textContent='Character view';
function sync(){
 figure.hidden=current!=='inventory'||invTab!=='INVENTORY'||camera.value!=='player';
 const member=window.OuroborosParty43?.active();document.getElementById('character45Name').textContent=member?.name||'PLAYER';
 figure.dataset.actor=member?.id||'player';
 figure.dataset.gameplayCamera='unchanged';
 figure.dataset.source='browser-layout-fixture';
 document.getElementById('poseButton').hidden=figure.hidden||ouroboros37.pose==='off'||(member&&member.id!=='player');
}
for(const key of ['showScene','renderInvTabs']){
 const old=window[key];window[key]=function(...args){const result=old.apply(this,args);sync();return result;};
}
camera.addEventListener('change',sync);document.getElementById('pose37').addEventListener('change',sync);
new MutationObserver(sync).observe(document.querySelector('.party43-tabs'),{childList:true});
previewFidelity.inventory='Production layout and materials · Browser mannequin/sample followers · Native build renders your equipped character without moving the gameplay camera';
window.OuroborosCharacter45={sync,fixture:true};sync();updateFidelityNote();
})();
