/* Real browser checks for the supplied frame, readable stats and follower data. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const [root,chrome,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const report=[];
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--disable-gpu']});
 try{for(const edition of ['Ultra_Silver','Silver','Crimson']){
  const p=await browser.newPage({viewport:{width:1600,height:1060}}),errors=[];
  await p.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(root,'PC-Preview',`Ouroboros_${edition}_Fix62_PC_Preview.html`)).href+'?scene=inventory');
  await p.waitForFunction(()=>__previewDelivery.ready);
  const settle=async()=>{await p.evaluate(async()=>{for(let i=0;i<30&&OuroborosMorph62.state.active;i++){OuroborosMorph62.finishExit();OuroborosMorph62.finishEntry();await new Promise(requestAnimationFrame)}});await p.waitForTimeout(250)};
  await settle();
  const inspect=()=>p.evaluate(()=>{
   const stats=document.querySelector('.stats42'),root=stats.getBoundingClientRect(),texts=[...stats.querySelectorAll('.t')].filter(n=>!n.hidden).map(n=>({text:n.textContent,font:parseFloat(getComputedStyle(n).fontSize),overflow:n.scrollWidth>n.clientWidth+1}));
   const rectangles=[...document.querySelectorAll('#equipment .slot42')].map(n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}});
   return{texts,root:{w:root.width,h:root.height},rectangles,images:[...document.querySelectorAll('.equipment-symbol-r31>img')].map(n=>({loaded:n.complete&&n.naturalWidth>0,opacity:getComputedStyle(n).opacity,fitW:+n.dataset.fitWidth,fitH:+n.dataset.fitHeight})),duplicateSlots:document.querySelectorAll('.slot42>.selection48-border').length,panels:document.querySelectorAll('#scene-inventory .inventory-frame-r31,#characterPanel46>.perimeter46').length,oldPanelCSS:getComputedStyle(document.querySelector('.bag-frame'),'::after').display,oldEquipment:document.querySelectorAll('.square42>svg:not([data-relief-r31])').length};
  });
  const player=await inspect();assert.equal(player.panels,3);assert.equal(player.oldPanelCSS,'none');assert.equal(player.oldEquipment,0);assert.equal(player.duplicateSlots,0);
  assert(player.texts.every(t=>t.font>=17&&!t.overflow),JSON.stringify(player.texts));assert(player.images.every(i=>i.loaded&&i.opacity==='0.82'&&i.fitW>10&&i.fitH>10));
  for(let i=0;i<player.rectangles.length;i++)for(let j=i+1;j<player.rectangles.length;j++){const a=player.rectangles[i],b=player.rectangles[j];assert(a.x+a.w<=b.x+.1||b.x+b.w<=a.x+.1||a.y+a.h<=b.y+.1||b.y+b.h<=a.y+.1)}
  await p.locator('#screen').screenshot({path:path.join(out,`${edition}-inventory.png`)});
  await p.locator('.side-stats>.inventory-frame-r31').screenshot({path:path.join(out,`${edition}-stats.png`)});
  await p.locator('.party43-tab[data-actor="serana"]').click();await settle();const follower=await inspect();
  assert(follower.texts.some(t=>t.text==='SERANA'));assert(follower.texts.some(t=>t.text==='-25%'));assert(follower.texts.some(t=>t.text==='160'));assert(follower.texts.every(t=>!t.overflow),JSON.stringify(follower.texts));assert(follower.images.some(i=>i.opacity==='1'));assert(follower.images.some(i=>i.opacity==='0.82'));
  await p.locator('#screen').screenshot({path:path.join(out,`${edition}-follower.png`)});
  await p.locator('.party43-tab[data-actor="player"]').click();await settle();assert((await inspect()).texts.some(t=>t.text==='DOVAHKIIN'));
  await p.setViewportSize({width:1280,height:900});await p.waitForTimeout(400);const smaller=await inspect();assert(smaller.texts.every(t=>!t.overflow));await p.locator('#screen').screenshot({path:path.join(out,`${edition}-inventory-1280.png`)});
  // Idle framing does not rebuild its SVG on every animation frame.
  const mutations=await p.evaluate(async()=>{let count=0;const o=new MutationObserver(records=>{for(const r of records)if(r.target.closest?.('.inventory-frame-r31,.perimeter46'))count++});o.observe(document.getElementById('scene-inventory'),{childList:true,subtree:true});await new Promise(r=>setTimeout(r,600));o.disconnect();return count});assert.equal(mutations,0);
  assert.deepEqual(errors,[]);report.push({edition,player,follower,smaller,frameMutationsWhenIdle:mutations,errors});await p.close();
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'inventory-checks.json'),JSON.stringify(report,null,2));console.log('PASS: all three editions, supplied frames, larger readable stats, negative resistance and follower values, equipment visibility, no slot overlap/duplicate frames, two viewport sizes and zero idle frame rebuilds');
})().catch(e=>{console.error(e);process.exitCode=1});
