/* R38: size by reading role, at the shared 1280 x 720 screen scale.
 * Inventory's 1536 x 864 art space uses the same roles multiplied by 1.2.
 * Selection changes light/frame emphasis, never the text's size.
 */
(()=>{'use strict';
const roles={title:26,section:22,navigation:18,primary:20,body:18,label:16,value:22,action:18,key:16,confirmation:22};
const px=(role,inventory=false)=>(roles[role]*(inventory?1.2:1))+'px';
const style=document.createElement('style');style.id='typography-r38';style.textContent=`
#screen{--text-title38:${px('title')};--text-body38:${px('body')};--text-action38:${px('action')}}
/* Journal: one clear title, then objective, then explanation. */
#screen #scene-pause #pauseTabs button>.reference-tab-copy37{font-size:${px('navigation')}!important;line-height:1.25!important}
#screen #scene-pause .pause-head{font-size:${px('label')}!important}
#screen #scene-pause[data-pause-tab] #pauseSide button{font-size:${px('primary')}!important;line-height:1.25!important;padding:10px 16px!important;min-height:46px!important}
#screen #scene-pause #pauseRight h2,#screen #scene-pause .quest-heading h2{font-size:${px('title')}!important;line-height:1.25!important;font-weight:400!important}
#screen #scene-pause #pauseRight h3{font-size:${px('section')}!important;line-height:1.35!important;margin:14px 0 18px!important}
#screen #scene-pause #pauseRight p,#screen #scene-pause #pauseRight label,#screen #scene-pause #pauseRight td,#screen #scene-pause #pauseRight .stat-row{font-size:${px('body')}!important;line-height:1.5!important}
#screen #scene-pause .pause-foot button,#screen #scene-dialogue .exitbox button{font-size:${px('action')}!important;line-height:1.3!important}
#screen #scene-pause .pause-foot .key,#screen #scene-dialogue .exitbox .key{font-size:${px('key')}!important;line-height:1.25!important}
#screen #scene-pause .pause-level{font-size:${px('label')}!important;line-height:1.3!important}
/* Loading: useful information is larger than its input hint. */
#screen #scene-loading .level-banner label,#screen #scene-loading .location-banner{font-size:${px('section')}!important;line-height:1.25!important}
#screen #scene-loading .level-banner .xp-value{font-size:${px('label')}!important;line-height:19px!important}
#screen #scene-loading .level-banner .xp-track{height:19px!important;bottom:-7px!important}
#screen #scene-loading .loading-tip-text,#screen #scene-loading .loading-tip-text>span{font-size:${px('body')}!important;line-height:1.38!important}
#screen #scene-loading .loading-tip-text>span:first-line{font-size:${px('section')}!important}
#screen #scene-loading .loading-prompts59,#screen #scene-loading .loading-prompts59 button{font-size:${px('action')}!important;line-height:1.3!important}
#screen #scene-loading .loading-prompts59 .key{font-size:${px('key')}!important}
/* Dialogue choices may wrap; they never shrink to fit a long sentence. */
#screen #scene-dialogue .choice-list button{font-size:${px('body')}!important;line-height:1.3!important;height:auto!important;min-height:40px!important;max-height:none!important;white-space:normal!important;overflow-wrap:break-word;padding:8px 12px!important}
/* Confirmation is a short decision, not a second title screen. */
#screen #scene-messages .sample-message{padding:76px 72px!important;gap:38px!important;display:flex!important;flex-direction:column!important;justify-content:center!important}
#screen #scene-messages .sample-message p{font-size:${px('confirmation')}!important;line-height:1.5!important;max-width:720px!important;max-height:none!important;margin:0 auto!important}
#screen #scene-messages .sample-message .keyline button{font-size:${px('confirmation')}!important;line-height:1.3!important}
#screen #scene-messages .sample-message .keyline .key{font-size:${px('key')}!important}
#screen #popup{font-size:${px('body')}!important;padding:34px 40px!important;gap:24px!important}
#screen #popup h2{font-size:${px('title')}!important;line-height:1.25!important}
#screen #popup p{font-size:${px('body')}!important;line-height:1.5!important}
#screen #popup .buttons button,#screen #popup.actions34 button{font-size:${px('action')}!important;line-height:1.3!important}
/* Inventory and Magic share one hierarchy despite their larger authoring space. */
#screen #scene-inventory #invCanvas .r34-tab-label{font-size:${px('navigation',true)}!important;line-height:26px!important;top:14px!important}
#screen #scene-inventory .inventory-title34,#screen #scene-inventory .magic42-title,#screen #magicSchoolsFrame34 h2{font-size:${px('title',true)}!important;line-height:38px!important}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="12:2"]{font-size:28.8px!important;line-height:31px!important}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="14:161"]{font-size:${px('body',true)}!important;line-height:26px!important}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="106:162"]{font-size:${px('label',true)}!important;width:46px!important;line-height:23px!important}
#screen #scene-inventory #inventoryProgress{font-size:18px!important}
#screen #scene-inventory .stats42>:has(>#inventoryProgress){left:161px!important;width:206px!important}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="12:284"]{font-size:${px('section',true)}!important;line-height:30px!important}
#screen #scene-inventory .stat-card34>.t:not(:last-child),#screen #scene-inventory .stat-card34:has(#carrySlots42)>.t:not(:last-child){font-size:16.8px!important;line-height:22px!important;text-transform:none!important}
#screen #scene-inventory .stat-card34>.t:last-child{font-size:${px('value',true)}!important;line-height:29px!important;font-variant-numeric:tabular-nums}
#screen #scene-inventory .stat-card34:has(#carrySlots42)>.t:last-child{font-size:23px!important}
#screen #scene-inventory .resist34>small{font-size:18px!important;line-height:22px!important;text-transform:none!important}
#screen #scene-inventory .resist34>strong{font-size:${px('body',true)}!important;line-height:25px!important;font-variant-numeric:tabular-nums}
#screen #scene-inventory .stats-extras38{font-family:OuroborosReferenceSerif,Georgia,serif!important;font-size:18px!important;line-height:20px!important}
#screen #scene-inventory .regen34>.t,#screen #scene-inventory .regen34>.t:last-child{font-size:18px!important;line-height:20px!important}
#screen #scene-inventory .regen34{height:20px!important}
#screen #scene-inventory .regen34{top:var(--regen-top38)!important}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="90:457"]{top:543px!important;font-size:16px!important;line-height:18px!important}
#screen #scene-inventory #equipment{top:564px!important}
#screen #scene-inventory #equipment>.slot42,#screen #scene-inventory #equipment .square42{width:30px!important;height:30px!important}
#screen #scene-inventory #equipment>.slot42[data-kind=ringR]{left:38px!important}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="42:460"],#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="252:460"]{top:563px!important;font-size:${px('body',true)}!important;line-height:26px!important}
#screen #scene-inventory .party43-tab .name{font-size:15px!important;line-height:19px!important;text-transform:none!important;letter-spacing:0!important}
#screen #scene-inventory #itemInfo>strong{font-size:${px('primary',true)}!important;line-height:28px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#screen #scene-inventory #itemInfo>span{font-size:${px('label',true)}!important;line-height:25px!important}
#screen #scene-inventory .inventory-footer,#screen #scene-inventory .inventory-footer span{font-family:OuroborosReferenceSerif,Georgia,serif!important;font-size:18px!important;line-height:23px!important}
#screen #scene-inventory .magic61-filter{font-size:${px('body',true)}!important;line-height:27px!important}
#screen #scene-inventory .magic42-row>strong{font-size:${px('primary',true)}!important;line-height:29px!important;right:126px!important;overflow:hidden;text-overflow:ellipsis}
#screen #scene-inventory .magic42-row>small{font-size:18px!important;line-height:23px!important;width:110px!important;top:27px!important}
#screen #scene-inventory .magic61-category>span,#screen #scene-inventory .magic61-category[data-magic-category="7"]>span{font-size:20px!important;line-height:24px!important;text-transform:none!important}
#screen #scene-inventory .spell34-facts small{font-size:16.8px!important;line-height:23px!important;text-transform:none!important}
#screen #scene-inventory .spell34-facts strong{font-size:20px!important;line-height:27px!important}
#screen #scene-inventory .magic42-prose{font-size:${px('body',true)}!important;line-height:1.4!important}
#screen #scene-inventory .magic42-count,#screen #scene-inventory .magic42-pager,#screen #scene-inventory .magic42-pager button,#screen #scene-inventory .magic62-archive{font-family:OuroborosReferenceSerif,Georgia,serif!important;font-size:18px!important;line-height:24px!important}
#screen #referenceControls34 button>span:not(.key34){font-size:18px!important;line-height:26px!important}
#screen #referenceControls34 button{flex:1 0 auto!important;padding:0 6px!important;gap:4px!important}
#screen #referenceControls34 .key34 svg text{font-size:16px!important}
#screen #referenceControls34 .key34{font-size:16px!important;flex-shrink:0}
#screen #referenceControls34 .key34 svg{overflow:visible}
#screen #tabLeft,#screen #tabRight,#screen .party-trigger34{font-size:18px!important}
#screen #tabLeft svg text,#screen #tabRight svg text{font-size:16px!important}
/* Secondary save metadata stays subordinate to the selected save name. */
#screen .save-row strong{font-size:${px('primary')}!important;line-height:1.3!important}
#screen .save-row small,#screen .save-row span{font-size:${px('label')}!important;line-height:1.35!important}
`;
document.head.append(style);
const titleCase=s=>s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
function write(n,text){if(n&&n.textContent!==text)n.textContent=text;}
function refresh(){
 for(const n of document.querySelectorAll('.stat-card34>.t:not(:last-child),.resist34>small,.spell34-facts small,.magic61-category>span')){
  let text=titleCase(n.textContent);if(text==='Carry Slots')text='Carry slots';if(text==='Magicka Cost')text='Magicka cost';if(text==='Status Effects')text='Status effects';write(n,text);
 }
 document.querySelectorAll('.regen34').forEach((n,i)=>n.style.setProperty('--regen-top38',(478+i*20)+'px'));
 for(const n of document.querySelectorAll('.stats42>div'))if(n.textContent.startsWith('Magic ')&&n.textContent.includes('Disease '))n.classList.add('stats-extras38');
 for(const n of document.querySelectorAll('#itemInfo>strong,.magic42-row>strong,.party43-tab')){const text=n.textContent.trim();if(n.title!==text)n.title=text;}
 const revision=window.OuroborosPreviewRevision||'R38';const label=document.querySelector('.brand b');if(label)write(label,'FIX 62 '+revision);
 if(window.__previewDelivery)window.__previewDelivery.revision=revision;
}
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh()});}
new MutationObserver(records=>{if(records.some(r=>r.type==='childList'))schedule()}).observe(document.getElementById('screen'),{childList:true,subtree:true});
window.OuroborosTypography38={roles,refresh};refresh();
})();
