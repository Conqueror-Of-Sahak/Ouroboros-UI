/* R43 approved concept. Geometry is shared with native in
   authoring/generated/r43/preview-layout-spec-r43.json. Live nodes, handlers,
   party records, equipment IDs and all264 inventory slots remain authoritative. */
(()=>{'use strict';
const $=id=>document.getElementById(id),stage=$('invCanvas');if(!stage||!window.OuroborosReferenceArt37)return;
stage.classList.add('concept43');
const ratio=732/552,q='#screen #scene-inventory #invCanvas.concept43',font='OuroborosReferenceSerif,Georgia,serif';
const image=inventoryMaterial;
const style=document.createElement('style');style.id='concept-r43';style.textContent=`
${q},${q} .stats42,${q} .stats42 .t,${q} .resist34>small,${q} .resist34>strong,${q} .party43-tab .name,${q} h2,${q} button,${q} .magic42-prose{font-family:${font}!important;font-weight:400!important;font-synthesis:none!important}
${q} #inventoryShell34{left:10px!important;top:20px!important;width:1516px!important;height:800px!important;border-radius:0!important}
${q} #inventoryShell34>.frame34,${q} .bag-frame>.frame34,${q} #characterPanel46>.frame34,${q} #itemInfo>.frame34,${q} #referenceControls34>.frame34,${q} #magicSchoolsFrame34>.frame34,${q} #inventoryTabs>button>.frame34,${q} .magic61-category>.frame34,${q} .magic42-panel>.magic42-frame{display:none!important}
${q} #characterPanel46>.component-book64,${q} .bag-frame>.component-book64,${q} #magicSchoolsFrame34>.shell-fill34,${q} .magic42-panel>.magic42-surface,${q} .stats-plate41{display:none!important}
.concept-frame43{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;pointer-events:none!important;z-index:1;image-rendering:auto}
${q} #conceptNavFrame43{position:absolute;left:360px;top:26px;width:816px;height:46px;pointer-events:none;z-index:9}
${q} #inventoryTabs{left:360px!important;top:26px!important;width:816px!important;height:46px!important;gap:0!important;background:rgba(3,6,8,.46)!important}
${q} #inventoryTabs>button{width:204px!important;flex:0 0 204px!important;height:46px!important;background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important}
${q} #inventoryTabs>button>:is(.tab-icon61,.tab-mist61,.tab-water62,.component-book64,.focus-halo-r27,.engraved-normal,.engraved-glow){display:none!important}
${q} #inventoryTabs .r34-tab-label{left:4px!important;right:4px!important;top:12px!important;line-height:23px!important;font-size:18px!important;letter-spacing:1.7px!important}
${q} #inventoryTabs>button:not(:last-of-type):after{content:'◇';display:block!important;position:absolute;right:-5px;top:14px;color:#aaa49b;font:12px/18px Georgia;z-index:5;pointer-events:none}
${q} #inventoryTabs>button.active:before{content:'';display:block!important;position:absolute!important;left:18px!important;right:18px!important;top:auto!important;bottom:1px!important;width:auto!important;height:2px!important;background:linear-gradient(90deg,transparent,#a7e6f2 20%,#d5f4fb 50%,#a7e6f2 80%,transparent)!important;box-shadow:0 0 5px #87cdd677;z-index:4;pointer-events:none}
${q} #inventoryTabs>button.active>.r34-tab-label{color:#f5f5ef!important;text-shadow:0 0 5px #a4e6f155}
${q} #tabLeft,${q} #tabRight{top:32px!important;width:32px!important;height:32px!important;font-size:22px!important}
${q} #tabLeft{left:322px!important}${q} #tabRight{left:1182px!important}
${q} .inventory-title34{display:none!important}
${q} .bag-frame{left:20px!important;top:82px!important;width:410px!important;height:738px!important;background:none!important}
${q} #board{left:27px!important;top:88px!important;width:396px!important;height:726px!important;border:0!important;box-shadow:inset 0 0 0 1px #77766a77!important;background:none!important}
${q} #boardInner,${q} #boardInner:after{background-image:linear-gradient(to right,#a09c884a 1px,transparent 1px),linear-gradient(to bottom,#a09c884a 1px,transparent 1px)!important;background-size:33px 33px!important}
${q} #board .locked-cell:before{font-size:26px!important;color:#7d7f76!important;opacity:.65!important}
${q} #board .bag-item.active{outline:1px solid #a9e4ee!important;outline-offset:-2px;background:#88c9da12!important}
${q} #gridCap35{font:14px/33px ${font}!important;letter-spacing:1px!important;background:#0b0f10!important;color:#b5b4a7!important}
${q} #characterPanel46{left:438px!important;top:84px!important;width:640px!important;height:732px!important;background:none!important;border:0!important;box-shadow:none!important;overflow:visible!important;z-index:2!important;pointer-events:none!important}
${q} #characterPanel46:before,${q} #characterPanel46:after{content:'';display:block!important;position:absolute;top:0;bottom:0;width:1px;background:linear-gradient(transparent,#b4ae8e 4%,#8d8871 96%,transparent);pointer-events:none;opacity:.6}
${q} #characterPanel46:before{left:-12px!important}${q} #characterPanel46:after{right:-12px!important}
${q} #character45{left:582px!important;top:110px!important;width:352px!important;height:680px!important}
/* The reference photo includes a printed R-stick legend just below the boots. */
${q} #character45:before{mask-image:linear-gradient(90deg,transparent,#000 9%,#000 94%,transparent),linear-gradient(to bottom,#000 654px,transparent 658px);mask-composite:intersect}

${q} #equipment{left:0!important;top:0!important;width:640px!important;height:732px!important;transform:none!important;z-index:3;overflow:visible!important;pointer-events:none!important}
${q} #equipment>.slot42{display:block!important;transform:none!important;background:none!important;pointer-events:auto!important}
${q} #equipment .square42{left:0!important;top:0!important;width:100%!important;height:100%!important;background:none!important}
${q} #equipment .square42>:is(svg,.frame34,.fit52-layer,.component-book64){display:none!important}
${q} #equipment .equipment-symbol-r31{inset:13%!important}
${q} #equipment .more42{display:block!important;left:177px!important;top:686px!important;width:130px!important;height:20px!important;padding:0!important;font:14px/20px ${font}!important;background:none!important;border:0!important;text-decoration:none;color:#cec9bd!important;pointer-events:auto!important}
${q} #equipment .loadouts42{display:none!important}
${q} .side-stats{left:1085px!important;top:84px!important;width:430px!important;height:732px!important}
${q} .stats42{width:309px!important;height:552px!important;transform:scale(${ratio})!important;transform-origin:0 0!important}
${q} .stats42>[data-stat-anchor42="12:2"]{left:86px!important;top:96px!important;width:220px!important;font-size:${24/ratio}px!important;line-height:1.15!important;text-align:left!important;letter-spacing:1.1px!important}
${q} .stats42>[data-stat-anchor42="14:161"]{left:86px!important;top:120px!important;width:220px!important;font-size:${14/ratio}px!important;line-height:1.15!important;text-align:left!important}
${q} .stats42>[data-stat-anchor42="106:162"]{display:none!important}
${q} .stats42>:has(>#inventoryProgress){left:88px!important;top:138px!important;width:212px!important;height:19px!important;background:#05090c!important;border:0!important;border-radius:0!important;box-shadow:none!important}
${q} #inventoryProgress{left:3px!important;top:4px!important;bottom:4px!important;border-radius:0!important}
${q} .xp-number43{position:absolute;right:9px;top:2px;font:${13/ratio}px/15px ${font};color:#e7e9e3;z-index:4;pointer-events:none}
${q} .portrait42{left:4px!important;top:92px!important;width:60px!important;height:64px!important;overflow:visible!important}
${q} .portrait42 .face{left:2px!important;top:2px!important;width:56px!important;height:60px!important;background-size:cover!important;background-position:center 15%!important}
${q} .stat-card34{width:99px!important;background:none!important}
${q} .stat-card34>img{left:35px!important;top:17px!important;width:29px!important;height:29px!important;object-fit:contain!important}
${q} .stat-card34>:is(svg,.frame34){display:none!important}
${q} .stat-arch43{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
${q} .stat-card34>.t:not(:last-child),${q} .stat-card34:has(#carrySlots42)>.t:not(:last-child){left:2px!important;top:48px!important;width:95px!important;font-size:${12/ratio}px!important;line-height:1.15!important;letter-spacing:.4px!important;color:#e7e3d9!important}
${q} .stat-card34>.t:last-child,${q} .stat-card34:has(#carrySlots42)>.t:last-child{left:2px!important;top:61px!important;width:95px!important;font-size:${23/ratio}px!important;line-height:1.1!important;text-align:center!important;color:#e7e3d9!important}
${q} .stat-card34[data-row43="1"]>img{top:24px!important}
${q} .stat-card34[data-row43="1"]>.t:not(:last-child){top:56px!important}
${q} .stat-card34[data-row43="1"]>.t:last-child{top:71px!important}
${q} .stats42>[data-stat-anchor42="12:284"]{left:4px!important;top:361px!important;width:301px!important;font-size:${15/ratio}px!important;line-height:16px!important;text-align:left!important;letter-spacing:.6px!important}
${q} .resist34{width:150px!important;height:31px!important;border-bottom:1px solid #7d7b655c;box-sizing:border-box}
${q} .resist34>img{left:4px!important;top:4px!important;width:23px!important;height:23px!important;object-fit:contain!important}
${q} .resist34>small{left:34px!important;top:11px!important;font-size:${12/ratio}px!important;line-height:12px!important;letter-spacing:.4px!important;color:#e7e3d9!important}
${q} .resist34>strong{right:4px!important;top:8px!important;font-size:${18/ratio}px!important;line-height:17px!important;color:#e7e3d9!important}
${q} .regen34{left:4px!important;width:297px!important;height:19px!important;border-bottom:1px solid #78776355}
${q} .regen34[data-resource=health]{top:454px!important}${q} .regen34[data-resource=magicka]{top:476px!important}${q} .regen34[data-resource=stamina]{top:496px!important}
${q} .regen34>img,${q} .regen34>.regeneration-cross41{display:none!important}
${q} .regen34>.t{left:4px!important;top:0!important;width:246px!important;font-size:${17/ratio}px!important;line-height:18px!important;color:#e7e3d9!important}
${q} .regen34>.t:last-child{left:auto!important;right:3px!important;width:49px!important;font-size:${18/ratio}px!important;line-height:18px!important;color:var(--regen-color41)!important}
${q} .stats42>[data-stat-anchor42="90:457"]{left:37px!important;top:531px!important;width:87px!important;font-size:${16/ratio}px!important;line-height:14px!important}
${q} .stats42>[data-stat-anchor42="42:460"]{left:204px!important;top:531px!important;width:37px!important;font-size:${16/ratio}px!important;line-height:14px!important;color:#e7e3d9!important}
${q} .stats42>[data-stat-anchor42="252:460"]{left:244px!important;top:528px!important;width:59px!important;font-size:${21/ratio}px!important;line-height:18px!important;color:#e7e3d9!important;text-align:right!important}
${q} .stats-misc43{position:absolute;left:3px;top:518px;width:303px;height:32px;border-top:1px solid #8e897370}
${q} .stats-misc43:after{content:'';position:absolute;left:150px;top:4px;bottom:1px;border-left:1px solid #8e897370}
${q} .stats-misc43>img{position:absolute;left:4px;top:5px;width:24px;height:24px;object-fit:contain}
${q} .stats-misc43>img:last-child{left:160px;width:35px}
${q} .party43-tabs{left:0!important;top:0!important;width:309px!important;height:79px!important;transform:scale(${ratio})!important;transform-origin:0 0!important}
${q} .party43-tab{top:0!important;width:59px!important;height:77px!important;background:none!important;overflow:visible!important;border:0!important;box-shadow:none!important}
${q} .party43-tab:nth-child(1){left:0!important}${q} .party43-tab:nth-child(2){left:62.5px!important}${q} .party43-tab:nth-child(3){left:125px!important}${q} .party43-tab:nth-child(4){left:187.5px!important}${q} .party43-tab:nth-child(5){left:250px!important}
${q} .party43-tab .photo{left:2px!important;right:2px!important;top:2px!important;height:59px!important;background-size:cover!important;background-position:center 15%!important}
${q} .party43-tab .name{left:0!important;right:0!important;bottom:2px!important;font-size:${11/ratio}px!important;line-height:12px!important;letter-spacing:.25px!important}
${q} .party43-tab[aria-selected=true]{outline:1px solid #a9d3dc!important;outline-offset:-1px!important;background:#78badf0a!important}
${q} .party-trigger34{top:107px!important;width:14px!important;height:22px!important;font-size:11px!important}
${q} .party-trigger34.previous{left:-16px!important}${q} .party-trigger34.next{left:${309*ratio+2}px!important}
${q} #itemInfo{left:40px!important;top:680px!important;width:420px!important;height:118px!important;padding:8px 8px 8px 116px!important;display:block!important;gap:0!important;overflow:hidden!important}
${q} #itemInfo>.summary34-icon{left:10px!important;top:4px!important;width:82px!important;height:78px!important;object-fit:contain!important}
${q} #itemInfo>strong{display:block!important;max-width:100%!important;font:27px/34px ${font}!important;letter-spacing:.8px!important;white-space:nowrap}
${q} #itemInfo>span{display:flex!important;gap:18px!important;margin:7px 0 0!important;font:17px/24px ${font}!important;color:#e7e3d9!important;white-space:nowrap!important;max-height:40px!important;overflow:hidden!important}
${q} #itemInfo .item-fact43{display:inline-flex;align-items:baseline;gap:7px}
${q} #itemInfo .item-fact43 b{font:21px/24px ${font}!important;font-weight:400!important}
${q} .inventory-footer{left:148px!important;top:802px!important;width:396px!important;height:12px!important;font:12px/12px ${font}!important;text-align:right!important;opacity:.75}
${q} .inventory-footer>span{font:12px/12px ${font}!important}
${q} #referenceControls34{left:24px!important;top:826px!important;width:1488px!important;height:28px!important;padding:0!important;gap:18px!important;background:none!important;border:0!important;box-shadow:none!important}
${q} #referenceControls34>button{height:28px!important;flex:0 1 auto!important;padding:0 3px!important;gap:5px!important;border:0!important;background:none!important;box-shadow:none!important;justify-content:flex-start!important}
${q} #referenceControls34>button>span:not(.key34){font:16px/24px ${font}!important}
${q} #referenceControls34 .key34{width:20px!important;height:22px!important;flex:0 0 20px!important}
${q} #magicSchoolsFrame34{left:24px!important;top:96px!important;width:282px!important;height:716px!important;background:none!important}
${q} #magicSchoolsFrame34 h2{margin:18px 22px!important;font:21px/28px ${font}!important;letter-spacing:1px!important}
${q} .magic42-names{left:330px!important;top:96px!important;width:336px!important;height:716px!important;background:none!important}
${q} .magic42-info{left:690px!important;top:96px!important;width:822px!important;height:716px!important;background:none!important}
${q} .magic42-panel .magic28-content{overflow:visible!important}
${q} .magic42-names:before,${q} .magic42-info:before{content:'';display:block!important;position:absolute;left:-12px;top:10px;bottom:12px;width:1px;background:linear-gradient(transparent,#b4ae8e 4%,#8d8871 96%,transparent);opacity:.7;pointer-events:none}
${q} .magic61-categories{left:42px!important;top:156px!important;width:246px!important;height:640px!important;gap:0!important;display:block!important}
${q} .magic61-category{position:absolute!important;left:0!important;width:246px!important;height:68px!important;min-height:0!important;padding:0!important;transform:none!important;background:none!important;border:0!important;border-bottom:1px solid #85836e66!important;box-shadow:none!important}
${q} .magic61-category>span{left:76px!important;top:23px!important;width:164px!important;height:22px!important;font:19px/22px ${font}!important;letter-spacing:0!important;white-space:nowrap!important}
${q} .magic61-category>.category-icon62{left:13px!important;top:9px!important;width:48px!important;height:48px!important;object-fit:contain!important;transform:none!important;scale:1!important;mask:none!important}
${q} .magic61-category>:is(.category-plate62,.category-mist62,.tab-water62,.frame34,.focus-halo-r27,.component-book64,.selection48-border){display:none!important}
${q} .magic61-category.active:before,${q} .magic42-row[aria-selected=true]:before{content:'';position:absolute;inset:1px 0 0;pointer-events:none;border-top:1px solid #b4edf2;border-bottom:1px solid #b4edf2;box-shadow:0 -3px 8px #a0d6df16,0 3px 8px #a0d6df16;background:linear-gradient(90deg,#80cadd0e,transparent)}
${q} .magic61-category.active:after,${q} .magic42-row[aria-selected=true]:after{content:'◇';position:absolute;right:-5px;top:calc(50% - 10px);font:18px/20px Georgia!important;color:#c4f1f6;text-shadow:0 0 5px #72cde3}
${q} .magic61-category[data-compact43=true]{height:35px!important;border-bottom:0!important}
${q} .magic61-category[data-compact43=true]>span{left:43px!important;top:7px!important;width:198px!important;font-size:16px!important;line-height:20px!important}
${q} .magic61-category[data-compact43=true]>.category-icon62{left:9px!important;top:4px!important;width:27px!important;height:27px!important}
${q} .magic61-category[data-magic-category="8"]>.category-icon62{display:none!important}
${q} .magic42-names .magic42-title{left:18px!important;top:18px!important;right:18px!important;font:21px/28px ${font}!important;letter-spacing:1px!important}
${q} .magic42-names .magic42-rule{display:none!important}
${q} .magic42-names .magic61-filter{left:18px!important;right:18px!important;top:auto!important;bottom:47px!important;font:14px/21px ${font}!important;gap:7px!important}
${q} .magic61-filter input{width:13px!important;height:13px!important}
${q} .magic42-rows{left:18px!important;top:60px!important;width:300px!important;gap:0!important;height:auto!important}
${q} .magic42-row,${q} #nativePage:has(#magic61-effects-filter) .magic42-row{width:300px!important;height:76px!important;min-height:76px!important;border:0!important;border-bottom:1px solid #85836e66!important;background:none!important;box-shadow:none!important}
${q} .magic42-row>strong{left:77px!important;right:13px!important;top:25px!important;font:21px/26px ${font}!important;white-space:nowrap!important;text-overflow:ellipsis;overflow:hidden}
${q} .magic42-row>small{display:none!important}
${q} .magic42-row>:is(.selection48-border,.control47-frame,.surface47,.component-book64,.fit52-layer,.frame34,.focus-halo-r27){display:none!important}
${q} .magic34-thumb{left:9px!important;top:8px!important;width:52px!important;height:60px!important;display:none!important}
${q} .magic34-icon,${q} .spell-icon43{position:absolute;left:10px!important;top:9px!important;width:50px!important;height:58px!important;object-fit:contain!important}
${q} .magic42-row>.remaining{top:52px!important;left:77px!important;right:5px!important;font:12px/16px ${font}!important}
${q} .magic42-count{left:auto!important;right:18px!important;bottom:61px!important;font:14px/22px ${font}!important;white-space:nowrap!important}
${q} .magic42-names .magic61-filter{left:18px!important;right:auto!important;bottom:61px!important;white-space:nowrap!important}
${q} .magic42-pager{left:auto!important;right:18px!important;top:auto!important;bottom:16px!important;width:112px!important;height:32px!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:6px!important;font:16px/24px ${font}!important;white-space:nowrap!important}
${q} .magic42-pager>span{flex:0 0 44px!important;text-align:center!important;font:16px/24px ${font}!important;white-space:nowrap!important}
${q} .magic42-pager button{position:relative!important;width:28px!important;min-width:28px!important;height:32px!important;flex:0 0 28px!important;display:grid!important;place-items:center!important;border:0!important;background:none!important;padding:0!important;font:18px/24px ${font}!important}
${q} .magic42-prose-pages button{border:0!important;background:none!important;padding:0 5px!important;font:16px/22px ${font}!important}
${q} .magic62-archive{left:18px!important;right:auto!important;top:auto!important;bottom:16px!important;width:162px!important;height:32px!important;padding:0!important;font:16px/24px ${font}!important;background:none!important;border:0!important;white-space:nowrap!important}
${q} :is(.magic62-archive,.magic42-pager button,.magic42-prose-pages button)>:is(.selection48-border,.control47-frame,.surface47,.component-book64,.fit52-layer,.frame34,.focus-halo-r27,.engraved-normal,.engraved-glow){display:none!important}
${q} :is(.magic62-archive,.magic42-pager button,.magic42-prose-pages button)>.control-label-r30{position:relative!important;inset:auto!important;max-width:none!important;font:inherit!important;line-height:inherit!important;white-space:nowrap!important;scale:1!important;z-index:2}
${q} :is(.magic62-archive,.magic42-pager button,.magic42-prose-pages button):is(:hover,:focus-visible):not(:disabled){color:#f6f4e6!important;text-shadow:0 0 6px #a9dce777!important}
${q} .magic42-info .magic42-live-preview{left:16px!important;top:14px!important;width:790px!important;height:404px!important;overflow:hidden!important;border:0!important;background:#05090c!important}
${q} .magic42-info .magic42-title{left:16px!important;right:16px!important;top:429px!important;height:39px!important;text-align:center!important;font:31px/39px ${font}!important;letter-spacing:1.3px!important}
${q} .magic42-info>.magic42-rule,${q} .magic42-info .magic42-rule{display:none!important}
${q} .spell34-facts{left:16px!important;top:480px!important;width:790px!important;height:72px!important;display:flex!important;gap:0!important;border-top:1px solid #9d967c99!important;border-bottom:1px solid #9d967c99!important}
${q} .spell34-facts>div{width:33.333333%!important;height:72px!important;flex:1 1 0!important;border-right:1px solid #9d967c77!important;background:none!important}
${q} .spell34-facts>div:last-child{border-right:0!important}
${q} .spell34-facts>div>svg{display:none!important}
${q} .spell34-facts small{left:78px!important;right:8px!important;top:10px!important;text-align:left!important;font:13px/17px ${font}!important;letter-spacing:.4px!important}
${q} .spell34-facts strong{left:78px!important;right:8px!important;top:29px!important;text-align:left!important;font:23px/31px ${font}!important;white-space:nowrap}
${q} .magic42-info:has(.spell34-facts) .magic42-prose{left:24px!important;right:24px!important;top:580px!important;max-height:112px!important;font:22px/1.5 ${font}!important;letter-spacing:0!important}
${q} .magic42-info:has(.spell34-facts) .magic42-prose-pages{top:auto!important;bottom:0!important;left:24px!important;right:24px!important;font:14px/20px ${font}!important}
${q} .magic34-words{left:24px!important;right:24px!important;top:559px!important;font:13px/18px ${font}!important}
${q} .magic42-info:has(.magic34-words) .magic42-prose{top:604px!important;max-height:88px!important}
${q} .magic42-info:has(.magic42-effect-stat) .magic42-title{top:40px!important}
${q} .magic42-info:has(.magic42-effect-stat) .magic42-prose{left:36px!important;right:36px!important;top:350px!important;font:22px/1.5 ${font}!important;max-height:300px!important}
`;
const gear={"head": [6.5, 4.5, 78, 82], "body": [-2.5, 105.5, 96, 124], "gaunt": [9.5, 251.5, 72, 76], "boots": [8.5, 362.5, 74, 98], "cape": [-0.5, 474.5, 92, 118], "necklace": [454.5, 15.5, 54, 60], "ammo": [449.0, 114.5, 65, 106], "shieldL": [434.5, 234.5, 94, 110], "weapon": [436.5, 348.0, 90, 127], "ringR": [460.5, 512.5, 42, 42]};
const slotLabels59={"head": "Helm", "body": "Chest", "gaunt": "Gloves", "boots": "Boots", "cape": "Cape", "necklace": "Amulet", "ammo": "Ammunition", "shieldL": "Shield", "weapon": "Weapon", "ringR": "Ring"};
for(const [kind,[x,y,w,h]]of Object.entries(gear))style.textContent+=`${q} #equipment>.slot42[data-kind=${kind}]{left:${x}px!important;top:${y}px!important;width:${w}px!important;height:${h}px!important}`;
for(let i=0;i<6;i++)style.textContent+=`${q} .stat-card34[data-index43="${i}"]{left:${3+(i%3)*102}px!important;top:${i<3?168:252}px!important;height:${i<3?84:94}px!important}`;
for(let i=0;i<4;i++)style.textContent+=`${q} .resist34[data-index43="${i}"]{left:${3+(i%2)*153}px!important;top:${375+Math.floor(i/2)*36}px!important}`;
const categoryOrder=[8,1,2,0,3,4,5,6,7];for(const [i,id]of categoryOrder.entries())style.textContent+=`${q} .magic61-category[data-magic-category="${id}"]{top:${i<6?i*68:444+(i-6)*39}px!important}`;
style.textContent+=`#screen #scene-pause .reference-quest37{filter:none!important}
#screen #scene-pause .fix36-scrollbar .scroll-track{background:none!important}
#screen #scene-pause .fix36-scrollbar .scroll-track:before{content:'';position:absolute;top:0;bottom:0;left:4px;width:2px;background:linear-gradient(90deg,#4a4b43,#9b9b87);pointer-events:none}
#screen #scene-pause .fix36-scrollbar .scroll-thumb{left:-4px!important;width:18px!important;background:none!important;border:0!important;box-shadow:none!important}
#screen #scene-pause .fix36-scrollbar .scroll-thumb:before{content:'';position:absolute;inset:0 6px;background:linear-gradient(90deg,#777568,#c3bd9f 45%,#777568);border:1px solid #b4b09a;box-sizing:border-box;pointer-events:none}
#screen #scene-pause .fix36-scrollbar .scroll-thumb:focus-visible{outline:1px solid #b9dce5;outline-offset:1px}`;
document.head.append(style);
const archImage=new Image();archImage.onload=()=>schedule();archImage.src=image('ouroboros_arch_master_r43.png');
const frameHosts=new Map();let queued=false;
function frame(host,type='selection',scale=.75){
 if(!host)return;if(host.closest('#scene-inventory')&&!type.startsWith('inventory-'))type='inventory-'+type;let c=host.querySelector(':scope>.concept-frame43');if(!c){c=document.createElement('canvas');c.className='concept-frame43';c.ariaHidden='true';host.prepend(c);}
 frameHosts.set(host,{canvas:c,type,scale});const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
 if(window.OuroborosWire44?.frame(c,w,h,scale))return;
 const key=[w,h,type,scale,OuroborosReferenceArt37.density(c,w,h)].join(':');if(c.dataset.conceptKey!==key){c.dataset.conceptKey=key;OuroborosReferenceArt37.paint(c,type,w,h,scale,false);}
}
function arch(host){
 let c=host.querySelector(':scope>.stat-arch43');if(!c){c=document.createElement('canvas');c.className='stat-arch43';c.ariaHidden='true';host.prepend(c);}
 if(window.OuroborosWire44?.arch(c,host.clientWidth,host.clientHeight))return;
 if(!archImage.naturalWidth)return;const w=host.clientWidth,h=host.clientHeight,d=OuroborosReferenceArt37.density(c,w,h),key=[w,h,d,archImage.naturalWidth].join(':');if(!w||!h||c.dataset.key43===key)return;
 c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);const x=c.getContext('2d');x.scale(d,d);x.imageSmoothingQuality='high';
 const s=w/1254,cap=760*s,foot=224*s,gap=Math.max(0,h-cap-foot);
 // One source scale for peak, corners, sill and posts. Only straight posts
 // repeat/crop to fit the two approved card heights; carving never stretches.
 x.drawImage(archImage,0,0,1254,760,0,0,w,cap);
 x.drawImage(archImage,0,1030,1254,224,0,h-foot,w,foot);
 for(const sx of [0,1144])for(let y=0;y<gap-.001;){const n=Math.min(230*s,gap-y);x.drawImage(archImage,sx,800,110,n/s,sx*s,cap+y,110*s,n);y+=n;}
 c.dataset.key43=key;
}
// Browser-only sample combat/value metadata. Weight remains the existing
// record's live field. Native code continues to obtain facts from game records.
const sampleItemFacts43={
 'Steel Plate Armor':{armor:40,value:750},'Iron Armor':{armor:25,value:125},'Leather Armor':{armor:26,value:125},Trousers:{armor:0,value:2},
 'Iron Sword':{damage:8,value:25},'Steel Greatsword':{damage:17,value:200},'Iron Boots':{armor:10,value:25},'Iron Gauntlets':{armor:10,value:25},'Iron Helmet':{armor:15,value:60},'Iron Shield':{armor:20,value:60},
 'Minor Healing':{value:17},'Minor Magicka':{value:20},'Minor Stamina':{value:20},'Silver Ring':{value:30},Amulet:{value:40}
};
function itemFacts43(it){const host=$('itemInfo'),line=host?.querySelector(':scope>span');if(!line||!it)return;
 const sample=sampleItemFacts43[it[0]]||{},facts=[];if(sample.damage!=null)facts.push(['Damage',sample.damage]);else if(sample.armor!=null)facts.push(['Armor',sample.armor]);facts.push(['Slots',itemSize(it).reduce((w,h)=>w*h,1)],['Value',sample.value??'—']);
 line.replaceChildren();for(const [label,value]of facts){const span=document.createElement('span');span.className='item-fact43';span.append(document.createTextNode(label+' '));const b=document.createElement('b');b.textContent=value;span.append(b);line.append(span);}
}
const previousItemInfo43=itemInfo;itemInfo=function(it,w,h){previousItemInfo43(it,w,h);itemFacts43(it);};
const spellSymbols={Oakflesh:'alteration',Candlelight:'destruction',Stoneflesh:'conjuration',Magelight:'restoration','Detect Life':'illusion',Telekinesis:'alteration'};
function refresh(){
 queued=false;const stats=document.querySelector('.stats42');if(!stats)return;
 const eq=$('equipment'),panel=$('characterPanel46');if(eq&&panel&&eq.parentElement!==panel.parentElement)panel.after(eq);
 if(eq)for(const button of eq.querySelectorAll('.slot42[data-kind]')){const label=slotLabels59[button.dataset.kind];if(label&&button.dataset.slotLabel!==label)button.dataset.slotLabel=label;}
 for(const [i,card]of [...stats.querySelectorAll('.stat-card34')].entries()){card.dataset.index43=i;card.dataset.row43=i<3?'0':'1';arch(card);}
 for(const [i,n]of [...stats.querySelectorAll('.resist34')].entries())n.dataset.index43=i;
 let nav=$('conceptNavFrame43');if(!nav){nav=document.createElement('i');nav.id='conceptNavFrame43';stage.append(nav);}
 frame(stats.querySelector('.portrait42'),'selection',.75);const xp=$('inventoryProgress')?.parentElement;if(xp){frame(xp,'selection',.55);let label=xp.querySelector('.xp-number43');if(!label){label=document.createElement('span');label.className='xp-number43';xp.append(label);}const f=parseFloat($('inventoryProgress').style.width);const width=Number.isFinite(f)?f:0;const next=Math.round(width)+'%';if(label.textContent!==next)label.textContent=next;}
 for(const tab of document.querySelectorAll('.party43-tab'))frame(tab,'selection',.55);
 for(const slot of document.querySelectorAll('#equipment .square42'))frame(slot,'selection',.65);
 const more=eq?.querySelector('.more42');if(more&&more.textContent!=='Other equipment'){more.textContent='Other equipment';more.setAttribute('aria-label','Other equipment and loadouts');more.onclick=()=>OuroborosReference34.openActions(true);}
 if(!stats.querySelector('.stats-misc43')){const n=document.createElement('i');n.className='stats-misc43';n.innerHTML=`<img alt="" src="${image('ouroboros_stat_carry_r41.png')}"><img alt="" src="${image('ouroboros_gold_coins_v024.png')}">`;stats.append(n);}
 for(const b of document.querySelectorAll('.magic61-category')){const id=Number(b.dataset.magicCategory);b.dataset.compact43=String([5,6,7].includes(id));}
 const names=document.querySelector('.magic42-names .magic42-title');if(names&&window.OuroborosMagic61){const next=['SPELLS','POWERS','SHOUTS','ACTIVE EFFECTS'][OuroborosMagic61.state.tab];if(names.textContent!==next)names.textContent=next;}
 for(const control of document.querySelectorAll('.magic62-archive,.magic42-pager button'))frame(control,'selection',.55);
 frame(document.querySelector('.magic42-live-preview'),'selection',.65);
 for(const [host,rec]of [...frameHosts]){if(!host.isConnected)frameHosts.delete(host);else frame(host,rec.type,rec.scale);}
 window.OuroborosWire44?.decorate(stats);
 window.OuroborosReferenceDialogue37?.fit?.();
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(refresh);}}
new MutationObserver(schedule).observe(stage,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','data-party-actor']});
new MutationObserver(schedule).observe($('screen'),{attributes:true,attributeFilter:['style']});
new ResizeObserver(schedule).observe($('viewport'));window.addEventListener('resize',schedule);
const fill=$('inventoryProgress');if(fill)new MutationObserver(schedule).observe(fill,{attributes:true,attributeFilter:['style']});
window.OuroborosConcept43={refresh:schedule,frame,arch,sampleItemFacts:sampleItemFacts43,sampleFactsProvenance:'R43browser fixtures only; existingrecordweights preserved; nativefacts staygame-owned',spec:{stage:[1536,864],statsBase:[309,552],statsScale:ratio,grid:[27,88,396,726],slotLimit:256,navFont:18,statName:24,statLabel:12,statValue:23,regenLabel:17,regenValue:18,footerFont:16,categoryOrder},state:()=>({revision:'R45',frameHosts:frameHosts.size,archReady:!!archImage.naturalWidth,gridSlots:$('board')?.dataset.totalSlots})};
const sword=itemData.findIndex(it=>/sword/i.test(it[0]));if(sword>=0){selectedItem=sword;itemInfo(itemData[sword],...itemSize(itemData[sword]));for(const n of document.querySelectorAll('#boardInner .bag-item'))n.classList.toggle('active',Number(n.dataset.itemIndex)===sword);}
refresh();
})();
