/* R7 preview of the matching native-source changes. Original ornamental frames are retained. */
(()=>{'use strict';
const root=document.documentElement,screen=document.getElementById('screen'),scene=document.getElementById('scene-inventory');
const style=document.createElement('style');style.id='review-r7-style';style.textContent=`
/* Uniformly enlarge each whole tab; retain the original carving and water. */
#scene-inventory #invCanvas #inventoryTabs{left:554.1px!important;width:756.8px!important;height:134.2px!important;top:calc(var(--tabs-top61,2px) + 12px)!important;gap:0!important}
#scene-inventory #invCanvas #inventoryTabs>button{zoom:1.1}
#scene-inventory #invCanvas #tabLeft{left:494.1px!important;top:calc(var(--shoulders-top61,88px) + 18px)!important}
#scene-inventory #invCanvas #tabRight{left:1318.9px!important;top:calc(var(--shoulders-top61,88px) + 18px)!important}
#scene-inventory .magic61-categories{left:205.4px!important;width:1454.2px!important;gap:6.6px!important;height:114.4px!important;top:calc(176px - var(--header-offset62,0px))!important}
#scene-inventory .magic61-category{zoom:1.1}
#scene-inventory #nativePage>.magic42-panel:not(.native44-handoff),#scene-inventory #nativePage>.magic42-arch{translate:0 64px}
#scene-inventory .magic61-trigger{top:calc(215px - var(--header-offset62,0px))!important}
#scene-inventory .magic61-trigger[data-magic-step="-1"]{left:148px!important}
#scene-inventory .magic61-trigger[data-magic-step="1"]{left:1673px!important}
/* R8: show only the device chosen by the preview's existing manual selector. */
#scene-inventory #inventoryPrompts{display:none!important}
#inventoryPromptReviewR7{position:absolute;left:44px;right:44px;bottom:6px;height:45px;z-index:12;display:flex;align-items:center;justify-content:center;gap:23px;white-space:nowrap;pointer-events:none;color:#ebe8e5;font:16px/1.2 OuroborosPreview,Georgia,serif}
.review-prompt-r7{display:flex;align-items:center;gap:7px;min-height:42px}
.review-prompt-r7 .review-symbol-r7{display:inline-flex;align-items:center;justify-content:center;width:25px;height:25px;flex:0 0 25px;border:1.5px solid currentColor;border-radius:50%;font:700 17px/1 Arial,sans-serif;background:#090c0e;box-shadow:0 1px 3px #000}
.review-prompt-r7 .review-symbol-r7.view{border-radius:4px;width:29px;flex-basis:29px;font-size:18px}
.review-prompt-r7 .review-symbol-r7.ls{font-size:11px}
.review-prompt-r7 .review-symbol-r7.keyboard{width:auto;min-width:25px;flex-basis:auto;padding:0 5px;border-radius:4px;font-size:12px}
.review-prompt-r7 .review-copy-r7{display:block}
.review-prompt-r7[data-face="A"] .review-symbol-r7{color:#64d666}.review-prompt-r7[data-face="B"] .review-symbol-r7{color:#ee5056}.review-prompt-r7[data-face="X"] .review-symbol-r7{color:#56a4f4}.review-prompt-r7[data-face="Y"] .review-symbol-r7{color:#f2ca4a}
.review-prompt-r7[data-unavailable="true"] .review-copy-r7{opacity:.42}
.review-prompt-r7[data-unavailable="true"] .review-symbol-r7{opacity:.55}
/* Only the two circled decorations move. The model's geometry is untouched. */
#scene-loading .load-caption{left:820px!important;top:276px!important;width:400px!important;height:143px!important;right:auto!important;bottom:auto!important}
#scene-loading .lake48{right:52px!important;bottom:52px!important}
#scene-loading .load-object{z-index:100!important;filter:none!important;opacity:1!important}
/* Keep the original pixels and fit. Standard art uses its existing main
   treatment; authored-lighting art keeps its generated lighting unchanged.
   Loading inherits its active main backdrop on this image alone. */
.review-background-r7{position:absolute;inset:0;width:1280px;height:720px;object-fit:contain;pointer-events:none;z-index:0;filter:var(--review-backdrop-filter-r9,none)!important;opacity:1!important;transform:none!important;mix-blend-mode:normal!important}
#scene-loading.review-has-background-r7 .world{visibility:hidden}
#scene-main.review-has-background-r7 #mainArt{visibility:hidden!important}
#scene-loading.review-has-background-r7 .level-banner,#scene-loading.review-has-background-r7 .location-banner,#scene-loading.review-has-background-r7 .load-caption,#scene-loading.review-has-background-r7 .lake48{z-index:3}
/* Added inner returns only. Original perimeter artwork is untouched. */
/* A baked copy replaces only the same full-screen book perimeter, never panel frames. */
#scene-loading.review-has-baked-perimeter-r7>.book62-loading{display:none!important}
#characterPanel46>.perimeter46{z-index:2}
#scene-inventory .side-stats:after{z-index:3}
`;
document.head.append(style);
const footer=document.createElement('div');footer.id='inventoryPromptReviewR7';scene.append(footer);
const prompts=[
 ['X','X','Equip / unequip','RMB','equip'],
 ['Y','Y','Drop','R','drop'],
 ['View','▣','Favourite','F','favourite'],
 ['A','A','Pick up / place','LMB','pickup'],
 ['LS','LS','Move cursor','Mouse','move'],
 ['B','B','Exit','Tab','exit']
];
for(const [face,glyph,label,key,action] of prompts){
 const n=document.createElement('span');n.className='review-prompt-r7';n.dataset.action=action;
 n.innerHTML='<span aria-hidden="true" class="review-symbol-r7"></span><span class="review-copy-r7"></span>';footer.append(n);
}
let lastFooter='';
function syncFooter(){
 footer.hidden=invTab!=='INVENTORY';
 const actor=window.OuroborosParty43?.active()?.id||'player',pad=promptDevice==='gamepad',mode=pad?'gamepad':'keyboard',key=actor+':'+invTab+':'+mode;
 if(key===lastFooter)return;lastFooter=key;footer.dataset.partyActor=actor;footer.dataset.promptDevice=mode;
 footer.setAttribute('aria-label',pad?'Inventory gamepad controls':'Inventory keyboard and mouse controls');
 prompts.forEach(([face,glyph,label,binding,action],i)=>{
  const n=footer.children[i],symbol=n.querySelector('.review-symbol-r7'),copy=n.querySelector('.review-copy-r7');
  const text=actor!=='player'&&action==='pickup'?'Select follower':label;
  n.dataset.face=pad?face:'keyboard';
  symbol.className='review-symbol-r7 '+(pad?(face==='View'?'view':face==='LS'?'ls':''):'keyboard');
  symbol.textContent=pad?glyph:binding;copy.textContent=text;
  n.setAttribute('aria-label',`${pad?(face==='View'?'View / Back':face==='LS'?'Left stick':face):binding}: ${text}`);
  const unavailable=actor!=='player'&&['equip','drop','favourite'].includes(action);n.dataset.unavailable=String(unavailable);
  n.title=unavailable?'Follower inventory preview is read-only; this action is unavailable for this actor.':'';
 });
}
// The selector remains the only source of preview prompt-mode changes. Real
// keyboard, mouse, or gamepad navigation never changes this chosen device.
const oldPrompts=updatePrompts;updatePrompts=function(){oldPrompts();syncFooter()};
function archRefresh(){
 // Frame geometry is owned by fitted-art52 and the compiled frame assets.
 document.querySelectorAll('.review-inner-arch-r7,.review-stats-return-r7').forEach(n=>n.remove());
}
let scheduled=false;function refresh(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;syncFooter();archRefresh()})}
new MutationObserver(refresh).observe(document.getElementById('invCanvas'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','data-party-actor']});
new ResizeObserver(refresh).observe(screen);
const oldTabs=renderInvTabs;renderInvTabs=function(){oldTabs();refresh()};
const oldScene=showScene;showScene=function(name){oldScene(name);refresh()};
let backgroundInfo=null;
function syncLoadingBackdropPresentation(){
 const main=document.getElementById('scene-main'),loading=document.querySelector('#scene-loading>.review-background-r7');
 const source=main.classList.contains('review-has-background-r7')?main.querySelector(':scope>.review-background-r7'):document.getElementById('mainArt');
 if(loading&&source)loading.style.setProperty('--review-backdrop-filter-r9',getComputedStyle(source).filter);
 window.OuroborosSunlightR10?.sync();
}
function describeBackground(img){
 if(!img.naturalWidth||!img.naturalHeight)return;
 backgroundInfo={url:img.currentSrc||img.src,width:img.naturalWidth,height:img.naturalHeight};
 const small=document.querySelector('.brand small');if(small)small.textContent='Loading artwork '+img.naturalWidth+' × '+img.naturalHeight+' pixels · Native mod requires Windows rebuild';
}
function setBackground(url,options={}){
 const section=document.getElementById('scene-loading');let img=section.querySelector(':scope>.review-background-r7');
 if(!img){img=document.createElement('img');img.className='review-background-r7';img.alt='';img.setAttribute('aria-hidden','true');section.prepend(img)}
 img.onload=()=>describeBackground(img);img.onerror=()=>window.__previewFailure?.('Loading background is missing. Extract all preview parts into the same folder.');img.src=url;if(img.complete)describeBackground(img);
 section.classList.add('review-has-background-r7','review-has-baked-perimeter-r7');
 // The artwork contains the whole original perimeter. Do not reconstruct it.
 section.querySelector(':scope>.book62-loading')?.remove();
 syncLoadingBackdropPresentation();
}
function setMainBackground(url,options={}){
 const section=document.getElementById('scene-main');let img=section.querySelector(':scope>.review-background-r7');
 if(!url){img?.remove();section.classList.remove('review-has-background-r7');syncLoadingBackdropPresentation();return}
 if(!img){img=document.createElement('img');img.className='review-background-r7';img.alt='';img.setAttribute('aria-hidden','true');section.prepend(img)}
 img.style.setProperty('--review-backdrop-filter-r9',options.authoredLighting===true?'none':getComputedStyle(document.getElementById('mainArt')).filter);
 img.src=url;section.classList.add('review-has-background-r7');syncLoadingBackdropPresentation();
}
const heading=document.querySelector('.brand');if(heading){const small=heading.querySelector('small');if(small)small.textContent='Offline PC preview · Native mod requires Windows rebuild';}
const params=new URLSearchParams(location.search);
document.querySelector('.material-picker')?.remove();
function assetOverrides(entries){
 const replace=[];for(const [name,url] of Object.entries(entries||{})){const next=new URL(url,document.baseURI).href,old=asset(name);if(old&&old!==next)replace.push([old,next]);assetURLs[name]=next;}
 if(!replace.length)return;
 for(const el of document.querySelectorAll('*'))for(const attr of [...el.attributes]){let value=attr.value;for(const [from,to] of replace)value=value.split(from).join(to);if(value!==attr.value)el.setAttribute(attr.name,value);}
 for(const el of document.querySelectorAll('style')){let text=el.textContent;for(const [from,to] of replace)text=text.split(from).join(to);if(text!==el.textContent)el.textContent=text;}
}
function applyEdition(){
 const data=window.OuroborosReviewAssetsR7?.silver||{};
 root.dataset.reviewEdition='ultraSilver';root.dataset.material='silver';
 setMainBackground(data.mainBackground?new URL(data.mainBackground,document.baseURI).href:null,data);
 if(data.loadingBackground||data.background)setBackground(new URL(data.loadingBackground||data.background,document.baseURI).href,data);
 if(data.assets)assetOverrides(data.assets);
 if(heading?.firstChild?.nodeType===Node.TEXT_NODE)heading.firstChild.nodeValue='OUROBOROS SILVER ';
 document.title='Ouroboros Silver — '+DATA.previewBuild.version;
}
function setEdition(){applyEdition();}
applyEdition();
window.OuroborosReviewR7={setBackground,setMainBackground,setEdition,applyEdition,assetOverrides,refresh,syncFooter,get backgroundInfo(){return backgroundInfo},notes:{exitDurationMs:1075,entryDurationMs:1075/1.08,idleTabScale:1.10,selectedIconScale:1,loadingModel:{left:575,top:257.5,width:130,height:175},loadingTip:{left:820,top:276,width:400,height:143},loadingIndicator:{right:52,bottom:52,width:110,height:168},nativeSourceUpdated:true,windowsBuildRequired:true}};
const frameLightScript=document.createElement('script');frameLightScript.src=new URL('main-sunlight-r14.js',document.baseURI).href;frameLightScript.onerror=()=>window.__previewFailure?.('Sunlight animation is missing. Extract all preview update files together.');document.head.append(frameLightScript);
refresh();
if(params.get('scene')&&['main','inventory','loading','pause','messages','dialogue','hud'].includes(params.get('scene')))queueMicrotask(()=>showScene(params.get('scene')));
})();
