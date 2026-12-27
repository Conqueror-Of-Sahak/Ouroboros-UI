const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,chrome,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files']});const report=[];
 try{for(const material of ['Silver','Crimson']){
  const p=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix62_PC_Preview.html`));await p.waitForFunction(()=>window.__previewDelivery?.ready);await p.evaluate(()=>document.fonts.ready);await p.waitForFunction(()=>!OuroborosMorph62.state.active);
  assert.equal(await p.evaluate(()=>current),'main');
  const screen=p.locator('#viewport > #screen');
  const shots={};
  // Freeze decorative loops, not hover easing. An uninvolved neighboring
  // button must retain both its pixel crop and its exact hit rectangle.
  await p.evaluate(()=>{OuroborosMain50.setTime(0);OuroborosMorph62.stop();document.getAnimations().forEach(a=>{if(a.effect?.getTiming().iterations===Infinity){a.pause();a.currentTime=800}})});
  await p.mouse.move(5,5);await p.waitForTimeout(300);
  const boxes=()=>p.locator('.main-actions button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height]}));
  const mainBoxes=await boxes(),neighbor=p.locator('[data-main="quit"]');
  const before=await neighbor.screenshot();await p.locator('[data-main="load"]').hover();await p.waitForTimeout(320);const after=await neighbor.screenshot();
  fs.writeFileSync(path.join(out,material+'-main-neighbor-before.png'),before);fs.writeFileSync(path.join(out,material+'-main-neighbor-after.png'),after);
  assert.deepEqual(await boxes(),mainBoxes);assert(before.equals(after),'Uninvolved main button pixels changed on hover');
  assert.equal(await p.locator('[data-main="load"]>.engraved-normal').evaluate(e=>new DOMMatrixReadOnly(getComputedStyle(e).transform).a),1.2);
  await p.locator('[data-main="load"]').click();await p.waitForFunction(()=>!OuroborosMorph62.state.active);
  assert.deepEqual(await boxes(),mainBoxes);assert(await p.evaluate(()=>!mainLoad.hidden));await p.locator('#loadBack').click();await p.waitForFunction(()=>!OuroborosMorph62.state.active);
  await p.evaluate(()=>{showScene('inventory');invTab='MAGIC';renderInvTabs()});await p.waitForFunction(()=>!OuroborosMorph62.state.active);
  assert.equal(await p.locator('.magic61-category').count(),8);
  const tabBoxes=()=>p.locator('#inventoryTabs>button,.magic61-category').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height]}));
  const stable=await tabBoxes();await p.mouse.move(5,5);await p.waitForTimeout(300);
  await p.evaluate(()=>document.getAnimations().forEach(a=>{if(a.effect?.getTiming().iterations===Infinity){a.pause();a.currentTime=1200}}));
  const map=p.locator('#inventoryTabs>button').nth(3),tabBefore=await map.screenshot();await p.locator('#inventoryTabs>button').nth(0).hover();await p.waitForTimeout(320);const tabAfter=await map.screenshot();
  fs.writeFileSync(path.join(out,material+'-tab-neighbor-before.png'),tabBefore);fs.writeFileSync(path.join(out,material+'-tab-neighbor-after.png'),tabAfter);
  assert.deepEqual(await tabBoxes(),stable);assert(tabBefore.equals(tabAfter),'Uninvolved top-tab pixels changed on hover');
  assert(await p.locator('.category-fill62').evaluateAll(es=>es.every(e=>e.querySelector('.component-book64 svg')!==null)));
  // No full-menu displacement or blur is applied to surviving artwork.
  assert.equal(await p.locator('#menu-morph62-in feDisplacementMap').count(),0);
  assert.equal(await p.locator('#menu-morph62-in feGaussianBlur[in="vapor-source"]').count(),1);
  await p.evaluate(()=>{invTab='INVENTORY';renderInvTabs();OuroborosMorph62.seek(.58)});
  assert.equal(await p.evaluate(()=>document.querySelector('.menu-morph62-outgoing').shadowRoot.querySelectorAll('.magic61-category').length),8);
  assert.equal(await p.locator('#inventoryTabs>button').evaluateAll(es=>es.filter(n=>!n.hasAttribute('data-morph-component')).length),4);
  await screen.screenshot({path:path.join(out,material+'-black-morph.png')});
  assert.equal(await p.locator('#scene-inventory').first().evaluate(n=>getComputedStyle(n).filter),'none');
  await p.evaluate(()=>{OuroborosMorph62.stop();OuroborosMorph62.setFog('white');invTab='MAGIC';renderInvTabs();OuroborosMorph62.seek(.58)});
  await screen.screenshot({path:path.join(out,material+'-white-morph.png')});
  assert.equal(await p.locator('#menu-morph62-in feFlood[result="fog-colour"]').first().getAttribute('flood-color'),'#d6dee6');
  await p.evaluate(()=>OuroborosMorph62.stop());assert.equal(await p.locator('.menu-morph62-navigation').count(),0);
  await p.evaluate(()=>{for(const n of [2,4,7,0])OuroborosMagic61.selectCategory(n)});assert.equal(await p.locator('.menu-morph62-outgoing').count(),1);await p.waitForFunction(()=>!OuroborosMorph62.state.active);assert.equal(await p.locator('.menu-morph62-outgoing').count(),0);
  await p.evaluate(()=>{showScene('inventory');invTab='INVENTORY';renderInvTabs()});await p.waitForFunction(()=>!OuroborosMorph62.state.active);await p.evaluate(()=>OuroborosCrystal62.refresh());
  assert(await p.locator('.stats42 .bar42 .crystal62').count()>=3);await screen.screenshot({path:path.join(out,material+'-inventory-crystal.png')});
  await p.evaluate(()=>showScene('loading'));await p.waitForFunction(()=>!OuroborosMorph62.state.active);await p.evaluate(()=>{OuroborosCrystal62.refresh();OuroborosLoading48.setTime(1800)});
  assert.equal(await p.locator('#loadingProgress .crystal62').count(),1);const widths=[];
  for(const value of [0,50,100]){await p.evaluate(v=>loadingProgress.style.width=v+'%',value);widths.push(await p.locator('#loadingProgress .crystal62').evaluate(e=>e.getBoundingClientRect().width));}
  assert.equal(widths[0],widths[1]);assert.equal(widths[1],widths[2]);await p.evaluate(()=>loadingProgress.style.width='62%');
  assert.equal(await p.locator('#scene-loading .xp-track>.fit52-layer').evaluate(e=>getComputedStyle(e).display),'none');await screen.screenshot({path:path.join(out,material+'-loading-crystal.png')});
  await p.evaluate(()=>showScene('pause'));assert(await p.evaluate(()=>OuroborosMorph62.state.active));await p.waitForFunction(()=>!OuroborosMorph62.state.active);
  for(const [tab,page]of [['GENERAL STATS','General'],['SYSTEM','Save'],['SYSTEM','Load'],['JOURNAL','Before the Storm']]){await p.evaluate(([t,n])=>{pauseTab=t;pausePage=n;renderPause()},[tab,page]);assert(await p.evaluate(()=>OuroborosMorph62.state.active));await p.waitForFunction(()=>!OuroborosMorph62.state.active)}
  await p.evaluate(()=>showScene('dialogue'));await p.waitForTimeout(300);const dialogue=p.frameLocator('#dialogueRuntime');assert(await dialogue.locator('.portrait-frame').evaluate(e=>{const r=e.getBoundingClientRect(),s=document.querySelector('.speech').getBoundingClientRect();return r.left>=0&&r.right<s.left}));
  await p.emulateMedia({reducedMotion:'reduce'});for(const view of [{width:1280,height:800},{width:1920,height:1080},{width:2560,height:1440},{width:3440,height:1440}]){
   await p.setViewportSize(view);await p.evaluate(()=>{showScene('inventory');invTab='MAGIC';renderInvTabs()});const fixed=await tabBoxes();for(let i=0;i<4;i++){await p.locator('#inventoryTabs>button').nth(i).hover();assert.deepEqual(await tabBoxes(),fixed)}
  }
  assert.deepEqual(errors,[]);report.push({material,main_neighbor_pixels_identical:true,top_neighbor_pixels_identical:true,fixed_hit_rectangles:true,pop_scale:1.2,lower_row_captured_on_exit:true,black_white_fog:true,rapid_switch_cleanup:true,stationary_crystal_facets:true,frameless_loading_bar:true,main_load_save_pause_journal_stats_loading_transitions:true,four_resolutions:true,errors});await p.close();
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: both materials; stable neighboring pixels, lower-row dissolve, black/white fog, crystal bars, native-menu preview states and four resolutions.');
})().catch(e=>{console.error(e);process.exitCode=1});
