/* Verify the delivered modules and open on the changed navigation. */
(()=>{
 if(window.OuroborosComponentFit64?.revision!=='R36'||window.OuroborosMagic61?.revision!=='R68'){window.__previewFailure('Preview revision mismatch: component fit requires R36 and Magic requires R68. Open PC-Preview/START.html from the complete source folder with the R85 update.');return;}
 const missing=['OuroborosMain60','OuroborosLayout59','OuroborosFitted52','OuroborosMagic61','OuroborosTabs61','OuroborosMorph62','OuroborosTabWater62','OuroborosTitle17'].filter(n=>!window[n]);
 if(missing.length){window.__previewFailure('Missing preview modules: '+missing.join(', ')+'. Extract the complete current preview ZIP into the same fresh folder.');return;}
 window.__previewDelivery={revision:'R85',version:'85',complete:true,defaultScene:'main',modulesVerified:true,ready:false};
 const requested=new URLSearchParams(location.search).get('scene')||location.hash.slice(1),scene=screens.some(([key])=>key===requested)?requested:'main';
 OuroborosMorph62.stop();OuroborosMorph62.action(()=>showScene(scene),'initial',{exit:false,enter:false});if(scene==='main')document.getElementById('screen').focus({preventScroll:true});
 document.querySelector('.brand b').textContent='R91 · SILVER UI PREVIEW';
 const matNode=$('materialMode');if(matNode){const picker=matNode.closest('label');if(picker)picker.hidden=true;else matNode.hidden=true;}
 // The reference menus and R68 Magic module are mounted by the embedded startup scripts.
 document.addEventListener('DOMContentLoaded', async () => {
  try {
   if (!window.OuroborosForged || !window.OuroborosUnified44 || !$('menuWindow48')) {
    throw new Error('The R60 menu layout is missing. Extract the complete preview and open PC-Preview/START.html.');
   }
   const route=OuroborosUnified44.activeIndex();
   const art=new Set();
   function addSurface(node, property='backgroundImage', pseudo=null) {
    // These registered surfaces use a single CSS URL. Read it after material
    // selection so crimson and per-slot artwork decode the actual installed file.
    const match=node && /^url\("(.*)"\)$/.exec(getComputedStyle(node,pseudo)[property]);
    if (match) art.add(match[1]);
   }
   if (route>=0 && route!==2 && route!==3) addSurface($('menuFrame48'));
   if (route===1 || route>=4) addSurface($('menuCover49'));
   if (route===5 || route===6) addSurface(document.querySelector('#scene-pause .folio59'),'backgroundImage','::before');
   if (route===0) {
    addSurface($('forgedHousing'));
    addSurface(document.querySelector('.party43-tab+.party43-tab'),'backgroundImage','::after');
    addSurface($('character45'),'backgroundImage','::before');
    for (const slot of document.querySelectorAll('#equipment [data-forged-slot]')) {
     addSurface(slot,'borderImageSource','::before');
    }
   }
   await Promise.all([...art].map(async url => {
    const image=new Image(); image.src=url;
    try { await image.decode(); }
    catch { throw new Error('Cannot load '+url.split('/').pop()+'. Keep PC-Preview beside the runtime and installer folders.'); }
   }));
   await window.OuroborosStatsOverlay?.ready;
   await window.OuroborosBookCovers?.ready;
   await window.OuroborosModernARPG?.ready;
   if (window.__previewStartup.failed) return;
   window.OuroborosTypography38?.refresh();
   window.__previewDelivery.ready=true;
   window.__previewReady();
   document.documentElement.dataset.previewReady='';
   if (scene==='main') $('screen').focus({preventScroll:true});
  } catch (error) { window.__previewFailure(error.message); }
 }, {once:true});
})();
