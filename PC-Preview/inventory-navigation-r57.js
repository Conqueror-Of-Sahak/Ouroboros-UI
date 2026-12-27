/* Size controls inside the game canvas. The host page owns its window size. */
(()=>{
 const sheet=document.createElement('style');
 sheet.textContent=`
 #viewer:fullscreen #fix37Controls{display:none!important}
 #screen #menuWindow48 #unifiedNav44{width:56%;left:22%;column-gap:9px}
 #screen #menuWindow48 #unifiedNav44 .menu-title45{font-size:27px!important;font-weight:normal!important;letter-spacing:1.15px!important;color:#eee6d0}
 #screen #menuWindow48 #unifiedNav44 .active-emblem47{width:36px;height:36px}
 #screen #menuWindow48 #unifiedNav44 .shoulder44{font-size:22px!important;gap:8px}
 #screen #menuWindow48 #unifiedNav44 .shoulder44>kbd{font:16px/1.1 Arial,sans-serif!important;letter-spacing:0!important;border:0!important;border-bottom:1px solid #827c6b!important;border-radius:0!important;padding:1px 3px}
 #screen #menuWindow48 #unifiedNav44 .unified-tabs44{height:30%;top:70%;width:172px}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34{display:flex;align-items:center;justify-content:center!important;gap:6px!important;padding-inline:8px!important}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34>[data-action]{display:inline-flex!important;flex:0 1 auto!important;align-items:center;gap:5px!important;justify-content:center;min-width:0;height:30px!important;padding:0 8px!important;background:transparent;border:0!important;white-space:nowrap}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34>[data-action]>.key34+span{font:normal 24px/1.1 OuroborosInventoryIronbound,serif!important;letter-spacing:.55px!important;color:#ece5d4}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34>[data-action]>.key34{width:30px!important;height:27px!important;flex:0 0 30px!important}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34 .key34 svg{width:100%!important;height:100%!important}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34[data-device=keyboard] .key34:is([data-key=F],[data-key=V],[data-key=P],[data-key=U],[data-key=E],[data-key=Tab]) svg{display:none!important}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34[data-device=keyboard] .key34:is([data-key=F],[data-key=V],[data-key=P],[data-key=U],[data-key=E],[data-key=Tab]):after{content:attr(data-key);display:block;min-width:18px;margin:2px auto 0;width:max-content;max-width:100%;padding:0 2px;font:15px/19px Arial,sans-serif!important;color:#e0ded7;border-bottom:1px solid #a5a296;text-align:center}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34>button:is(:focus-visible,:hover){outline:0!important;box-shadow:inset 0 -1px #b3ab92!important}
 #screen #menuWindow48 #scene-inventory #invCanvas.concept43 #referenceControls34>.gesture57{color:#c7c2af;cursor:default}
 `;
 document.head.append(sheet);
})();
