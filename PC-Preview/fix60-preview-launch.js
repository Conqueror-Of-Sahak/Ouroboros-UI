/* Preview delivery repair: start on the changed screen and verify its modules. */
(()=>{'use strict';
 const expected=['OuroborosMain60','OuroborosLayout59','OuroborosFitted52'];
 const missing=expected.filter(name=>!window[name]);
 if(missing.length){window.__previewFailure('Missing preview scripts: '+missing.join(', ')+'. Extract the entire preview ZIP before opening START.html.');return;}
 const requested=location.hash.slice(1),scene=screens.some(([key])=>key===requested)?requested:'main';
 showScene(scene);
 if(scene==='main')document.querySelector('[data-main="new"]').focus({preventScroll:true});
 document.querySelector('.brand b').textContent='FIX 60 R1 · PC PREVIEW';
 window.__previewDelivery={version:'60-R1',complete:true,defaultScene:'main',modulesVerified:true};
 $('materialMode').onchange=()=>{
  const label=$('materialMode').value==='silver'?'Silver':'Crimson';
  location.href='Ouroboros_'+label+'_Fix60_R1_PC_Preview.html#'+current;
 };
 window.__previewReady();
})();
