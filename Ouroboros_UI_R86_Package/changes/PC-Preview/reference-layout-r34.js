/* Reference composition. Existing data, action gates and material assets remain authoritative. */
(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('invCanvas'),backpack=$('backpack'),stats=document.querySelector('.stats42'),side=document.querySelector('.side-stats');
const inventoryArt='preview-assets/reference-r34/inventory.png',magicArt='preview-assets/reference-r34/magic.png';
// High-resolution browser samples; native portraits still use live actor captures.
const portraits41={player:'preview-assets/reference-r41/portrait_player_r41.png',inigo:'preview-assets/reference-r41/portrait_inigo_r41.png',lucien:'preview-assets/reference-r41/portrait_lucien_r41.png',auri:'preview-assets/reference-r41/portrait_auri_r41.png',serana:'preview-assets/reference-r41/portrait_serana_r41.png'};
const image41=inventoryMaterial;
const el=(tag,cls,parent)=>{const n=document.createElement(tag);n.className=cls;if(parent)parent.append(n);return n};
const frame=(w,h,side=9)=>OuroborosInventoryFrame31.frame(w,h,side);
let queued=false,refreshing=false,footerKey='',modal=null,lastPad=null,lastTime=0;
const focus={board:'main',column:0,row:0,holding:null,equipment:null};
let returnMain79={column:0,row:0};
const favourites=new Set(),dropped=new Set(),loadouts=[null,null];
const placedLayouts=new Map();let focusOwner=null,keyboardGrid=false,equipmentGridStamp='';
const equipped=new Map([['player',{cape:16,pauldron:15,body:0,head:8,boots:6,gaunt:7,shieldL:9,weapon:4,necklace:14,ringR:13,ammo:27}],['inigo',{weapon:4,boots:6,gaunt:7,head:8,shieldL:9,ringR:13}],['lucien',{body:3,weapon:4,gaunt:7,necklace:14}],['auri',{body:2,boots:6,gaunt:7,shieldL:9}],['serana',{cape:16,body:0,gaunt:7,ringR:13,necklace:14}],['taliesin',{body:1,weapon:4,head:8}]]);
const state={revision:'R57',focus,equipped,dropped,undressCount:0,poseCount:0,lastAction:'',input:'keyboard'};
window.OuroborosReference34={state,refresh,frames,moveFocus,moveItem,cancelMove,equipSelected,dispatchPad,openActions,closeActions,openSpecial:openSpecial79,closeSpecial:closeSpecial79,equipmentSlot,contentRows:contentRows79,previewPortrait:id=>portraits41[id]||null};
const style=el('style','',document.head);style.id='reference-layout-r34';style.textContent=`
#scene-inventory #invCanvas,#scene-inventory #invCanvas.native-state{width:1536px!important;height:864px!important;left:0!important;top:0!important;transform:scale(.833333333333)!important;--header-offset62:0px!important;--tabs-top61:26px!important}
#scene-inventory #invCanvas #inventoryTabs{left:247px!important;top:26px!important;width:1032px!important;height:54px!important;gap:8px!important;display:flex!important;overflow:visible!important}
#screen #scene-inventory #invCanvas #inventoryTabs>button{width:252px!important;height:54px!important;flex:0 0 252px!important;zoom:1!important;overflow:visible!important;isolation:isolate;--tab-label-top:0;--tab-label-height:54}
#screen #inventoryTabs>button>.engraved-normal,#screen #inventoryTabs>button>.engraved-glow,#screen #inventoryTabs>button>.surface47,#screen #inventoryTabs>button>.selection48-border,#screen #inventoryTabs>button>.control47-frame,#screen #inventoryTabs>button>.fit52-layer{display:none!important}
#screen #inventoryTabs>button>.component-book64{inset:4px 8px!important}
#screen .r34-tab-label{position:absolute;left:78px;right:9px;top:14px;line-height:25px;font:22px/25px OuroborosReferenceSerif,Georgia,serif;letter-spacing:.8px;text-align:center;white-space:nowrap;pointer-events:none}
#screen #inventoryTabs>button>.frame34,#screen .magic61-category>.frame34{scale:var(--control-pop30);transition:scale .183333s ease,filter .183333s ease;z-index:3}
#screen #inventoryTabs>button.active>.frame34,#screen .magic61-category.active>.frame34{filter:brightness(1.65) contrast(1.06)}
#screen #inventoryTabs>button:hover>.frame34,#screen .magic61-category:hover>.frame34{filter:brightness(1.45) contrast(1.04)}
#screen #inventoryTabs>button>.focus-halo-r27,#screen .magic61-category>.focus-halo-r27{left:0!important;top:0!important;width:100%!important;height:100%!important;z-index:-1}
#scene-inventory #invCanvas #tabLeft,#scene-inventory #invCanvas #tabRight{top:37px!important;width:44px!important;height:32px!important;font:18px/1 OuroborosReferenceSerif,serif!important}
#scene-inventory #invCanvas #tabLeft{left:193px!important}#scene-inventory #invCanvas #tabRight{left:1289px!important}
#inventoryShell34{position:absolute;left:10px;top:10px;width:1516px;height:816px;pointer-events:none;z-index:8}
.frame34{position:absolute;inset:0;pointer-events:none;z-index:4}.frame34>svg,.frame34>canvas{width:100%;height:100%;display:block}
#scene-inventory #backpack{position:absolute;inset:0!important}
#scene-inventory #backpack .bag-frame{left:24px!important;top:96px!important;width:548px!important;height:716px!important;z-index:0;pointer-events:none}
#scene-inventory .bag-frame:before,#scene-inventory .side-stats:before,#scene-inventory .bag-frame>.inventory-frame-r31,#scene-inventory .side-stats>.inventory-frame-r31,#characterPanel46>.perimeter46{display:none!important}
#scene-inventory .bag-frame>.component-book64,#scene-inventory .side-stats>.component-book64,#characterPanel46>.component-book64{inset:7px!important}
.inventory-title34{position:absolute;left:23px;top:9px;font:30px/38px OuroborosReferenceSerif,Georgia,serif;letter-spacing:1px;color:#eee8da;margin:0}
#scene-inventory #board{left:44px!important;top:144px!important;width:500px!important;height:600px!important;overflow:hidden!important;overscroll-behavior:none;z-index:1!important;background-size:36px 36px!important}
#scene-inventory #boardInner{width:396px!important;zoom:var(--board-fit35,1);min-height:0;transform:none!important;background-size:33px 33px}
#scene-inventory #board .bag-item{border:0!important;background:transparent!important;box-shadow:none!important}
#scene-inventory #board .bag-item[data-equipped=true]:after{content:'◆';position:absolute;left:4px;bottom:2px;font-size:9px;color:#d7c7a4}
#scene-inventory #board .locked-cell{background:none!important;filter:none!important;color:#8c625c!important}
#scene-inventory #board .locked-cell:before{content:'×';display:grid;place-items:center;font:30px/33px Georgia;color:#80524e;opacity:.85}
#scene-inventory #board .locked-cell>img{display:none!important}
#scene-inventory #characterPanel46{left:584px!important;top:96px!important;width:505px!important;height:716px!important;z-index:0}
#scene-inventory #character45{left:630px!important;top:146px!important;width:320px!important;height:610px!important;margin:0!important;transform:none!important;z-index:1}
#character45:before{content:'';position:absolute;inset:0;background:url('${inventoryArt}') -630px -146px/1536px 864px no-repeat;transform:rotateY(var(--yaw46,0deg)) rotateX(var(--pitch46,0deg));transform-origin:50% 50%;mask-image:linear-gradient(90deg,transparent,#000 9%,#000 94%,transparent)}
#character45>svg{opacity:0}#character45[data-undressed=true]:before{display:none}#character45[data-undressed=true]>svg{opacity:1;filter:grayscale(1)}
#character45 figcaption,#rightStick46,#poseButton,#playerViewHint,#invLevelUp,#invClose,.inventory44-controls,.party43-pages,#inventoryPrompts,#inventoryPromptReviewR7{display:none!important}
#scene-inventory .side-stats{left:1104px!important;top:96px!important;width:407.4475138122px!important;height:716px!important;overflow:visible!important}
#scene-inventory .stats42{inset:0!important;overflow:visible!important;font-family:OuroborosReferenceSerif,Georgia,serif!important}
#scene-inventory .stats42>.rule42,#scene-inventory .stats42>.ic,#scene-inventory .stats42>span:not(.t):not(.portrait42):not([data-r34-use]),#scene-inventory .stats42>.t:not([data-r34-use]),.party43-nextportrait{display:none!important}
#scene-inventory .stats42>.t[data-r34-use]{color:#f0ebdf!important;line-height:1.05!important;white-space:nowrap}
#scene-inventory .portrait42{left:10px!important;top:34px!important;width:88px!important;height:77px!important;border:0!important}
#scene-inventory .portrait42 .face{inset:0!important;background-image:url('${inventoryArt}')!important;background-size:1536px 864px!important;background-position:-1045px -236px!important}
#scene-inventory .stat-card34{position:absolute;width:122px;height:111px;color:#eee7d8}
.stat-card34>svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#scene-inventory .stat-card34>.t{left:6px!important;top:61px!important;width:110px!important;font-size:15px!important;line-height:22px!important;text-align:center!important;color:#eee7d8!important}
#scene-inventory .stat-card34>.t:last-child{top:81px!important;font-size:26px!important;line-height:29px!important}
.stat-card34>img{position:absolute;left:45px;top:26px;width:32px;height:32px;object-fit:contain}
.resist34{position:absolute;width:180px;height:40px;color:#eee7d8}.resist34>img{position:absolute;left:6px;top:6px;width:29px;height:29px;object-fit:contain}.resist34>small{position:absolute;left:41px;top:11px;font:19px/21px OuroborosReferenceSerif,Georgia,serif}.resist34>strong{position:absolute;right:10px;top:9px;font:23px/25px OuroborosReferenceSerif,Georgia,serif;font-weight:400}
#scene-inventory .regen34{position:absolute;left:14px;width:354px;height:22px}.regen34 img{position:absolute;left:0;top:0;width:18px;height:20px;object-fit:contain}
#scene-inventory .regen34>.t{left:25px!important;top:0!important;width:266px!important;font-size:17px!important;line-height:22px!important}
#scene-inventory .regen34>.t:last-child{left:auto!important;right:0!important;width:60px!important;font-size:22px!important;text-align:right!important}
#scene-inventory .party43-tabs{left:28px!important;right:auto!important;top:-87px!important;width:330px!important;height:78px!important;gap:2px!important;z-index:6}
#scene-inventory .party43-tab{height:78px!important;border:0!important;overflow:hidden!important}.party43-tab .photo{left:3px!important;right:3px!important;top:3px!important;height:53px!important;background-image:url('${inventoryArt}')!important;background-size:1536px 864px!important}.party43-tab .name{left:2px!important;right:2px!important;bottom:3px!important;font:12px/19px OuroborosReferenceSerif,Georgia,serif!important}
.party43-tab[data-actor=player] .photo{background-position:-1056px -123px!important}.party43-tab[data-actor=inigo] .photo{background-position:-1128px -123px!important}.party43-tab[data-actor=lucien] .photo{background-position:-1198px -123px!important}.party43-tab[data-actor=auri] .photo{background-position:-1267px -123px!important}.party43-tab[data-actor=serana] .photo{background-position:-1338px -123px!important}
.party-trigger34{position:absolute!important;top:-63px!important;width:32px;height:32px;padding:0!important;z-index:7;border-radius:0!important;font:17px/30px OuroborosReferenceSerif,serif!important;background:transparent!important;border:0!important}.party-trigger34.previous{left:-8px}.party-trigger34.next{left:362px}
#scene-inventory #equipment{left:10px!important;top:552px!important;width:122px!important;height:44px!important;overflow:visible}
#scene-inventory #equipment>.slot42{display:none!important}#scene-inventory #equipment>.slot42[data-kind=necklace],#scene-inventory #equipment>.slot42[data-kind=ringR]{display:block!important;left:0!important;top:0!important;width:44px!important;height:44px!important}
#scene-inventory #equipment>.slot42[data-kind=ringR]{left:52px!important}#scene-inventory #equipment .square42{inset:0!important;width:44px!important;height:44px!important}
#scene-inventory #equipment>.loadouts42,#scene-inventory #equipment>.more42{display:none!important}
#scene-inventory #itemInfo{left:44px!important;top:750px!important;width:500px!important;height:44px!important;margin:0!important;padding:9px 8px 8px 80px!important;line-height:1.3!important;font:22px/27px OuroborosReferenceSerif,Georgia,serif!important;background:none!important}
#itemInfo>strong{font-size:24px!important;font-weight:400!important}#itemInfo>span{display:block;font-size:20px!important;color:#72c6dc!important}
#itemInfo>.summary34-icon{position:absolute;left:4px;top:4px;width:62px;height:61px;object-fit:contain}
#scene-inventory .inventory-footer{left:44px!important;top:797px!important;width:500px!important;height:20px!important;font:17px/22px OuroborosReferenceSerif,serif!important}#scene-inventory .inventory-footer>button{display:none!important}#scene-inventory #followerItems43{display:none!important}
#scene-inventory #nativePage{inset:0!important;width:1536px!important;height:864px!important;transform:none!important;background:none!important;border:0!important}
#nativePage>.component-book64,#nativePage>.inventory-frame-r31,#nativePage>.ornate-border22,#nativePage>.fit52-layer,#nativePage:before,#nativePage:after{display:none!important}
#scene-inventory #nativePage>.magic42-panel{translate:none!important;transform:none!important;overflow:visible!important}
#scene-inventory .magic42-panel .magic42-surface{inset:8px!important}
#scene-inventory .magic42-title{left:34px!important;right:24px!important;top:17px!important;margin:0!important;font:33px/40px OuroborosReferenceSerif,Georgia,serif!important}
#scene-inventory .magic42-rule{left:35px!important;right:35px!important;height:3px!important}
#scene-inventory .magic61-categories{left:151px!important;top:195px!important;width:240px!important;height:auto!important;display:flex!important;flex-direction:column!important;gap:7px!important;z-index:3}
#scene-inventory .magic61-category{width:240px!important;height:64px!important;zoom:1!important;padding:0!important;isolation:isolate;overflow:visible!important}
#screen #scene-inventory .magic61-category>span{left:78px!important;top:21px!important;width:154px!important;height:24px!important;font:18px/24px OuroborosReferenceSerif,Georgia,serif!important;background:none!important;scale:1!important;z-index:4}
#screen #scene-inventory .magic61-category>.category-plate62,#screen #scene-inventory .magic61-category>.selection48-border{display:none!important}
#scene-inventory .magic61-filter{left:40px!important;top:88px!important;font:23px/26px OuroborosReferenceSerif,Georgia,serif!important}
#scene-inventory .magic61-filter input{width:21px;height:21px}
#scene-inventory .magic42-rows{left:38px!important;top:135px!important;width:441px!important;right:auto!important;height:auto!important;display:flex!important;flex-direction:column!important;gap:7px!important}
#scene-inventory .magic42-row{position:relative!important;width:441px!important;height:69px!important;min-height:69px!important;margin:0!important;padding:0!important;border:1px solid #77706677!important;background:transparent!important;border-radius:0!important}
#scene-inventory .magic42-row>strong{position:absolute;left:99px!important;right:83px!important;top:23px!important;font:23px/29px OuroborosReferenceSerif,Georgia,serif!important;white-space:nowrap;font-weight:400!important}
#scene-inventory .magic42-row>small{position:absolute;left:auto!important;right:12px!important;top:26px!important;font:18px/23px OuroborosReferenceSerif,Georgia,serif!important;text-align:right}
.magic34-thumb{position:absolute;left:3px;top:2px;width:80px;height:64px;background:url('${magicArt}') 0 0/1536px 864px no-repeat}.magic34-icon{position:absolute;left:5px;top:4px;width:74px;height:60px;object-fit:contain}
#scene-inventory .magic42-row>.remaining{right:12px!important;top:44px!important;font-size:17px!important}
#scene-inventory .magic42-count{left:37px!important;top:auto!important;bottom:22px!important;font:22px/28px OuroborosReferenceSerif,serif!important}
#scene-inventory .magic42-pager{left:141px!important;right:auto!important;width:130px!important;bottom:18px!important;font-size:17px!important}
#scene-inventory .magic62-archive{left:auto!important;right:21px!important;top:auto!important;bottom:16px!important;width:178px!important;height:36px!important;font:18px/24px OuroborosReferenceSerif,serif!important}
#scene-inventory .magic42-live-preview{left:33px!important;top:82px!important;width:398px!important;height:266px!important;overflow:hidden!important;background:#06090a;transform:none!important;translate:none!important}
#scene-inventory .magic42-live-preview>svg{position:absolute;inset:0;width:100%;height:100%}
.spell34-facts{position:absolute;left:13px;top:370px;display:flex;gap:2px}.spell34-facts>div{width:144px;height:130px;position:relative}.spell34-facts svg{position:absolute;inset:0;width:100%;height:100%}.spell34-facts small{position:absolute;left:8px;right:8px;top:65px;text-align:center;font:15px/24px OuroborosReferenceSerif,serif}.spell34-facts strong{position:absolute;left:9px;right:9px;top:92px;text-align:center;font:20px/30px OuroborosReferenceSerif,serif;font-weight:400}
#scene-inventory .magic42-prose{left:35px!important;right:35px!important;font:22px/1.35 OuroborosReferenceSerif,Georgia,serif!important;margin:0!important;max-height:96px;overflow:auto}
.magic34-words{position:absolute;left:35px;right:35px;top:508px;font:16px/20px Georgia;color:#d6cdbd}
#scene-inventory .magic42-prose-pages{left:35px!important;right:35px!important;height:25px!important;font-size:16px!important}
#magicSchoolsFrame34{position:absolute;left:24px;top:96px;width:306px;height:716px;background:#080a0d var(--material46) center/cover no-repeat;pointer-events:none}
#magicSchoolsFrame34 h2{margin:16px 27px;font:32px/38px OuroborosReferenceSerif,Georgia,serif;color:#eee8da;font-weight:400}
#referenceControls34{position:absolute;left:24px;top:825px;width:1488px;height:32px;display:flex;align-items:center;gap:2px;z-index:12;white-space:nowrap}
#screen #referenceControls34 button{position:relative;isolation:isolate;height:38px;flex:1;padding:7px 8px;background:transparent;border:0;border-radius:0;font:20px/23px OuroborosReferenceSerif,Georgia,serif;color:#eee9de;box-shadow:none!important}
#referenceControls34 .key34{display:inline-block;margin-right:8px;font:17px/22px Georgia,serif;color:#fff}
#referenceControls34[data-device=gamepad] .key34[data-key=A]{color:#64d666}#referenceControls34[data-device=gamepad] .key34[data-key=B]{color:#ee5056}#referenceControls34[data-device=gamepad] .key34[data-key=X]{color:#69b8f1}#referenceControls34[data-device=gamepad] .key34[data-key=Y]{color:#efc65a}
/* Preview prompt mode is a manual label choice, never a reason to hide the mouse. */
#scene-inventory{cursor:auto}#scene-inventory button{cursor:pointer}
#padFocus34{position:absolute;pointer-events:none;border:1px solid #dcdddf;box-shadow:0 0 7px #b6cfe966;z-index:6}
#screen #popup.actions34{font:21px/1.3 OuroborosReferenceSerif,Georgia,serif;width:480px;max-height:650px;overflow:auto;padding:28px;background:#09090e var(--material46) center/cover;border:1px solid #c0bab1}
#popup.actions34 h2{font:27px/1.2 OuroborosReferenceSerif,Georgia,serif;margin:0 0 14px;text-align:center}#popup.actions34 .action-list34{display:grid;grid-template-columns:1fr 1fr;gap:8px}#popup.actions34 button{font:19px/1.3 OuroborosReferenceSerif,Georgia,serif;min-height:39px;border-radius:0;background:#111319}#popup.actions34 #popupNo{position:static!important;width:100%!important;margin-top:18px}
#popup.actions34 .equipment-manager34{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.equipment-manager34 button{min-height:90px!important;display:flex;flex-direction:column;align-items:center;justify-content:center}.equipment-manager34 img{width:52px;height:52px;object-fit:contain}
`;
const shell=el('div','',canvas);shell.id='inventoryShell34';
const shellFill=el('i','shell-fill34',shell);shellFill.innerHTML=OuroborosComponentFit64.book(1500,800,true,7,1536);
const bag=backpack.querySelector('.bag-frame');for(const [key,value]of Object.entries({left:24,top:96,width:548,height:716}))bag.style.setProperty(key,value+'px','important');
style.textContent+=`#inventoryShell34{z-index:0;background:#080a0d var(--material46) center/cover no-repeat;border-radius:25px}#scene-inventory #backpack{z-index:1}#scene-inventory #nativePage{z-index:1}#screen #inventoryTabs{z-index:10}#screen #inventoryTabs>button>.r34-tab-label{color:#eee8dc!important;z-index:5}#scene-inventory #boardInner{background-image:linear-gradient(to right,#8b7f6c55 1px,transparent 1px),linear-gradient(to bottom,#8b7f6c55 1px,transparent 1px)!important;background-size:33px 33px!important}#scene-inventory #itemInfo{display:block!important}#screen #itemInfo>strong,#screen #itemInfo>span{display:block!important;position:relative!important;left:auto!important;top:auto!important;font-weight:400!important}`;
const title=el('h2','inventory-title34',backpack.querySelector('.bag-frame'));title.textContent='INVENTORY';
const footer=el('div','',canvas);footer.id='referenceControls34';footer.setAttribute('aria-label','Controls');
const padFrame=el('i','',$('boardInner'));padFrame.id='padFocus34';padFrame.hidden=true;
function position(n,x,y,w,size){if(!n)return;n.dataset.r34Use='true';n.style.setProperty('--reference-position',`${x},${y}`);const css=`#scene-inventory .stats42>[data-stat-anchor42="${n.dataset.statAnchor42}"]{left:${x}px!important;top:${y}px!important;width:${w}px!important;font-size:${size}px!important}`;style.textContent+=css;}
const at=(x,y)=>stats.querySelector(`[data-stat-anchor42="${x}:${y}"]`);
position(at(12,2),15,82,279,17.5);position(at(14,161),99,113,190,13);position(at(106,162),100,136,30,10);position(at(12,284),102,333,107,14);position(at(90,457),23,486,100,12);at(90,457).textContent='MISC';
position(at(42,460),164,511,50,14);position(at(252,460),215,511,74,14);
const xp=$('inventoryProgress').parentElement;xp.dataset.r34Use='true';xp.style.cssText='left:119px;top:138px;width:165px;height:6px;--color:#2296d4';
['health','magicka','stamina','armor','damage','carry'].forEach((kind,i)=>{
 const card=el('div','stat-card34',stats);card.style.cssText=`left:${10+i%3*97}px;top:${i<3?160:247}px`;
 card.innerHTML=`<img alt="" src="${image41('ouroboros_stat_'+kind+'_r41.png')}">`;
 card.append(i<3?at(167,40+36*i):at(15+106*(i-3),243),i<3?at(278,40+36*i):at(16+106*(i-3),258));
});
const resists=[];['fire','frost','shock','poison'].forEach((kind,i)=>{const n=el('div','resist34',stats);n.style.cssText=`left:${13+i%2*146}px;top:${352+Math.floor(i/2)*39}px`;n.innerHTML=`<img alt="" src="${image41('ouroboros_stat_'+kind+'_r41.png')}"><small>${kind.toUpperCase()}</small><strong></strong>`;resists.push(n)});
const extras=el('div','stats-extras41',stats);extras.hidden=true;
['health','magicka','stamina'].forEach((kind,i)=>{const n=el('div','regen34',stats);n.dataset.resource=kind;n.style.top=(433+17.5*i)+'px';n.innerHTML=i?`<img alt="" src="${image41('ouroboros_stat_'+kind+'_r41.png')}">`:'<i class="regeneration-cross41" aria-hidden="true"></i>';n.append(at(40,391+21*i),at(267,391+21*i));});
for(const direction of [-1,1]){const b=el('button','party-trigger34 '+(direction<0?'previous':'next'),side);b.setAttribute('aria-label',direction<0?'Previous party member':'Next party member');b.onclick=()=>partyStep(direction);}
function actor(){return OuroborosParty43.active().id;}
function partyStep(d){if((OuroborosMorph62.state.active&&!OuroborosMorph62.isForwarding())||!$('popup').hidden)return;const a=OuroborosParty43.roster,i=a.findIndex(x=>x.id===actor());OuroborosParty43.select(a[(i+d+a.length)%a.length].id);refresh();}
function blocked(){return !!window.OuroborosStatsOverlay?.active||(OuroborosMorph62.state.active&&!OuroborosMorph62.isForwarding())||!$('popup').hidden;}
const frameKeys=new WeakMap();function putFrame(host,w,h,side=9){if(!host)return;const density=OuroborosInventoryFrame31.density?.(host.querySelector(':scope>canvas')||host,w,h)||Math.min(4,Math.max(2,window.devicePixelRatio||1));const key=`${w}:${h}:${side}:${density}`;let n=host.querySelector(':scope>.frame34');if(!n)n=el('i','frame34',host);if(frameKeys.get(n)!==key){let c=n.querySelector(':scope>canvas');if(!c){c=document.createElement('canvas');n.replaceChildren(c)}OuroborosInventoryFrame31.paintCanvas(c,w,h,side);frameKeys.set(n,key);}}
function frames(){
 putFrame(shell,1516,816,16);putFrame(backpack.querySelector('.bag-frame'),548,716);putFrame($('characterPanel46'),505,716);putFrame($('itemInfo'),500,44,4);
 putFrame($('magicSchoolsFrame34'),306,716);
 for(const b of document.querySelectorAll('#inventoryTabs>button'))putFrame(b,252,54,8);
 for(const b of document.querySelectorAll('.magic61-category'))putFrame(b,270,68,7);
 putFrame(footer,1488,32,4);
 // Size each accessory frame for the current layout, with the icon centre open.
 for(const slot of document.querySelectorAll('#equipment .square42'))slot.querySelector(':scope>svg')?.remove();
}
function setText(n,text){if(n&&n.textContent!==String(text))n.textContent=text;}
function syncStats(){resists.forEach((n,i)=>setText(n.querySelector('strong'),i<3?at(16+79.5*i,343).textContent:at(20,369).textContent.replace(/^Poison\s*/,'')));setText(extras,'Magic '+at(254.5,343).textContent+'     '+at(176,369).textContent);setText(at(90,457),'MISC');for(const n of resists)n.title=extras.textContent;}
function gridTiles(board=focus.board){return [...playerBoards[board].querySelectorAll('.bag-item')];}
function itemAtCursor(){return focus.equipment?null:gridTiles().find(n=>focus.column>=+n.dataset.col&&focus.column<+n.dataset.col+ +n.dataset.w&&focus.row>=+n.dataset.row&&focus.row<+n.dataset.row+ +n.dataset.h);}
function equipmentButtons(){return [...document.querySelectorAll('#equipment>.slot42'),$('specialStorageAccess79'),...(!sideStorage.hidden?[$('questHeading65'),$('keysHeading65')]:[])].filter(n=>n&&n.getBoundingClientRect().width>0);}
function equipmentKey(button){return button.id==='specialStorageAccess79'?'special-access':button.id==='questHeading65'?'tray-quest':button.id==='keysHeading65'?'tray-keys':button.dataset.kind;}
function equipmentButton(){return equipmentButtons().find(b=>equipmentKey(b)===focus.equipment);}
function selectedButton(){if(focus.equipment)return equipmentButton();return promptDevice==='gamepad'||keyboardGrid?itemAtCursor():playerBoards[focus.board].querySelector('.bag-item.active');}
function bounds(board){
 const el=playerBoards[board],cols=+el.dataset.columns||inventoryCapacity.columns,rows=+el.dataset.rows||inventoryCapacity.totalRows;
 const rect=el.getBoundingClientRect(),viewport=board==='main'?$('board'):$(board+'Viewport65'),vr=viewport.getBoundingClientRect();
 const concept=document.documentElement.hasAttribute('data-concept-inventory-r62');
 const visible=rows;
 const viewportWidth=parseFloat(getComputedStyle(viewport).width)||viewport.clientWidth;
 const cell=rect.width/cols/(vr.width/viewportWidth||1);
 return {cols,rows,rect,viewport,visible,cell,frame:{left:Math.max(vr.left,rect.left),top:Math.max(vr.top,rect.top),right:Math.min(vr.left+vr.width,rect.left+rect.width),bottom:Math.min(vr.bottom,rect.top+rows*rect.width/cols)}};
}
function revealSpecial(){
 if(focus.equipment)return;
 const b=bounds(focus.board);b.viewport.scrollTop=b.viewport.scrollLeft=0;
}
function validGridCell79(board,x,y,cols,rows){
 if(x<0||x>=cols||y<0||y>=rows)return false;
 return board!=='main'||y*cols+x<inventoryTotalCells;
}
function clampGridFocus79(){
 const b=bounds(focus.board);focus.row=Math.max(0,Math.min(b.rows-1,focus.row));focus.column=Math.max(0,Math.min(b.cols-1,focus.column));
 if(!validGridCell79(focus.board,focus.column,focus.row,b.cols,b.rows))focus.column=Math.max(0,inventoryTotalCells-focus.row*b.cols-1);
}
function openSpecial79(name=window.OuroborosSpecialTray?.selected||'quest'){
 if(blocked()||focus.holding!==null||actor()!=='player')return false;
 if(!window.OuroborosSpecialTray?.open&&focus.board==='main'&&!focus.equipment)returnMain79={column:focus.column,row:focus.row};
 window.OuroborosSpecialTray.show(name);focus.board=name;focus.equipment='tray-'+name;focus.column=focus.row=0;
 $(name+'Heading65')?.focus({preventScroll:true});paintFocus();footerSync();return true;
}
function closeSpecial79(){
 if(!window.OuroborosSpecialTray?.open)return false;
 window.OuroborosSpecialTray.close();focus.board='main';focus.equipment=null;focus.column=returnMain79.column;focus.row=returnMain79.row;clampGridFocus79();paintFocus();footerSync();return true;
}
let partyFocus80=null;
function partyButtons80(){return [...document.querySelectorAll('#backpack .party43-tab')].filter(n=>!n.hidden);}
function equipWeapon80(left){if(partyFocus80!==null||focus.holding!==null)return;const ix=selectedIndex();if(ix===null||!itemData[ix]||equipmentSlot(itemData[ix][0])!=='weapon')return;const worn={...equipped.get(actor())};worn[left?'shieldL':'weapon']=ix;applyEquipment(worn);state.lastAction=left?'equip-left':'equip-right';}
function toggleTooltip80(){const root=document.documentElement;root.toggleAttribute('data-tooltip80-visible');const tile=itemAtCursor();if(tile)tile.dispatchEvent(new MouseEvent('mouseenter',{bubbles:true}));const card=document.getElementById('inventoryInspect57');if(card)card.style.visibility=root.hasAttribute('data-tooltip80-visible')?'visible':'hidden';}
function moveFocus(dx,dy){
 if(blocked())return;
 const parties=partyButtons80();
 if(partyFocus80!==null){if(dy>0){partyFocus80=null;focus.equipment=null;paintFocus();}else if(dx){partyFocus80=Math.max(0,Math.min(parties.length-1,partyFocus80+dx));parties[partyFocus80]?.focus({preventScroll:true});}return;}
 if(dy<0&&focus.board==='main'&&!window.OuroborosSpecialTray?.open&&!focus.equipment&&focus.row===0&&focus.holding===null&&parties.length){partyFocus80=0;parties[0].focus({preventScroll:true});return;}
 if(dx&&dy){moveFocus(dx,0);moveFocus(0,dy);return;}
 if(!dx&&!dy)return;
 if(focus.equipment==='special-access'&&dx>0){openSpecial79();return;}
 if(window.OuroborosSpecialTray?.open&&focus.equipment?.startsWith('tray-')){
  if(dx){const name=dx>0?'keys':'quest';window.OuroborosSpecialTray.select(name);focus.board=name;focus.equipment='tray-'+name;$(name+'Heading65')?.focus({preventScroll:true});}
  else if(dy>0){focus.equipment=null;focus.row=focus.column=0;revealSpecial();}
  paintFocus();footerSync();return;
 }
 if(window.OuroborosSpecialTray?.open&&!focus.equipment&&focus.board!=='main'&&dy<0&&focus.row===0){focus.equipment='tray-'+focus.board;$(focus.board+'Heading65')?.focus({preventScroll:true});paintFocus();footerSync();return;}
 const before=focus.board,b=bounds(before),{cols,rows,rect}=b,cell=rect.width/cols,button=equipmentButton();
 if(focus.equipment&&!button)focus.equipment=null;
 focus.column=Math.max(0,Math.min(cols-1,focus.column));focus.row=Math.max(0,Math.min(rows-1,focus.row));
 const fromEquipment=!!focus.equipment,source=fromEquipment?button.getBoundingClientRect():b.frame;
 const px=fromEquipment?source.left+source.width/2:rect.left+(focus.column+.5)*cell,py=fromEquipment?source.top+source.height/2:rect.top+(focus.row+.5)*cell;
 let x=focus.column+dx,y=focus.row+dy,target=null;
 const item=itemAtCursor();
 if(!fromEquipment&&focus.holding===null&&item){
  if(dx)x=dx>0?+item.dataset.col+ +item.dataset.w:+item.dataset.col-1;
  if(dy)y=dy>0?+item.dataset.row+ +item.dataset.h:+item.dataset.row-1;
 }
 if(fromEquipment||!validGridCell79(before,x,y,cols,rows)){
  const choices=(sideStorage.hidden?['main']:['main',window.OuroborosSpecialTray?.selected||'quest']).filter(board=>fromEquipment||board!==before).map(board=>({board,...bounds(board)}));
  for(const n of equipmentButtons())if(equipmentKey(n)!==focus.equipment&&!(focus.holding!==null&&equipmentKey(n)==='stats'))choices.push({equipment:equipmentKey(n),button:n,frame:n.getBoundingClientRect()});
  let best=Infinity;
  for(const option of choices){
   const f=option.frame,c=option.equipment?0:option.rect.width/option.cols;
   if((dx<0&&f.right>source.left+.1)||(dx>0&&f.left<source.right-.1)||(dy<0&&f.bottom>source.top+.1)||(dy>0&&f.top<source.bottom-.1))continue;
   const cx=option.equipment?f.left+f.width/2:Math.max(f.left+c*.5,Math.min(f.right-c*.5,px));
   const cy=option.equipment?f.top+f.height/2:Math.max(f.top+c*.5,Math.min(f.bottom-c*.5,py)),distance=(cx-px)**2+(cy-py)**2;
   if(distance<best){best=distance;target=option;}
  }
 }
 if(target?.equipment){
  if(window.OuroborosSpecialTray?.open&&!target.equipment.startsWith('tray-'))window.OuroborosSpecialTray.close();
  focus.equipment=target.equipment;
  if(target.equipment.startsWith('tray-')){const collection=target.equipment.slice(5);window.OuroborosSpecialTray.select(collection);focus.board=collection;}
  for(const board of Object.keys(playerBoards))for(const tile of gridTiles(board))tile.classList.remove('active');
  target.button.focus({preventScroll:true});
 }else if(target||!fromEquipment){
  if(fromEquipment)button.blur();
  if(target){
   const c=target.rect.width/target.cols,first=Math.round(target.viewport.scrollTop/target.cell);
   x=Math.floor((px-target.rect.left)/c);y=Math.max(first,Math.min(first+target.visible-1,Math.floor((py-target.rect.top)/c)));
  }else target={board:before,cols,rows};
  focus.equipment=null;focus.board=target.board;focus.column=Math.max(0,Math.min(target.cols-1,x));focus.row=Math.max(0,Math.min(target.rows-1,y));clampGridFocus79();
  revealSpecial();const tile=itemAtCursor();if(tile&&focus.holding===null){tile.click();if(promptDevice!=='gamepad')tile.focus({preventScroll:true});}
 }
 paintFocus();footerSync();
}
function positionTile(tile,x,y){
 Object.assign(tile.dataset,{col:String(x),row:String(y)});tile.style.left=(x*33)+'px';tile.style.top=(y*33)+'px';
}
function restoreLayout(){
 if(actor()!=='player')return;
 for(const [key,layout] of placedLayouts){
  const board=key.split(':')[0];
  if(layout.page!==Number(playerBoards[board].dataset.page||0))continue;
  const tiles=gridTiles(board),{cols,rows}=bounds(board);
  const owned=Number(playerBoards[board].dataset.capacity)||cols*rows;
  if(layout.sorted!==boardSorted(board)||tiles.length!==layout.positions.size||tiles.some(n=>{
   const e=layout.positions.get(+n.dataset.itemIndex);
   return !e||e.w!==+n.dataset.w||e.h!==+n.dataset.h||e.x+e.w>cols||(e.y+e.h-1)*cols+e.x+e.w>owned;
  })){placedLayouts.delete(key);continue;}
  for(const tile of tiles){const pos=layout.positions.get(+tile.dataset.itemIndex);positionTile(tile,pos.x,pos.y);}
 }
}
function cancelMove(){
 if(focus.holding===null)return false;
 focus.holding=null;syncEquipment();paintFocus();
 window.dispatchEvent(new Event('ouroboros-grid-move-cancel'));return true;
}
function dropItem(ix){
 if(actor()!=='player'||!Number.isInteger(ix)||!itemData[ix]||itemData[ix][6]==='quest')return;
 cancelMove();dropped.add(ix);const worn=equipped.get('player');
 for(const [slot,id] of Object.entries(worn))if(id===ix)delete worn[slot];
 if(selectedItem===ix)selectedItem=itemData.findIndex((_,i)=>!dropped.has(i));
 renderGrid();notify(itemData[ix][0]+' dropped.');
}
function moveItem(){
 if(blocked()||actor()!=='player')return;
 if(focus.equipment){
  if(focus.equipment==='stats'||focus.equipment.startsWith('tray-'))return;
  if(focus.holding!==null){socketAction(focus.equipment);return;}
  const worn={...equipped.get(actor())},ix=worn[focus.equipment];if(ix===undefined)return;
  delete worn[focus.equipment];if(!applyEquipment(worn))return;focus.holding=ix;syncEquipment();paintFocus();return;
 }
 if(focus.holding===null){
  const selected=selectedButton();if(!selected)return;
  focus.holding=Number(selected.dataset.itemIndex);focus.column=+selected.dataset.col;focus.row=+selected.dataset.row;
  notify('Choose an open cell for '+itemData[focus.holding][0]+'.');
 }else{
  const tiles=gridTiles(),held=tiles.find(n=>+n.dataset.itemIndex===focus.holding);
  if(!held){notify('Keep this item in its own storage box.');return;}
  const x=focus.column,y=focus.row,w=+held.dataset.w,h=+held.dataset.h,{cols,rows}=bounds(focus.board),owned=Number(playerBoards[focus.board].dataset.capacity)||cols*rows;
  if(x<0||y<0||x+w>cols||(y+h-1)*cols+x+w>owned){notify('That item needs unlocked space.');return;}
  if(tiles.some(other=>other!==held && x<+other.dataset.col+ +other.dataset.w && x+w>+other.dataset.col && y<+other.dataset.row+ +other.dataset.h && y+h>+other.dataset.row)){
   notify('Those cells are occupied.');return;
  }
  positionTile(held,x,y);held.click();
  const page=Number(playerBoards[focus.board].dataset.page||0);
  placedLayouts.set(focus.board+':'+page,{page,sorted:boardSorted(focus.board),positions:new Map(tiles.map(n=>[+n.dataset.itemIndex,{x:+n.dataset.col,y:+n.dataset.row,w:+n.dataset.w,h:+n.dataset.h}]))});
  focus.holding=null;
 }
 syncEquipment();paintFocus();
}
function paintFocus(){
 fitBoard35();clampGridFocus79();
 if(focus.board==='main'&&!focus.equipment&&!window.OuroborosSpecialTray?.open)returnMain79={column:focus.column,row:focus.row};
 const directional=promptDevice==='gamepad'||keyboardGrid;
 for(const button of equipmentButtons())button.toggleAttribute('data-pad-focus',directional&&equipmentKey(button)===focus.equipment&&invTab==='INVENTORY');
 if(padFrame.parentNode!==playerBoards[focus.board])playerBoards[focus.board].append(padFrame);
 const hide=!!focus.equipment||(!directional&&focus.holding===null)||invTab!=='INVENTORY'||!!itemAtCursor();if(padFrame.hidden!==hide)padFrame.hidden=hide;padFrame.style.cssText=`left:${focus.column*33}px;top:${focus.row*33}px;width:33px;height:33px`;
 if(promptDevice==='gamepad'||keyboardGrid)revealSpecial();
}
function armorSlots(){return ['body','head','boots','gaunt','shieldL','necklace','ringR','cape','pauldron'];}
function undress(){
 if(blocked()||current!=='inventory'||invTab!=='INVENTORY')return;
 const worn={...equipped.get(actor())},removed=armorSlots().filter(k=>k in worn);for(const k of removed)delete worn[k];if(!applyEquipment(worn))return;
 state.undressCount++;state.lastAction='unequip-armor';state.lastUndress={actor:actor(),items:removed.length,inventoryCount:itemData.length};
 syncEquipment();notify(removed.length?`${removed.length} armor items unequipped.`:'No armor is equipped.');
}
function applyEquipment(next){
 if(actor()==='player'){
  const worn=new Set(Object.values(next));
  const items=itemData.map((it,i)=>({it,i})).filter(({it,i})=>!worn.has(i)&&!dropped.has(i)&&(it[6]||'main')==='main').map(({it,i})=>{const [w,h]=itemSize(it);return {i,w,h};});
  const cols=inventoryCapacity.columns,rows=inventoryCapacity.totalRows,capacity=unlockedBackpackSlots();
  items.sort((a,b)=>Number(b.h>=4)-Number(a.h>=4));
  if(!packPreviewItems(items,cols,rows,capacity)&&!packPreviewItems([...items].sort((a,b)=>b.w*b.h-a.w*a.h),cols,rows,capacity)){
   notify('Not enough bag space to unequip this gear.');return false;
  }
 }
 equipped.set(actor(),next);focus.holding=null;syncEquipment();paintFocus();return true;
}
function syncEquipment(){const owner=actor();
 if(owner!==focusOwner){focus.board='main';focus.equipment=null;focus.column=focus.row=0;focusOwner=owner;focus.holding=null;}
 if(current!=='inventory'||invTab!=='INVENTORY')focus.holding=null;
 const worn=equipped.get(owner)||{};
 const stamp=owner+':'+JSON.stringify(worn);if(equipmentGridStamp!==stamp){equipmentGridStamp=stamp;renderGrid();}
 $('character45').dataset.undressed=String(!('body' in worn));
 for(const b of document.querySelectorAll('#equipment>.slot42')){
  const kind=b.dataset.kind,ix=worn[kind],it=itemData[ix],im=b.querySelector('.equipment-symbol-r31 img');if(!im)continue;
  const icon={necklace:'amulet',head:'head',ringR:'ring',weapon:'weapon',body:'body',shieldL:'shield',gaunt:'gaunt',boots:'boots'};
  const glyph={necklace:'amulet',head:'helm',ringR:'sapphire-ring',weapon:'longsword',body:'cuirass',shieldL:'shield',gaunt:'gloves',boots:'boots',ammo:'quiver',cape:'cloak',pauldron:'pauldron'};
  const path=it?(kind==='ammo'?'r60/quiver.png':kind==='shieldL'&&ix===9?'r60/shield.png':it[1]):'r60/'+glyph[kind]+'.png';
  const src=asset(path),empty=it?'':kind;
  if(im.getAttribute('src')!==src||im.dataset.emptySlot!==empty){
   im.dataset.emptySlot=empty;im.src=src;window.OuroborosEquipmentArt31?.fit(im);
  }
  for(const [axis,size] of [['w',it?.[2]],['h',it?.[3]]]){
   const value=size>0?(20+29*size)+'px':'1000px',prop='--item-'+axis;
   if(b.style.getPropertyValue(prop)!==value)b.style.setProperty(prop,value);
  }
  const label=it?it[0]:'Empty '+(b.dataset.forgedSlot||kind);
  if(it&&window.OuroborosInventoryInspect)b.removeAttribute('title');
  else if(b.title!==label)b.title=label;
  b.setAttribute('aria-label',(it?label+', ':'Empty ')+kind+' equipment slot');
  window.OuroborosLootFrames?.attach(b,owner,ix);
  if(it && window.OuroborosLootFrames)b.setAttribute('aria-label',label+', '+window.OuroborosLootFrames.info(owner,ix).metal[0]+', '+kind+' equipment slot');
  b.dataset.equipped=String(!!it);
 }
 for(const b of (owner==='player'?Object.keys(playerBoards).flatMap(board=>gridTiles(board)):gridTiles('main'))){
  const ix=Number(b.dataset.itemIndex);b.dataset.equipped='false';
  b.classList.toggle('favourite34',actor()==='player'&&favourites.has(ix));
  b.classList.toggle('held57',actor()==='player'&&focus.holding===ix);
 }
}
function selectedIndex(){if(focus.equipment)return equipped.get(actor())?.[focus.equipment]??null;const b=selectedButton();return b?Number(b.dataset.itemIndex):null;}
function equipmentSlot(name){
 const rules=[[/arrows|quiver/,'ammo'],[/buckler/,'shieldL'],[/pauldron|shoulder/,'pauldron'],[/cloak|cape/,'cape'],[/cuirass|armor|robe|trousers/,'body'],[/helmet|hood/,'head'],[/boot/,'boots'],[/gaunt|glove/,'gaunt'],[/shield/,'shieldL'],[/amulet|necklace/,'necklace'],[/ring/,'ringR'],[/sword|dagger|axe|mace|bow/,'weapon']];
 return rules.find(([match])=>match.test(name.toLowerCase()))?.[1];
}
function equipSelected(ix=selectedIndex()){
 if(arguments.length===0&&focus.equipment){if(focus.equipment==='special-access'){openSpecial79();return;}if(focus.equipment.startsWith('tray-')){window.OuroborosSpecialTray.select(focus.equipment.slice(5));focus.equipment=null;focus.row=focus.column=0;paintFocus();return;}if(focus.equipment==='stats'){if(focus.holding===null)window.OuroborosStatsOverlay?.open();}else socketAction(focus.equipment);return;}
 if(blocked()||actor()!=='player'||ix===null)return;
 const it=itemData[ix];if(!it)return;
 const slot=equipmentSlot(it[0]);if(!slot){notify(it[0]+' is not wearable.');return;}
 const worn={...equipped.get(actor())};if(worn[slot]===ix)delete worn[slot];else worn[slot]=ix;
 applyEquipment(worn);
}
function socketAction(slot){
 if(blocked()||actor()!=='player')return;
 const worn={...equipped.get(actor())},ix=focus.holding??selectedIndex();
 if(focus.holding===null&&worn[slot]!==undefined){delete worn[slot];}
 else if(ix!==null&&itemData[ix]&&equipmentSlot(itemData[ix][0])===slot){
  worn[slot]=ix;
 }else{notify('Select an item that fits this slot.');return;}
 applyEquipment(worn);
}
function pose(){if(blocked()||actor()!=='player')return;state.poseCount++;state.lastAction='pose';$('poseButton').click();}
function invoke(action){if(action==='close'&&window.OuroborosStatsOverlay?.active){OuroborosStatsOverlay.close();return;}if(blocked()||(invTab==='INVENTORY'&&actor()!=='player'&&['equip','move','favorite','pose'].includes(action)))return;const magic=invTab==='MAGIC';switch(action){case'equip':equipSelected();break;case'move':moveItem();break;case'favorite':if(magic)OuroborosMagic61.favourite();else{const ix=selectedIndex();if(ix!==null){if(favourites.has(ix))favourites.delete(ix);else favourites.add(ix);syncEquipment();}}break;case'actions':openActions();break;case'pose':pose();break;case'left':OuroborosMagic61.equip(true);break;case'right':OuroborosMagic61.equip(false);break;case'close':showScene('hud');break;case'rotate':OuroborosCharacter46?.reset?.();break;}}
function footerSync(){const pad=promptDevice==='gamepad',magic=invTab==='MAGIC';const hide=!['INVENTORY','MAGIC'].includes(invTab);if(footer.hidden!==hide)footer.hidden=hide;footer.dataset.device=pad?'gamepad':'keyboard';const key=invTab+':'+promptDevice+':'+!!window.OuroborosStatsOverlay?.active+':'+focus.board;if(key===footerKey)return;footerKey=key;
 const rows=window.OuroborosStatsOverlay?.active?[['B','Tab','Back','close']]:magic?[['D-pad','Click','Schools','schools'],['L stick','Wheel','Spells','spells'],['LT','RMB','Equip left','left'],['RT','E','Equip right','right'],['Y','F','Favourite','favorite'],['View','V','Actions','actions'],['B','Tab','Close','close']]:[['X','RMB','Equip','equip'],['A','LMB','Move','move'],['Y','F','Favourite','favorite'],['View','V','Item actions','actions'],['LS','P','Pose','pose']];
 footer.replaceChildren();for(const [gamepad,keyboard,label,action]of rows){const hint=['navigate','rotate','schools','spells'].includes(action),b=el(hint?'span':'button',hint?'gesture57':'',footer),key=pad?gamepad:keyboard;b.dataset.action=action;b.innerHTML=`<span class="key34" data-key="${key}">${glyph35(key)}</span><span>${label}</span>`;b.setAttribute('aria-label',key+': '+label);if(!hint)b.onclick=()=>invoke(action);}
}
function refresh(){if(refreshing)return;refreshing=true;try{
 if(!canvas.classList.contains('reference34'))canvas.classList.add('reference34');$('scene-inventory').dataset.pad34=String(promptDevice==='gamepad');state.input=promptDevice;fitBoard35();
 for(const [i,b]of [...$('inventoryTabs').children].entries()){if(!b.querySelector('.r34-tab-label')){const n=el('span','r34-tab-label',b);n.textContent=['INVENTORY','MAGIC','PERK TREE','MAP'][i];}}
 const pad=promptDevice==='gamepad',overflow=OuroborosParty43.roster.length>5;
 for(const [i,b]of [...side.querySelectorAll('.party-trigger34')].entries()){
  b.hidden=!pad&&!overflow;setText(b,pad?(i?'RT':'LT'):(i?'›':'‹'));
 }
 if(invTab==='MAGIC'&&!$('magicSchoolsFrame34')){const n=el('div','',$('nativePage'));n.id='magicSchoolsFrame34';n.innerHTML='<i class="shell-fill34">'+OuroborosComponentFit64.book(290,700,true,7,1536)+'</i><h2>SCHOOLS</h2>';}
 stats.dataset.portrait41=actor();syncStats();syncEquipment();footerSync();for(const b of footer.querySelectorAll('[data-action=pose],[data-action=equip],[data-action=move],[data-action=favorite]'))b.disabled=actor()!=='player'&&invTab==='INVENTORY';frames();paintFocus();
 window.OuroborosTabWater62?.decorate();
}finally{refreshing=false;}}
window.addEventListener('ouroboros-party-stats',syncEquipment);
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}
const oldInfo=itemInfo;itemInfo=function(it,w,h){oldInfo(it,w,h);const im=el('img','summary34-icon',$('itemInfo'));im.src=asset(it[1]);im.alt='';putFrame($('itemInfo'),500,44,4)};
const oldTabs=renderInvTabs;renderInvTabs=function(){oldTabs();refresh()};
const oldGrid=renderGrid;renderGrid=function(){
 oldGrid();restoreLayout();$('board').scrollTop=0;fitBoard35();refresh();
};
const oldPrompts=updatePrompts;updatePrompts=function(){oldPrompts();refresh()};
new MutationObserver(schedule).observe(canvas,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','data-party-actor']});
function pointerCell(e,board){
 const {rect,cols,rows}=bounds(board);focus.board=board;focus.equipment=null;
 focus.column=Math.floor((e.clientX-rect.left)*cols/rect.width);focus.row=Math.floor((e.clientY-rect.top)*rows/rect.height);
 clampGridFocus79();
}
for(const [board,surface] of Object.entries(playerBoards)){
 const target=board==='main'?$('board'):$(board+'Viewport65');
 target.addEventListener('wheel',e=>{e.preventDefault();},{passive:false});
 target.addEventListener('pointerdown',()=>{if(board==='main'&&window.OuroborosSpecialTray?.open)closeSpecial79();keyboardGrid=false;focus.equipment=null;paintFocus();},true);
 target.addEventListener('click',e=>{if(!e.target.closest('.bag-item')||focus.holding!==null)return;focus.board=board;},true);
target.addEventListener('pointermove',e=>{
 if(focus.holding===null||promptDevice==='gamepad')return;
 pointerCell(e,board);paintFocus();
});
target.addEventListener('click',e=>{
 if(e.detail===0||blocked()||actor()!=='player'||promptDevice==='gamepad'||focus.holding===null)return;
 e.stopPropagation();pointerCell(e,board);moveItem();
},true);
target.addEventListener('click',e=>{
 if(e.detail>0&&e.target.closest('.bag-item')&&actor()==='player'&&promptDevice!=='gamepad'&&!blocked()&&focus.holding===null)moveItem();
});
target.addEventListener('contextmenu',e=>{
 const tile=e.target.closest('.bag-item');if(!tile||actor()!=='player')return;
 e.preventDefault();if(blocked())return;
 focus.board=board;focus.equipment=null;tile.click();focus.column=+tile.dataset.col;focus.row=+tile.dataset.row;equipSelected(+tile.dataset.itemIndex);
});
target.addEventListener('focusin',e=>{
 const tile=e.target.closest('.bag-item');if(tile&&focus.holding===null){
  focus.board=board;focus.equipment=null;focus.column=+tile.dataset.col;focus.row=+tile.dataset.row;
  if(!tile.classList.contains('active'))tile.click();
 }
});
}
function activateSocket(e){
 const slot=e.target.closest('.slot42');if(!slot||actor()!=='player')return;
 e.preventDefault();e.stopPropagation();socketAction(slot.dataset.kind);
}
$('equipment').addEventListener('click',activateSocket,true);
$('equipment').addEventListener('contextmenu',activateSocket,true);
$('equipment').addEventListener('pointerdown',e=>{const slot=e.target.closest('.slot42');if(slot){focus.equipment=slot.dataset.kind;keyboardGrid=false;paintFocus();}},true);
window.addEventListener('keydown',e=>{
 if(current!=='inventory'||invTab!=='INVENTORY'||blocked()||e.altKey||e.metaKey||e.ctrlKey||
     e.target.matches('input,select,textarea')||!(e.target===document.body||e.target===$('screen')||$('board').contains(e.target)||sideStorage.contains(e.target)||$('equipment').contains(e.target)||e.target===$('characterStatsButton')||e.target===$('specialStorageAccess79')||e.target.closest('.inventory-pager79')))return;
 if(e.code==='Escape'&&cancelMove()){e.preventDefault();e.stopImmediatePropagation();return;}
 if((e.code==='Escape'||e.code==='Tab')&&closeSpecial79()){e.preventDefault();e.stopImmediatePropagation();return;}
 const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 if(arrows[e.key]){e.preventDefault();keyboardGrid=true;moveFocus(...arrows[e.key]);return;}
 if(e.code==='PageUp'||e.code==='PageDown'){e.preventDefault();return;}
 if(e.code==='KeyE'&&!e.repeat){e.preventDefault();equipSelected();}
 if(e.code==='Space'&&!e.repeat){e.preventDefault();moveItem();}
},true);
$('character45').addEventListener('pointerdown',e=>{if(promptDevice==='gamepad')return;const n=e.currentTarget;n.setPointerCapture(e.pointerId);let x=e.clientX,y=e.clientY;const move=q=>{OuroborosCharacter46?.step?.((q.clientX-x)/20,-(q.clientY-y)/20,.04);x=q.clientX;y=q.clientY;};n.addEventListener('pointermove',move);n.addEventListener('pointerup',()=>n.removeEventListener('pointermove',move),{once:true});});
function closeActions(){if(!modal)return;const p=$('popup');p.replaceChildren(...modal.nodes);p.classList.remove('actions34');p.hidden=$('veil').hidden=true;const origin=modal.origin;modal=null;if(origin?.isConnected&&origin.getClientRects().length)origin.focus({preventScroll:true});}
function openActions(equipment=false){if(blocked()&&!(equipment&&window.OuroborosStatsOverlay?.active&&$('popup').hidden))return;const m=OuroborosMorph62;if(!m.isForwarding())return m.action(()=>openActions(equipment),'modal-open',{scope:'modal',exit:false});
 const p=$('popup');const origin=document.activeElement;modal={nodes:[...p.childNodes],origin:origin===document.body?selectedButton():origin};p.replaceChildren();p.classList.add('actions34');p.hidden=$('veil').hidden=false;
 const h=el('h2','',p);h.textContent=equipment?'EQUIPMENT & LOADOUTS':'ITEM ACTIONS';const list=el('div',equipment?'equipment-manager34':'action-list34',p);
 const add=(label,run)=>{const b=el('button','',list);b.textContent=label;b.onclick=()=>{closeActions();run();};return b};
 if(equipment){
  const worn=equipped.get(actor())||{};
  for(const kind of ['head','body','gaunt','boots','weapon','shieldL','necklace','ringR','ammo','cape','pauldron']){
   const ix=worn[kind],b=add(kind.toUpperCase()+' · '+(ix===undefined?'Empty':itemData[ix][0]),()=>{
    if(actor()==='player'){const next={...worn};delete next[kind];applyEquipment(next);}else notify(itemData[ix][0]);
   });
   b.disabled=ix===undefined;
   if(ix!==undefined){const im=el('img','',b);im.src=asset(itemData[ix][1]);im.alt='';}
  }
  if(actor()==='player')loadouts.forEach((saved,i)=>{
   if(saved)add('Equip loadout '+(i+1),()=>{applyEquipment(Object.fromEntries(Object.entries(saved).filter(([,ix])=>!dropped.has(ix))));});
   add((saved?'Replace':'Save')+' loadout '+(i+1),()=>{loadouts[i]={...worn};notify('Loadout '+(i+1)+' saved.');});
  });
 }
 else if(invTab==='MAGIC'){add('Favourite',()=>OuroborosMagic61.favourite());add('Favourites only',()=>OuroborosMagic61.toggleFilter());add('Forget selected spell',()=>OuroborosMagic61.forget());add('Forgotten spells',()=>OuroborosMagic61.spellManager.open());}
 else{
  const ix=selectedIndex(),selected=selectedButton();
  add('Equipment & loadouts',()=>openActions(true));
  if(window.OuroborosForged)add('Character details',()=>OuroborosForged.details());
  if(selected){add('Inspect 3D model',()=>window.OuroborosConceptModelInspect62?.open(selected));add('Full Details',()=>window.OuroborosInventoryDetails?.open(selected,false));const chosen=window.OuroborosInventoryInspect?.model(selected);if(chosen&&equipmentSlot(chosen.baseName))add('Compare Equipped',()=>window.OuroborosInventoryDetails?.open(selected,true));}
  if(actor()==='player'){
   if(ix!==null&&equipmentSlot(itemData[ix][0]))add('Equip / unequip',()=>equipSelected(ix));
   if(ix!==null)add(favourites.has(ix)?'Remove favourite':'Favourite',()=>invoke('favorite'));
   if(focus.holding!==null)add('Cancel move',cancelMove);
   if(ix!==null&&itemData[ix][6]!=='quest')add('Drop selected item',()=>dropItem(ix));
   for(const id of dropped)add('Recover '+itemData[id][0],()=>{dropped.delete(id);selectedItem=id;renderGrid();notify(itemData[id][0]+' recovered.');});
   add('Character stats',()=>window.OuroborosStatsOverlay?.open());
   add('Sort inventory',()=>$('sortButton').click());
   if($('levelButton'))add('Level up',()=>$('levelButton').click());
   if($('settingsButton'))add('Settings',()=>$('settingsButton').click());
  }
 }
 const close=el('button','',p);close.id='popupNo';close.textContent='BACK';close.onclick=closeActions;list.querySelector('button:not(:disabled)')?.focus();
}
function tabStep(d){if(window.OuroborosUnified44){OuroborosUnified44.step(d);return;}const names=['INVENTORY','MAGIC','PERK TREE','MAP'];invTab=names[(names.indexOf(invTab)+d+4)%4];renderInvTabs();}
const repeat={x:{d:0,t:0},y:{d:0,t:0},spell:{d:0,t:0}};function stepRepeat(name,d,now){const r=repeat[name];if(d!==r.d){r.d=d;r.t=now+.34;return d;}if(d&&now>=r.t){r.t=now+.09;return d;}return 0;}
function dispatchPad(p,seconds=performance.now()/1000){
 const now=p.buttons.map(b=>!!b.pressed),old=lastPad||[],edge=i=>now[i]&&!old[i];lastPad=now;
 if(promptDevice!=='gamepad'||document.hidden)return;
 if(current==='dialogue'&&$('popup').hidden){
  const axis=p.axes?.[1]||0,dir=now[13]?1:now[12]?-1:Math.abs(axis)>.55?Math.sign(axis):0;
  const move=stepRepeat('y',dir,seconds);
  if(move)moveReply(move);
  if(edge(0))$('choiceList').querySelector('.active')?.click();
  if(edge(1))$('dialogueExit').click();
  return;
 }
 if(current==='pause'){if(!$('popup').hidden){if(edge(0))document.activeElement?.click();if(edge(1)||edge(8))$('popupNo')?.click();return;}if(edge(1)){window.ouroborosPauseExit?window.ouroborosPauseExit():$('pauseExit')?.click();return;}if(edge(0)){$('pauseSelect')?.click();return;}if(window.OuroborosUnified44&&edge(4)!==edge(5))OuroborosUnified44.step(edge(5)?1:-1);return;}
 if(current!=='inventory')return;
 if(window.OuroborosConceptModelInspect62?.active()){OuroborosConceptModelInspect62.handlePad(p,edge);return;}
 if(window.OuroborosInventoryDetails?.active()){OuroborosInventoryDetails.handlePad(now,edge,stepRepeat('x',now[15]?1:now[14]?-1:0,seconds),stepRepeat('y',now[13]?1:now[12]?-1:0,seconds));return;}
 if(window.OuroborosMessageChoices?.active())return;
 if(!$('popup').hidden){const buttons=[...$('popup').querySelectorAll('button:not(:disabled)')];let i=buttons.indexOf(document.activeElement);const d=stepRepeat('y',now[13]?1:now[12]?-1:0,seconds);if(d&&buttons.length)buttons[(Math.max(0,i)+d+buttons.length)%buttons.length].focus();if(edge(0))document.activeElement?.click();if(edge(1)||edge(8))$('popupNo')?.click();return;}
 if(window.OuroborosStatsOverlay?.active){if(edge(1)||edge(8)){OuroborosStatsOverlay.close();return;}if(edge(6))partyStep(-1);if(edge(7))partyStep(1);return;}
 if(edge(4))tabStep(-1);if(edge(5))tabStep(1);if(OuroborosMorph62.state.active)return;
 if(edge(1)){if(invTab==='INVENTORY'&&(cancelMove()||closeSpecial79()))return;showScene('hud');return;}if(edge(9)){showScene('pause');return;}if(edge(8))openActions();
 if(invTab==='INVENTORY'){
  if(edge(6))equipWeapon80(true);if(edge(7))equipWeapon80(false);if(edge(10))pose();if(edge(11))toggleTooltip80();if(edge(0)){if(partyFocus80!==null)partyButtons80()[partyFocus80]?.click();else invoke('move');}if(edge(2))invoke('equip');if(edge(3))invoke('favorite');
  const dx=stepRepeat('x',now[15]?1:now[14]?-1:0,seconds),dy=stepRepeat('y',now[13]?1:now[12]?-1:0,seconds);if(dx||dy)moveFocus(dx,dy);
 }else if(invTab==='MAGIC'){
  const category=stepRepeat('y',now[13]||now[15]?1:now[12]||now[14]?-1:0,seconds);if(category)OuroborosMagic61.step(category);
  const y=p.axes[1]||0,spell=stepRepeat('spell',Math.abs(y)>.55?Math.sign(y):0,seconds);if(spell)OuroborosMagic61.moveSelection(spell);
  if(edge(6))OuroborosMagic61.equip(true);if(edge(7))OuroborosMagic61.equip(false);if(edge(3))OuroborosMagic61.favourite();
 }
}
function poll(now){if(now-lastTime>16){lastTime=now;const v=window.OuroborosCharacter46?.view;if(v)$('character45').style.setProperty('--pan41',(Math.sin(v.yaw*Math.PI/180)*20)+'px');const p=[...(navigator.getGamepads?.()||[])].find(p=>p?.connected&&p.mapping==='standard');if(p)dispatchPad(p,now/1000);else lastPad=null;}requestAnimationFrame(poll)}
window.addEventListener('keydown',e=>{if(current!=='inventory'||e.repeat||e.target.matches('input,select,textarea'))return;if(modal)return;if(blocked())return;if(e.code==='KeyV'){e.preventDefault();openActions();}if(invTab==='INVENTORY'&&e.code==='KeyP'){e.preventDefault();pose();}if(e.code==='KeyF'){e.preventDefault();invoke('favorite');}},true);
if(window.__previewDelivery)window.__previewDelivery.revision='R45';
style.textContent+=`#inventoryShell34,#magicSchoolsFrame34{background:none!important}.shell-fill34{position:absolute;inset:8px;pointer-events:none;z-index:0;opacity:var(--book47-opacity)}.shell-fill34>svg{width:100%;height:100%}#magicSchoolsFrame34 h2{position:relative;z-index:1}#scene-inventory #boardInner:after{content:'';position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(to right,#8b7f6c66 1px,transparent 1px),linear-gradient(to bottom,#8b7f6c66 1px,transparent 1px);background-size:33px 33px;z-index:2}#scene-inventory #board .bag-item{z-index:3}`;
style.textContent+=`#screen #referenceControls34 .key34{font-family:Arial,sans-serif!important;font-size:14px!important;letter-spacing:0!important}#screen #referenceControls34[data-device=gamepad] .key34[data-key=A],#screen #referenceControls34[data-device=gamepad] .key34[data-key=B],#screen #referenceControls34[data-device=gamepad] .key34[data-key=X],#screen #referenceControls34[data-device=gamepad] .key34[data-key=Y]{border:1px solid currentColor;border-radius:50%;min-width:20px;height:20px;line-height:20px;font-weight:700;text-align:center}#screen #referenceControls34 button{transition:transform .16s ease}#screen #referenceControls34 button:hover:not(:disabled),#screen #referenceControls34 button:focus-visible{transform:translateY(-1px) scale(1.04);z-index:2}#screen #referenceControls34 button:before,#screen #referenceControls34 button:after{content:'';position:absolute;left:10%;width:80%;height:7px;pointer-events:none;background:radial-gradient(ellipse,#cce7ffb0,transparent 70%);opacity:0;transition:opacity .16s}#screen #referenceControls34 button:before{top:-5px}#screen #referenceControls34 button:after{bottom:-5px}#screen #referenceControls34 button:hover:not(:disabled):before,#screen #referenceControls34 button:hover:not(:disabled):after,#screen #referenceControls34 button:focus-visible:before,#screen #referenceControls34 button:focus-visible:after{opacity:1}#screen #referenceControls34 button:disabled{opacity:.4}`;

function contentRows79(){
 return inventoryCapacity.totalRows;
}
function fitBoard35(){
 const board=$('board'),inside=$('boardInner'),rows=contentRows79();
 const concept=document.documentElement.hasAttribute('data-concept-inventory-r62');
 const columns=Number(inside.dataset.columns)||inventoryCapacity.columns,scale=concept?1:Math.min(inventoryCapacity.columns/columns,inventoryCapacity.totalRows/rows);inside.style.setProperty('--board-fit35',scale);inside.style.setProperty('--physical-height',(rows*33)+'px');
 inside.style.height=rows*33+'px';
 for(const n of inside.querySelectorAll('.locked-cell,.grid-padding79')){const hidden=parseFloat(n.style.top||'0')>=rows*33;if(n.hidden!==hidden)n.hidden=hidden;}
 if(!concept){inside.style.left='0';inside.style.width=columns*33+'px';}
 // Leave one screen pixel (at least 1.5% of a cell) clear on every edge.
 // Main, follower and side boards have different world-to-screen scales.
 for(const surface of Object.values(playerBoards)){
  const width=surface.getBoundingClientRect().width;
  if(!width || !surface.clientWidth)continue;
  const density=width/surface.clientWidth*(window.devicePixelRatio||1);
  const inset=Math.min(8,Math.max(33*.015,1/density))+'px';
  if(surface.style.getPropertyValue('--grid-art-inset')!==inset)surface.style.setProperty('--grid-art-inset',inset);
 }
 board.scrollTop=board.scrollLeft=0;board.dataset.totalSlots=String(inventoryTotalCells);board.dataset.columns=String(columns);board.dataset.rows=String(rows);board.dataset.visibleRows=String(rows);
}
function glyph35(key){
 const svg=body=>`<svg viewBox="0 0 36 32" aria-hidden="true">${body}</svg>`;
 if(['RMB','LMB','Mouse','Drag','Click','Wheel'].includes(key))return svg(`<rect x="9" y="2" width="18" height="28" rx="8" fill="#111318" stroke="currentColor" stroke-width="1.4"/>${key==='RMB'?'<path d="M19 3q7 0 7 9v4h-7Z" fill="currentColor"/>':key==='LMB'||key==='Click'?'<path d="M17 3q-7 0-7 9v4h7Z" fill="currentColor"/>':''}<path d="M18 3v12M10 16h16" stroke="currentColor"/><rect x="16.5" y="7" width="3" height="6" rx="1.5" fill="${key==='Wheel'?'white':'#b8b8b8'}"/>`);
 if(key==='D-pad')return svg('<path d="M14 2h8v10h10v8H22v10h-8V20H4v-8h10Z" fill="#13151b" stroke="currentColor" stroke-width="1.5"/>');
 if(key==='View')return svg('<rect x="7" y="5" width="17" height="17" rx="2" fill="none" stroke="currentColor"/><rect x="13" y="11" width="17" height="17" rx="2" fill="#14171b" stroke="currentColor"/>');
 if(['L stick','R stick','L3','R3'].includes(key))return svg(`<circle cx="18" cy="16" r="13" fill="#14171b" stroke="currentColor" stroke-width="1.5"/><text x="18" y="21" text-anchor="middle" fill="currentColor" font-family="Arial" font-size="15">${key[0]}</text>${key.endsWith('3')?'<path d="M14 2l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2"/>':''}`);
 const face=['A','B','X','Y'].includes(key);
 return svg(`${face?'<circle cx="18" cy="16" r="12" fill="#14171b" stroke="currentColor" stroke-width="1.5"/>':'<rect x="3" y="4" width="30" height="24" rx="3" fill="#14171b" stroke="currentColor"/>'}<text x="18" y="21" text-anchor="middle" fill="currentColor" font-family="Arial" font-size="${key.length>2?11:15}">${key}</text>`);
}
const tabPrompts35=window.updateOuroborosTabPrompts;window.updateOuroborosTabPrompts=()=>{tabPrompts35();for(const [i,id]of ['tabLeft','tabRight'].entries()){const b=$(id);b.innerHTML=promptDevice==='gamepad'?glyph35(i?'RB':'LB'):`<span aria-hidden="true">${i?'›':'‹'}</span>`;b.setAttribute('aria-label',(i?'Next':'Previous')+' main tab');}};
window.updateOuroborosTabPrompts();
$('board').addEventListener('scroll',()=>{$('board').scrollLeft=0;window.OuroborosConceptInventory62?.updateRange();});
style.textContent+=`
#screen #scene-inventory #invCanvas .r34-tab-label,#screen #scene-inventory #invCanvas h2,#screen #scene-inventory #invCanvas .t,#screen #scene-inventory #invCanvas .resist34 small,#screen #scene-inventory #invCanvas .resist34 strong,#screen #scene-inventory #invCanvas #itemInfo *,#screen #scene-inventory #invCanvas #referenceControls34 button>span:not(.key34),#screen #scene-inventory #invCanvas .spell34-facts small,#screen #scene-inventory #invCanvas .spell34-facts strong,#screen #scene-inventory #invCanvas .inventory-footer,#gridCap35{font-family:OuroborosReferenceSerif,Georgia,serif!important}
#screen #scene-inventory .inventory-title34{font-size:30px!important}#screen #magicSchoolsFrame34 h2{font-size:32px!important}#screen .spell34-facts small{font-size:13px!important}#screen .spell34-facts strong{font-size:18px!important}#screen .stat-card34:has(#carrySlots42)>.t:last-child{font-size:22px!important}
#screen #referenceControls34 button{font-size:18px!important;letter-spacing:0!important}
#screen #referenceControls34 button>span:not(.key34){font-size:18px!important;letter-spacing:0!important;line-height:24px!important}
#screen #referenceControls34 .key34 svg text{font-family:Arial,sans-serif!important}
#scene-inventory .regen34{height:18px!important}#scene-inventory .regen34>.t{font-size:16px!important;line-height:18px!important}#scene-inventory .regen34>.t:last-child{font-size:17px!important}
@font-face{font-family:OuroborosReferenceSerif;src:url('../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_fonts/OUROBOROS_REFERENCE_SERIF.ttf')}
#scene-inventory #invCanvas.native-state #inventoryTabs{top:26px!important}
#scene-inventory #invCanvas.native-state #inventoryTabs>button{height:54px!important}
#scene-inventory #nativeView37{display:none!important}
#scene-inventory .native44-handoff{left:126px!important;top:136px!important;width:1284px!important;height:656px!important}
#scene-inventory .native44-handoff .magic42-title{top:100px!important;text-align:center}
#scene-inventory .native44-handoff .magic42-prose{top:210px!important;left:170px!important;right:170px!important;text-align:center;max-height:none;overflow:visible;white-space:normal}
#scene-inventory .native44-handoff .magic28-content{overflow:hidden}
#scene-inventory .stat-card34:last-of-type>.t:last-child{font-size:22px!important}#scene-inventory .resist34>small{font-size:17px!important}#gridCap35{position:absolute;left:297px;top:561px;width:198px;height:33px;background:#0c0e10;color:#b5afa3;font:17px/33px OuroborosReferenceSerif;text-align:center;z-index:5;letter-spacing:2px}
#screen #referenceControls34{top:807px;height:48px;gap:0;padding:4px 13px;background:#080a0e;box-sizing:border-box}
#screen #referenceControls34 button{height:36px;display:flex;align-items:center;justify-content:center;padding:0 8px;gap:5px;font:18px/24px OuroborosReferenceSerif;white-space:nowrap;min-width:0}
#screen #referenceControls34 button[data-action=navigate],#screen #referenceControls34 button[data-action=pose],#screen #referenceControls34 button[data-action=close]{border-left:1px solid #9a918066}
#screen #referenceControls34 button>.frame34,#screen #referenceControls34 button>.selection48-border,#screen #referenceControls34 button>.surface47,#screen #referenceControls34 button>.control47-frame,#screen #referenceControls34 button>.fit52-layer{display:none!important}
#screen #referenceControls34 .key34{display:block!important;flex:0 0 30px!important;width:30px!important;height:30px!important;min-width:0!important;border:0!important;line-height:1!important;margin:0!important;border-radius:0!important}
#referenceControls34 .key34>svg{width:100%;height:100%;display:block}
#screen #tabLeft,#screen #tabRight{padding:0!important;border:0;background:none!important;box-shadow:none!important;color:#e6e3dc!important;font:32px/32px Georgia!important}
#screen #tabLeft svg text,#screen #tabRight svg text{font-family:Arial,sans-serif!important}#screen #tabLeft>svg,#screen #tabRight>svg{width:44px!important;height:32px!important}
#scene-inventory #equipment .equipment-symbol-r31{inset:8%!important}
#scene-inventory #equipment .square42{width:44px!important;height:44px!important}
#screen #scene-inventory .magic61-category[data-magic-category="7"]>span{font-size:15px!important}
#screen .stat-card34:has(#carrySlots42)>.t:not(:last-child){font-size:13px!important}
`;


const plate41=el('img','stats-plate41',side);plate41.src=image41('ouroboros_stats_plate_r41.png');plate41.alt='';
const q41='#screen #scene-inventory #invCanvas.reference34';
style.textContent+=`
@font-face{font-family:OuroborosStats41;src:url('../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_fonts/OUROBOROS_STATS_R41.ttf');font-style:normal;font-weight:400;font-display:block}
${q41} .stats42,${q41} .stats42 .t,${q41} .resist34>small,${q41} .resist34>strong,${q41} .party43-tab .name{font-family:OuroborosStats41,OuroborosReferenceSerif,serif!important;font-weight:400!important}
${q41} .side-stats{background:none!important;border:0!important}
${q41} .side-stats:before,${q41} .side-stats:after,${q41} .side-stats>.frame34,${q41} .side-stats>.component-book64,${q41} .side-stats>.fit52-layer,${q41} .side-stats>.inventory-frame-r31{display:none!important}
${q41} .stats-plate41{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;pointer-events:none;z-index:0;image-rendering:auto}
${q41} .stats42{inset:auto!important;left:0!important;top:0!important;width:309px!important;height:543px!important;transform:scale(1.3186003683241252)!important;transform-origin:0 0;z-index:1}
${q41} .stats42>[data-stat-anchor42="12:2"]{left:15px!important;top:82px!important;width:279px!important;font-size:17.5px!important;line-height:19px!important;text-transform:uppercase}
${q41} .stats42>[data-stat-anchor42="14:161"]{left:99px!important;top:113px!important;width:190px!important;font-size:13px!important;line-height:15px!important}
${q41} .stats42>[data-stat-anchor42="106:162"]{left:100px!important;top:136px!important;width:20px!important;font-size:10px!important;line-height:10.5px!important;background:#070808!important}
${q41} .stats42>[data-stat-anchor42="12:284"]{left:102px!important;top:333px!important;width:107px!important;font-size:14px!important;line-height:16px!important}
${q41} .stats42>[data-stat-anchor42="90:457"]{left:23px!important;top:486px!important;width:70px!important;font-size:12px!important;line-height:14px!important;text-align:left!important}
${q41} .stats42>[data-stat-anchor42="42:460"],${q41} .stats42>[data-stat-anchor42="252:460"]{top:511px!important;font-size:14px!important;line-height:16px!important;color:#e4d045!important}
${q41} .stats42>[data-stat-anchor42="42:460"]{left:164px!important;width:50px!important}
${q41} .stats42>[data-stat-anchor42="252:460"]{left:215px!important;width:74px!important}
${q41} .stats42>:has(>#inventoryProgress){left:119px!important;top:138px!important;width:165px!important;height:6px!important;box-shadow:none!important;border:0!important}
${q41} .stats42>:has(>#inventoryProgress):before,${q41} .stats42>:has(>#inventoryProgress):after{display:none!important}
${q41} .portrait42{left:18px!important;top:102px!important;width:68px!important;height:46px!important;background:none!important}
${q41} .portrait42>.fit52-layer,${q41} .portrait42>.frame34{display:none!important}
${q41} .portrait42 .face{inset:0!important;left:0!important;top:0!important;width:68px!important;height:46px!important;transform:none!important;background-size:contain!important;background-position:center!important;background-repeat:no-repeat!important}
${q41} .stat-card34{width:94px!important;height:80px!important;background:none!important}
${q41} .stat-card34>svg,${q41} .stat-card34>.frame34,${q41} .resist34>.frame34{display:none!important}
${q41} .stat-card34>img{left:35px;top:17px;width:24px;height:25px;object-fit:contain}
${q41} .stat-card34>.t:not(:last-child),${q41} .stat-card34:has(#carrySlots42)>.t:not(:last-child){left:2px!important;top:43px!important;width:90px!important;font-size:12.5px!important;line-height:14px!important;color:#efe9d9!important;text-transform:uppercase!important;letter-spacing:0!important}
${q41} .stat-card34:has(#carrySlots42)>.t:not(:last-child){font-size:11.5px!important}
${q41} .stat-card34>.t:last-child{left:2px!important;top:60px!important;width:90px!important;font-size:17px!important;line-height:19px!important;color:#efe9d9!important;letter-spacing:0!important}
${q41} .stat-card34:has(#carrySlots42)>.t:last-child{font-size:16px!important}
${q41} .resist34{width:140px!important;height:35px!important;background:none!important}
${q41} .resist34>img{left:7px;top:5px;width:25px;height:25px;object-fit:contain}
${q41} .resist34>small{left:45px!important;top:11px!important;font-size:11.5px!important;line-height:14px!important;text-transform:uppercase!important;color:#efe9d9!important;letter-spacing:0!important}
${q41} .resist34>strong{right:10px!important;top:10px!important;font-size:13px!important;line-height:15px!important;color:#efe9d9!important}
${q41} .stats-extras41,${q41} .stats-extras38{display:none!important}
${q41} .regen34{left:27px!important;width:260px!important;height:16px!important}
${q41} .regen34[data-resource=health]{top:433px!important;--regen-color41:#dc4f54}
${q41} .regen34[data-resource=magicka]{top:450.5px!important;--regen-color41:#40b3e4}
${q41} .regen34[data-resource=stamina]{top:468px!important;--regen-color41:#44bf6f}
${q41} .regen34>.t,${q41} .regen34>.t:last-child{top:0!important;font-size:12.5px!important;line-height:15px!important;color:var(--regen-color41)!important;letter-spacing:0!important}
${q41} .regen34>.t{left:21px!important;width:198px!important}
${q41} .regen34>.t:last-child{left:auto!important;right:0!important;width:49px!important}
${q41} .regen34>img{left:0!important;top:3px!important;width:10px!important;height:10px!important;object-fit:contain}
${q41} .regeneration-cross41{position:absolute;left:1px;top:4px;width:8px;height:8px;background:var(--regen-color41);clip-path:polygon(32% 0,68% 0,68% 32%,100% 32%,100% 68%,68% 68%,68% 100%,32% 100%,32% 68%,0 68%,0 32%,32% 32%)}
${q41} .party43-tabs{left:0!important;top:0!important;width:309px!important;height:74px!important;display:block!important;transform:scale(1.3186003683241252);transform-origin:0 0}
${q41} .party43-tab{position:absolute!important;top:14px!important;height:57px!important;padding:0!important;background:none!important;box-shadow:none!important;border:0!important}
${q41} .party43-tab:nth-child(1){left:16px;width:55px}${q41} .party43-tab:nth-child(2){left:77px;width:53px}${q41} .party43-tab:nth-child(3){left:137px;width:50px}${q41} .party43-tab:nth-child(4){left:193px;width:52px}${q41} .party43-tab:nth-child(5){left:251px;width:49px}
${q41} .party43-tab[aria-selected=true]{outline:1px solid #d0ab71!important;outline-offset:-1px;background:linear-gradient(transparent 70%,#5f141eaf 70%)!important}
${q41} .party43-tab>.frame34,${q41} .party43-tab>.fit52-layer,${q41} .party43-tab>.selection48-border,${q41} .party43-tab>.surface47,${q41} .party43-tab>.control47-frame{display:none!important}
${q41} .party43-tab .photo{left:2px!important;right:2px!important;top:2px!important;height:40px!important;background-size:cover!important;background-position:center 15%!important;background-repeat:no-repeat!important}
${Object.entries(portraits41).map(([id,url])=>`${q41} .party43-tab[data-actor=${id}] .photo,${q41} .stats42[data-portrait41=${id}] .portrait42 .face{background-image:url('${url}')!important}`).join('\n')}
${q41} .party43-tab .name{left:2px!important;right:2px!important;bottom:2px!important;font-size:10px!important;line-height:13px!important;text-transform:uppercase!important;letter-spacing:0!important}
${q41} .party-trigger34{top:106.8066px!important;width:14.5046px!important;height:21.0976px!important;padding:0!important;font-size:12px!important;line-height:20px!important;background:none!important;border:0!important}
${q41} .party-trigger34.previous{left:3.9558px!important}${q41} .party-trigger34.next{left:388.9871px!important}
${q41} .party-trigger34>.frame34,${q41} .party-trigger34>.fit52-layer{display:none!important}
${q41} #equipment{left:26.3720px!important;top:661.9374px!important;width:85px!important;height:30px!important;transform:scale(1.3186003683241252)!important;transform-origin:0 0;z-index:3}
${q41} #equipment>.slot42,${q41} #equipment .square42{width:30px!important;height:30px!important}
${q41} #equipment>.slot42[data-kind=ringR]{left:48px!important}
${q41} #equipment .square42>svg,${q41} #equipment .square42>.frame34{display:none!important}
${q41} #character45{left:663.7px!important;top:122px!important;width:345.6px!important;height:658.8px!important;overflow:hidden}
${q41} #character45:before{inset:0;background-size:1658.88px 933.12px;background-position:-680.4px -157.68px;transform:translateX(var(--pan41,0px))}
${q41} #character45>svg{width:100%!important;height:100%!important;object-fit:contain;transform:translateX(var(--pan41,0px))!important}
${q41} #itemInfo{padding:4px 8px 4px 51px!important;display:flex!important;flex-wrap:nowrap;gap:8px!important;align-items:center;font-size:18px!important;line-height:20px!important}
${q41} #itemInfo>strong{font-size:20px!important;line-height:24px!important;max-width:68%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${q41} #itemInfo>span{font-size:15px!important;line-height:18px!important;margin-left:auto;white-space:nowrap}
${q41} #itemInfo>.summary34-icon{left:4px;top:4px;width:38px;height:36px;object-fit:contain}
${q41} .inventory-footer,${q41} .inventory-footer span{font-size:16px!important;line-height:20px!important}
${q41} #referenceControls34{left:24px!important;top:825px!important;width:1488px!important;height:32px!important;padding:1px 12px!important;gap:0!important}
${q41} #referenceControls34 button{height:30px!important;flex:1 1 0!important;padding:0 6px!important;gap:5px!important}
${q41} #referenceControls34 button>span:not(.key34){font-size:18px!important;line-height:24px!important}
${q41} #referenceControls34 .key34{width:24px!important;height:24px!important;flex:0 0 24px!important}
${q41} #referenceControls34 .key34 svg text{font-size:13px!important}
${q41} .magic42-names{left:342px!important;top:96px!important;width:585px!important;height:716px!important}
${q41} .magic42-info{left:939px!important;top:96px!important;width:573px!important;height:716px!important}
${q41} .magic61-categories{left:42px!important;top:166px!important;width:270px!important;gap:10px!important}
${q41} .magic61-category{width:270px!important;height:68px!important}
${q41} .magic61-category>span{width:184px!important;top:22px!important}
${q41} .magic42-rows{left:38px!important;top:135px!important;width:509px!important;gap:7px!important}
${q41} .magic42-row{width:509px!important;height:79px!important;min-height:79px!important}
${q41} #nativePage:has(#magic61-effects-filter) .magic42-rows{gap:8px!important}
${q41} #nativePage:has(#magic61-effects-filter) .magic42-row{height:67px!important;min-height:67px!important}
${q41} .magic42-live-preview{left:33px!important;top:82px!important;width:507px!important;height:338.84925px!important}
${q41} .spell34-facts{left:50.5px!important;top:436px!important;gap:20px!important}
${q41} .spell34-facts>div{width:144px!important;height:130px!important;flex:none}
${q41} .magic42-info:has(.spell34-facts) .magic42-prose{top:592px!important;max-height:80px!important}
${q41} .magic42-info:has(.spell34-facts) .magic42-prose-pages{top:680px!important;bottom:auto!important}
${q41} .magic34-words{top:570px!important;font-size:13px!important;line-height:17px!important}
${q41} .native44-handoff{left:24px!important;top:96px!important;width:1488px!important;height:716px!important}
`;

document.querySelector('.brand b').textContent='R45 · NORDIC GOTHIC · LIVE INVENTORY';
itemInfo(itemData[selectedItem||0],...itemSize(itemData[selectedItem||0]));refresh();requestAnimationFrame(poll);
})();

