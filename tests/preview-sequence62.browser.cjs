const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('assert');
const [root,chrome,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files']});const reports=[];
try{for(const material of ['Crimson','Silver']){
 const p=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+path.resolve(root,'PC-Preview',`Ouroboros_${material}_Fix62_PC_Preview.html`));await p.waitForFunction(()=>window.__previewDelivery?.ready);await p.evaluate(()=>document.fonts.ready);
 const settle=async()=>{await p.waitForFunction(()=>!OuroborosMorph62.state.active,{},{timeout:12000});};
 await settle();await p.evaluate(()=>OuroborosMain50.setTime(0));
 // Opening Load reveals only its new panel; the standing menu has no outgoing phase.
 assert(await p.locator('#mainLoad').isHidden());const n=await p.evaluate(()=>OuroborosMorph62.state.dispatches);
 await p.locator('[data-main="load"]').click();await p.evaluate(()=>OuroborosMorph62.seek(.5));
 assert(await p.locator('#mainLoad').isVisible());assert.equal(await p.evaluate(()=>OuroborosMorph62.state.dispatches),n+1);
 assert(await p.locator('.main-actions>button').evaluateAll(ns=>ns.every(n=>!n.closest('[data-morph-component]'))));
 await p.evaluate(()=>document.querySelector('[data-main="load"]').click());
 assert.equal(await p.evaluate(()=>OuroborosMorph62.state.dispatches),n+1);
 await p.evaluate(()=>OuroborosMorph62.finishEntry());assert(await p.locator('#mainLoad').isVisible());
 assert.equal(await p.evaluate(()=>OuroborosMorph62.state.dispatches),n+1);await settle();
 await p.locator('#loadBack').click();await p.evaluate(()=>OuroborosMorph62.seek(.5));assert(await p.locator('#mainLoad').isVisible());await p.evaluate(()=>OuroborosMorph62.finishExit());await settle();
 await p.evaluate(()=>showScene('inventory'));assert.equal(await p.evaluate(()=>current),'main');await settle();
 await p.locator('#inventoryTabs>button').nth(1).click();await p.evaluate(()=>OuroborosMorph62.seek(.5));assert.equal(await p.evaluate(()=>invTab),'INVENTORY');
 await p.evaluate(()=>OuroborosMorph62.finishExit());await settle();assert.equal(await p.evaluate(()=>invTab),'MAGIC');assert.equal(await p.locator('.magic61-category').count(),8);
 await p.locator('#inventoryTabs>button').first().click();await p.evaluate(()=>OuroborosMorph62.seek(.5));
 assert.equal(await p.evaluate(()=>invTab),'MAGIC');assert(await p.locator('.magic61-category').first().isVisible());
 assert(await p.locator('.magic61-category').first().evaluate(n=>!!n.closest('[data-morph-component="out"]')));
 await p.locator('#viewport>#screen').screenshot({path:path.join(out,material+'-magic-exit.png')});await p.evaluate(()=>OuroborosMorph62.finishExit());await settle();
 await p.locator('#viewport>#screen').screenshot({path:path.join(out,material+'-stats.png')});
 assert(await p.locator('.stats42 .bar42 .crystal62 image').count()>0);assert.equal(await p.locator('.stats42 .bar42 .crystal62 polygon').count(),0);
 await p.evaluate(()=>showScene('loading'));assert.equal(await p.evaluate(()=>current),'inventory');await p.evaluate(()=>OuroborosMorph62.seek(.6));assert(await p.locator('#scene-loading').isHidden());
 await p.evaluate(()=>OuroborosMorph62.finishExit());await p.waitForFunction(()=>current==='loading');assert.equal(await p.evaluate(()=>OuroborosMorph62.state.phase),'entering');await settle();
 await p.locator('#viewport>#screen').screenshot({path:path.join(out,material+'-loading.png')});
 assert.equal(await p.locator('#loadingProgress .crystal62 polygon').count(),0);assert.equal(await p.locator('#loadingProgress .crystal62 image').count(),1);
 await p.evaluate(()=>showScene('hud'));assert.equal(await p.evaluate(()=>current),'loading');await settle();
 const events=await p.evaluate(()=>OuroborosMorph62.state.events);assert(events.some(e=>e.event==='exit-finished'&&e.scene==='loading'));assert.equal(await p.evaluate(()=>current),'hud');
 assert.deepEqual(errors,[]);reports.push({material,events,loadPanelRevealsIndependently:true,duplicateDropped:true,magicLowerTabsRemainThroughExit:true,loadingCreatedAfterExit:true,continuousHUDTextures:true,errors});await p.close();
}
// Run the ACTUAL production HUD script with a mock native readiness listener.
const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('file://'+path.resolve(root,'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/index.html'));
await p.evaluate(()=>{window.readyCalls=[];setInterval(()=>ouroborosHeartbeat(),200);window.ouroborosHUDRevealReady=value=>readyCalls.push(value);window.sample={session:1,epoch:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:true},resources:[{current:100,max:200},{current:100,max:100},{current:80,max:100}],flasks:[],hour:12,nativeCompass:true,navigationVisible:true,hasFlasks:false,hudReveal:{generation:1,start:0,duration:1075,white:false}};ouroborosUpdate(sample)});
await p.waitForFunction(()=>readyCalls.length===1);const deadline=await p.evaluate(()=>Number(readyCalls[0].split(',')[1]));
assert.equal(await p.evaluate(()=>OuroborosHUDReveal.state.progress),0);
await p.waitForFunction(()=>OuroborosHUDReveal.state.progress>.55&&OuroborosHUDReveal.state.progress<.85);
const filters=await p.locator('#corner,#compass-cluster,#flasks,#wheel-caption,#pickup-log,#ammo').evaluateAll(ns=>ns.map(n=>[n.style.maskImage||n.style.webkitMaskImage,n.dataset.hudMorph]));assert(filters.every(x=>x[0].includes('data:image/png;base64,')&&x[1]==='1'));
await p.screenshot({path:path.join(out,'hud-shared-clock.png')});await p.waitForFunction(()=>!OuroborosHUDReveal.state.active);assert.equal(await p.evaluate(()=>OuroborosHUDReveal.state.progress),1);assert(await p.locator('#hud').evaluate(n=>n.classList.contains('live')));
await p.evaluate(()=>{ouroborosUpdate({...sample,hudReveal:{...sample.hudReveal,start:Number(readyCalls[0].split(',')[1])}})});
assert.equal(await p.evaluate(()=>readyCalls.length),1);assert.deepEqual(errors,[]);reports.push({hudReadyDeadline:deadline,oneSharedDeadline:true,componentCount:filters.length,errors});await p.close();
}finally{await browser.close();}fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(reports,null,2));console.log('PASS: sequential menu actions, loading/HUD ordering, one HUD clock, and actual HUD material textures, both themes');})().catch(e=>{console.error(e);process.exitCode=1});
