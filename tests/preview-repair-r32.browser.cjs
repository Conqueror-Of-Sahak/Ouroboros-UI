/* Exercise real DOM transitions and capture their intermediate rendered states. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const [root,chrome,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const report=[];
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--disable-gpu']});
 try{for(const edition of (process.env.EDITIONS||'Ultra_Silver,Silver,Crimson').split(',')){
  const p=await browser.newPage({viewport:{width:1600,height:1060},reducedMotion:'no-preference'}),errors=[],missing=[];
  // The test host has no gamepad devices. Real keyboard/mouse paths are exercised.
  await p.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))missing.push(r.url())});
  await p.goto(pathToFileURL(path.resolve(root,'PC-Preview',`Ouroboros_${edition}_Fix62_PC_Preview.html`)).href);
  await p.waitForFunction(()=>window.__previewDelivery?.ready&&OuroborosTitle17.state.phase==='ready');
  assert.equal(await p.evaluate(()=>__previewDelivery.revision),'R32');
  await p.keyboard.press('Enter');
  const settle=async()=>{await p.evaluate(async()=>{for(let i=0;i<30&&OuroborosMorph62.state.active;i++){OuroborosMorph62.finishExit();OuroborosMorph62.finishEntry();await new Promise(requestAnimationFrame)}});await p.waitForFunction(()=>!OuroborosMorph62.state.active);await p.waitForTimeout(180)};
  const shot=async(name)=>p.locator('#screen').screenshot({path:path.join(out,`${edition}-${name}.png`)});
  await settle();await p.evaluate(()=>{OuroborosSunlightR14.pause();OuroborosSunlightR14.seek(5500)});
  await p.locator('[data-main="new"]').hover();await p.waitForFunction(()=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.querySelector('[data-main="new"] canvas')).transform).a-1.2)<.0001);
  const main=await p.locator('[data-main="new"]').evaluate(n=>({pop:new DOMMatrixReadOnly(getComputedStyle(n.querySelector('canvas')).transform).a,halo:getComputedStyle(n.querySelector('.focus-halo-r27')).opacity,duplicate:n.querySelectorAll(':scope>.selection48-border').length,border:getComputedStyle(n).borderImageSource}));
  assert.equal(main.pop,1.2);assert.equal(main.halo,'1');assert.equal(main.duplicate,0);assert.equal(main.border,'none');await shot('main-focus');
  await p.evaluate(()=>showScene('pause'));await settle();
  await p.evaluate(()=>window.r30Nav=[...document.querySelectorAll('#pauseTabs>button')]);
  await p.evaluate(()=>{document.querySelectorAll('#pauseTabs>button')[2].click();OuroborosMorph62.seek(.5)});
  const pause=await p.evaluate(()=>({nav:r30Nav.every(n=>n.isConnected&&!n.closest('[data-morph-component]')),selection:[...document.querySelectorAll('#pauseSide .selection48-border')].filter(n=>getComputedStyle(n).display!=='none').every(n=>!!n.closest('[data-morph-component="out"]')),frame:document.querySelector('.pause-shell>.joined-frame22').closest('[data-morph-component]')===null}));
  assert(pause.nav&&pause.selection&&pause.frame,JSON.stringify(pause));await shot('journal-exit');
  assert.equal(await p.evaluate(()=>OuroborosMorph62.state.phaseDuration),1075);await p.evaluate(()=>OuroborosMorph62.finishExit());await p.waitForFunction(()=>OuroborosMorph62.state.phase==='entering');await p.evaluate(()=>OuroborosMorph62.seek(.5));await shot('journal-entry');await settle();
  assert(await p.evaluate(()=>r30Nav.every(n=>n.isConnected)));
  await p.evaluate(()=>{window.r30Rows=[...document.querySelectorAll('#pauseSide>button')];r30Rows[3].click();OuroborosMorph62.seek(.5)});
  assert(await p.evaluate(()=>r30Rows[3].classList.contains('active')&&!r30Rows[1].classList.contains('active')));await settle();assert(await p.evaluate(()=>r30Rows.every(n=>n.isConnected)));
  await p.evaluate(()=>showScene('inventory'));await settle();
  await p.locator('#inventoryTabs>button').nth(1).hover();await p.waitForFunction(()=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.querySelectorAll('#inventoryTabs>button')[1].querySelector('.tab-icon61')).transform).a-1.12)<.0001);
  const iconPop=await p.locator('#inventoryTabs>button').nth(1).locator('.tab-icon61').evaluate(n=>new DOMMatrixReadOnly(getComputedStyle(n).transform).a);assert.equal(iconPop,1.12);
  await shot('inventory-focus');
  await p.evaluate(()=>{window.r30InvNav=[...document.querySelectorAll('#inventoryTabs>button')];r30InvNav[1].click();OuroborosMorph62.seek(.5)});
  const inv=await p.evaluate(()=>({count:document.querySelectorAll('[data-morph-component="out"]').length,fog:document.querySelector('#board').closest('[data-morph-component]').style.filter,opacity:document.querySelector('#board').style.opacity,nav:r30InvNav.every(n=>!n.closest('[data-morph-component]')),frame:!!document.querySelector('.bag-frame .inventory-frame-r31').closest('[data-morph-component=out]'),duration:OuroborosMorph62.state.phaseDuration}));
  assert(inv.count>0&&inv.count<=22);assert.equal(inv.duration,1075);assert(inv.fog.includes('menu-morph62-out'));assert.equal(inv.opacity,'');assert(inv.nav&&inv.frame);await shot('inventory-fog-exit');await settle();
  await p.evaluate(()=>{window.r30MagicFrames=[...document.querySelectorAll('.magic42-frame')];const c=document.querySelectorAll('.magic61-category');c[2].click();c[4].click();OuroborosMorph62.seek(.5)});
  assert(await p.locator('[data-morph-component="out"]').count()>0);await shot('magic-fog-exit');await settle();
  assert(await p.evaluate(()=>r30MagicFrames.every(n=>n.isConnected)));
  assert(await p.locator('.magic61-category').nth(4).evaluate(n=>n.classList.contains('active')));await shot('magic-focus');
  // Effects changes the outer frames and removes the central preview.
  await p.evaluate(()=>{document.querySelectorAll('.magic61-category')[7].click();OuroborosMorph62.seek(.25)});
  const changedFrames=await p.evaluate(()=>({frames:[...document.querySelectorAll('#nativePage .magic42-frame')].every(n=>!!n.closest('[data-morph-component=out]')),curve:OuroborosMorph62.state.outgoingCoverage,duration:OuroborosMorph62.state.phaseDuration}));
  assert(changedFrames.frames);assert.equal(changedFrames.duration,1075);assert(Math.abs(changedFrames.curve-.15625)<.001);await shot('effects-frames-exit');await settle();
  await p.evaluate(()=>{document.querySelectorAll('.magic61-category')[1].click();OuroborosMorph62.seek(.5)});await settle();
  const archive=p.locator('#magic62-archive');await archive.hover();await p.waitForTimeout(200);
  assert.equal(await archive.evaluate(n=>getComputedStyle(n).backgroundImage),'none');
  assert.equal(await archive.evaluate(n=>getComputedStyle(n).position),'absolute');
  assert.equal(await p.locator('.magic62-forget').evaluate(n=>getComputedStyle(n).position),'absolute');
  assert.equal(await archive.locator(':scope>.control47-frame>svg[data-relief-r31]').count(),1);
  assert.equal(await archive.locator(':scope>.selection48-border').count(),0);
  await archive.click();await p.waitForTimeout(300);assert(await p.locator('#popup.spell-archive62').isVisible());
  assert.equal(await p.locator('#popup .spell62-canvas>.magic42-frame[data-relief-r31]').count(),1);
  assert(await p.locator('#popup .control47-frame>svg[data-relief-r31]').count()>0);
  assert.equal(await p.locator('#popup .spell62-material').evaluate(n=>getComputedStyle(n).backgroundImage),'none');
  await shot('magic-archive');await p.evaluate(()=>OuroborosMagic61.spellManager.close());await settle();
  // Full menu exit includes frame geometry, even when local switches retain it.
  await p.evaluate(()=>{showScene('dialogue');OuroborosMorph62.seek(.5)});
  assert(await p.evaluate(()=>[...document.querySelectorAll('#nativePage .magic42-frame')].every(n=>!!n.closest('[data-morph-component=out]'))));await shot('inventory-full-exit');await settle();
  for(const device of ['keyboard','gamepad','keyboard']){
   await p.selectOption('#promptMode',device);
   const keys=await p.locator('#dialogueSelect .key,#dialogueExit .key').evaluateAll(ns=>ns.map(n=>({text:n.textContent,color:getComputedStyle(n).color})));
   assert.deepEqual(keys,device==='keyboard'?[{text:'E',color:'rgb(255, 255, 255)'},{text:'Tab',color:'rgb(255, 255, 255)'}]:[{text:'A',color:'rgb(100, 214, 102)'},{text:'B',color:'rgb(238, 80, 86)'}]);
   await shot('dialogue-'+device);
  }
  await p.evaluate(()=>showScene('hud'));await settle();await shot('hud');assert.equal(await p.locator('#hudNativeCompass').getAttribute('data-material-source'),'approved-potion-housing');
  await p.evaluate(()=>showScene('loading'));await settle();await shot('loading');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  report.push({edition,main,pause,inventory:inv,iconPop,errors,missing,normal_motion:true,gamepad:'not available on test host',windows_or_skyrim:false});await p.close();
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'browser-checks.json'),JSON.stringify(report,null,2));console.log('PASS R32: real SVG fog, whole controls, selection ownership, persistent navigation, focus pop/glow, all materials and screenshots');
})().catch(e=>{console.error(e);process.exitCode=1});
