/* Page headings live outside the scroll owners and the off-screen art never intercepts input. */
(()=>{
 const scene=document.getElementById('scene-pause'),shell=scene?.querySelector('.pause-shell');
 if(!shell)return;
 const panels={JOURNAL:['I','Quest journal','journal'],'GENERAL STATS':['II','Character records','stats'],SYSTEM:['III','System','system']};
 const header=document.createElement('div');header.className='folio59';header.setAttribute('aria-hidden','true');
 const copy=document.createElement('div'),part=document.createElement('small'),title=document.createElement('strong');
 copy.append(part,title);header.append(copy);shell.append(header);
 function sync(){
  const record=panels[scene.dataset.page46]||panels.JOURNAL;
  const material=document.documentElement.dataset.material||(/Crimson/i.test(location.pathname)?'crimson':'silver');
  if(header.dataset.folio===record[2]&&header.dataset.material===material)return;
  header.dataset.material=material;
  header.dataset.folio=record[2];part.textContent='CHAPTER '+record[0];title.textContent=record[1];
  header.style.setProperty('--folio59','url("../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r59/'+(material==='crimson'?'crimson/':'')+record[2]+'.png")');
 }
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-material']});
 new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:['data-page46']});sync();
})();
