/* Exercise actual preview DOM at mid-exit/entry with normal motion enabled. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [root,chrome,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const report=[];
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const edition of (process.env.EDITIONS||'Ultra_Silver,Silver,Crimson').split(',')){
  const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'no-preference'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const outside=[],missing=[],externalScripts=[];
  p.on('request',r=>{if(r.resourceType()==='script'&&!r.url().startsWith('data:'))externalScripts.push(r.url());});
  p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))missing.push({url:r.url(),error:r.failure()?.errorText});});
  if(process.env.PACKAGED)await p.route('**/*',route=>{const url=route.request().url();if(url.startsWith('file:')&&!decodeURIComponent(new URL(url).pathname).startsWith(path.resolve(root)+'/')){outside.push(url);return route.abort();}return route.continue();});
  await p.goto(pathToFileURL(process.env.PACKAGED?path.resolve(root,'START.html'):path.resolve(root,'PC-Preview',`Ouroboros_${edition}_Fix62_PC_Preview.html`)).href);
  await p.waitForFunction(()=>window.__previewDelivery?.ready&&current==='main'&&OuroborosTitle17.state.loaded&&window.OuroborosSunlightR14);
  assert.equal(await p.evaluate(()=>__previewDelivery.revision),'R27');
  await p.waitForFunction(()=>OuroborosTitle17.state.phase==='ready',null,{timeout:9000});
  assert(await p.locator('#titlePrompt17').isVisible());
  assert.equal(await p.evaluate(()=>OuroborosTitleCues.ready()),6000);
  assert.equal(await p.evaluate(()=>OuroborosTitleCues.pose(4000).fog),1);
  await p.evaluate(()=>{OuroborosSunlightR14.pause();});await p.keyboard.press('Enter');
  await p.waitForFunction(()=>OuroborosTitle17.state.phase==='menu');
  const settle=async()=>{await p.evaluate(async()=>{for(let i=0;i<20&&OuroborosMorph62.state.active;i++){OuroborosMorph62.finishExit();OuroborosMorph62.finishEntry();await new Promise(requestAnimationFrame)}});await p.waitForFunction(()=>!OuroborosMorph62.state.active);await p.waitForTimeout(100)};
  const audit=async()=>{
   const bad=await p.locator('[data-fit52="frame"],.hooked-frame-r25,.joined-frame22,.fit52-layer,.perimeter46,.component-book64,.magic42-surface,.canopy-button-r14').evaluateAll(ns=>ns.filter(n=>n.getClientRects().length&&n.closest('[data-morph-component]')).map(n=>n.className.baseVal||n.className));
   assert.deepEqual(bad,[],'no frame or fill may inherit a fog filter');
  };
  await settle();const scenes=[];
  for(const scene of ['main','pause','messages','inventory','dialogue','loading']){
   await p.evaluate(s=>showScene(s),scene);await settle();
   await p.locator('#screen').screenshot({path:path.join(out,`${edition}-${scene}.png`)});
   await p.evaluate(()=>{OuroborosMorph62.run();OuroborosMorph62.seek(.5)});await audit();
   assert.equal(await p.evaluate(()=>OuroborosMorph62.state.phase),'exiting');
   assert(Math.abs(await p.evaluate(()=>OuroborosMorph62.state.phaseDuration)-(scene==='inventory'?1075/1.2:1075))<.001);
   assert(await p.locator('[data-morph-component="out"]').count()>0,scene+' still animates content');
   await p.evaluate(()=>OuroborosMorph62.finishExit());await p.waitForFunction(()=>OuroborosMorph62.state.phase==='entering');
   await p.evaluate(()=>OuroborosMorph62.seek(.5));await audit();assert(Math.abs(await p.evaluate(()=>OuroborosMorph62.state.phaseDuration)-(1075/1.08/(scene==='inventory'?1.2:1)))<.001);await settle();scenes.push(scene);
  }
  await p.evaluate(()=>showScene('inventory'));await settle();
  await p.locator('#inventoryTabs>button').nth(1).click();await settle();
  for(const category of [0,1,2,3,4,5,6,7]){
   await p.locator('.magic61-category').nth(category).click();await settle();
   const geometry=await p.locator('.magic42-panel').evaluateAll(ns=>ns.filter(n=>n.clientWidth).map(n=>{
    const frame=n.querySelector(':scope>.magic42-frame'),fill=n.querySelector(':scope>.magic42-surface'),d=40*Math.min(29.45*1865/1280*.4/40,n.clientWidth/120,n.clientHeight/120)*.8;
    const css=getComputedStyle(fill);return{frame:!!frame,w:n.clientWidth,h:n.clientHeight,fw:frame?.viewBox.baseVal.width,fh:frame?.viewBox.baseVal.height,d,edges:['left','top','right','bottom'].map(x=>parseFloat(css[x]))};
   }));
   assert(geometry.length>=1);
   for(const g of geometry){assert(g.frame);assert(Math.abs(g.fw-g.w)<1&&Math.abs(g.fh-g.h)<1);assert(g.edges.every(v=>Math.abs(v-g.d)<.01),JSON.stringify(g))}
  }
  await p.locator('.magic61-category').nth(2).click();await settle();
  await p.locator('#screen').screenshot({path:path.join(out,`${edition}-magic-repaired.png`)});
  // The exact same frame DOM survives category changes; normal motion is on.
  await p.evaluate(()=>{window.r26Frames=[...document.querySelectorAll('.magic42-frame')];OuroborosMorph62.setFog('white');});
  await p.locator('.magic61-category').nth(1).click();await p.evaluate(()=>OuroborosMorph62.seek(.5));await audit();
  await p.locator('#screen').screenshot({path:path.join(out,`${edition}-magic-exit.png`)});await settle();
  assert(await p.evaluate(()=>r26Frames.every(n=>n.isConnected)),'category switches retain frame identity');
  // Full-scene exit must keep the shell while text disappears.
  await p.evaluate(()=>{showScene('pause');OuroborosMorph62.seek(.5)});await audit();await settle();
  await p.setViewportSize({width:1600,height:1050});await p.evaluate(()=>showScene('inventory'));await settle();
  await p.locator('#inventoryTabs>button').nth(1).click();await settle();await audit();
  await p.evaluate(()=>{showScene('main')});await settle();
  await p.locator('[data-main="load"]').click();await p.evaluate(()=>OuroborosMorph62.seek(.5));await audit();await settle();
  const before=await p.evaluate(()=>OuroborosMorph62.state.dispatches);
  await p.locator('#loadBack').click();await p.evaluate(()=>OuroborosMorph62.seek(.5));await audit();assert(await p.locator('#mainLoad').isVisible());
  await p.setViewportSize({width:1440,height:960});await settle();
  assert(await p.locator('#mainLoad').isHidden());assert.equal(await p.evaluate(()=>OuroborosMorph62.state.dispatches),before+1);
  await p.emulateMedia({reducedMotion:'reduce'});await p.locator('[data-main="new"]').evaluate(e=>e.click());await settle();
  assert(await p.locator('#popup').isVisible());await p.locator('#popupNo').evaluate(e=>e.click());await settle();assert(await p.locator('#popup').isHidden());
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.evaluate(()=>showScene('questart'));await settle();
  const cards=await p.locator('#scene-questart .quest-card').count();assert.equal(cards,11);
  assert.equal(await p.locator('#scene-questart .quest-frame-r27').count(),11);
  for(const side of ['L','R'])assert.equal(await p.locator('#scene-questart [data-quest-side="'+side+'"]').count(),11);
  await p.locator('#screen').screenshot({path:path.join(out,`${edition}-quest-sides.png`)});
  await p.evaluate(()=>showScene('hud'));await settle();
  for(const status of ['Started','Updated','Completed','Failed','Ended']){
   await p.evaluate(s=>{OuroborosQuestNotifications46.announce(s);OuroborosQuestNotifications46.seek(.5)},status);
   assert.equal(await p.locator('#questNotice46 .quest-frame-r27').count(),1);
   assert.equal(await p.locator('#questNotice46 .notice57-status').textContent(),status);
   assert.equal(await p.locator('#questNotice46 .quest-frame-r27').evaluate(n=>getComputedStyle(n).filter),'none');
   assert.equal(await p.locator('#questNotice46 .quest-frame-r27').evaluate(n=>[...n.parentElement.children].filter(v=>v.style.filter&&v.contains(n)).length),0);
   if(status==='Completed')await p.locator('#screen').screenshot({path:path.join(out,`${edition}-quest-notice.png`)});
  }
  await p.evaluate(()=>showScene('main'));await settle();
  await p.locator('[data-main="load"]').focus();await p.waitForTimeout(200);
  assert.equal(await p.locator('[data-main="load"]>.focus-halo-r27').evaluate(n=>getComputedStyle(n).opacity),'1');
  await p.locator('#screen').screenshot({path:path.join(out,`${edition}-focus-main.png`)});
  await p.evaluate(()=>showScene('pause'));await settle();
  await p.locator('#screen').screenshot({path:path.join(out,`${edition}-focus-pause.png`)});
  assert.deepEqual(outside,[]);assert.deepEqual(missing,[]);assert.deepEqual(externalScripts,[]);assert.deepEqual(errors,[]);report.push({edition,scenes,revision:'R27',packaged:!!process.env.PACKAGED,external_scripts:externalScripts,missing_requests:missing,outside_requests:outside,quest_categories:11,quest_statuses:['Started','Updated','Completed','Failed','Ended'],logo_reveal_ms:4000,prompt_ms:6000,inventory_speed:1.2,selection_glow:true,normal_motion:true,exit_and_entry:true,black_and_white_fog:true,structural_art_excluded:true,magic_fill_bounds:true,category_frame_identity:true,resize_dispatch_once:true,reduced_motion_actions:true,page_errors:errors});
  await p.close();console.log('PASS',edition);
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'browser-checks.json'),JSON.stringify(report,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
