/* Real preview navigation, unchanged background pixels and targeted material light. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const [root,chrome,out]=process.argv.slice(2);
(async()=>{fs.mkdirSync(out,{recursive:true});const report=[];
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files','--no-zygote','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const edition of (process.env.EDITIONS||'Ultra_Silver,Silver,Crimson').split(',')){
 const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'no-preference'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.join(root,'PC-Preview',`Ouroboros_${edition}_Fix62_PC_Preview.html`)).href+'#inventory');
 await p.waitForFunction(()=>window.__previewDelivery?.ready&&current==='inventory'&&!OuroborosMorph62.state.active,null,{timeout:15000});
 assert.equal(await p.evaluate(()=>__previewDelivery.revision),'R28');
 const idle=()=>p.waitForFunction(()=>!OuroborosMorph62.state.active,null,{timeout:8000});
 const show=async name=>{await p.evaluate(s=>{OuroborosMorph62.stop();OuroborosMorph62.action(()=>showScene(s),'qa',{exit:false,enter:false});},name);await idle();};
 await p.locator('#inventoryTabs>button').nth(1).evaluate(n=>n.click());
 assert(await p.locator('#inventoryTabs>button').nth(1).evaluate(n=>n.classList.contains('active')),'selection feedback is immediate');
 const outgoing=await p.evaluate(()=>({groups:document.querySelectorAll('[data-transition-content]').length,filters:document.querySelectorAll('[data-morph-component]').length,ms:OuroborosMorph62.state.phaseDuration}));
 assert(outgoing.groups>0&&outgoing.groups<=14);assert.equal(outgoing.filters,0);assert.equal(outgoing.ms,150);
 assert.equal(await p.locator('#inventoryTabs [data-transition-content],#inventoryTabs [data-morph-component]').count(),0);
 await idle();assert.equal(await p.evaluate(()=>invTab),'MAGIC');
 assert(await p.locator('.magic28-content').count()>=2);
 await p.evaluate(()=>{window.qaFrames28=[...document.querySelectorAll('.magic42-frame')];const b=document.querySelectorAll('.magic61-category');b[1].click();b[3].click();b[5].click();});
 assert(await p.locator('.magic61-category').nth(5).evaluate(n=>n.classList.contains('active')));
 await idle();assert.equal(await p.evaluate(()=>OuroborosMagic61.state.category),5);
 assert(await p.evaluate(()=>qaFrames28.every(n=>n.isConnected)),'panel frames retain identity');
 // Returning to the current category cancels an outgoing pending destination.
 await p.evaluate(()=>{const b=document.querySelectorAll('.magic61-category');b[2].click();b[5].click();});
 await idle();assert.equal(await p.evaluate(()=>OuroborosMagic61.state.category),5);
 await p.locator('#inventoryTabs>button').nth(0).evaluate(n=>n.click());await idle();
 await p.locator('#screen').screenshot({path:path.join(out,edition+'-inventory.png')});
 const halo=await p.locator('#inventoryTabs>button.active>.focus-halo-r27').evaluate(n=>({shadow:getComputedStyle(n).boxShadow,top:getComputedStyle(n,':before').top,bottom:getComputedStyle(n,':after').bottom,left:getComputedStyle(n,':before').left,width:n.clientWidth}));
 assert.equal(halo.shadow,'none');assert(parseFloat(halo.left)>0);assert(parseFloat(halo.top)<0&&parseFloat(halo.bottom)<0);
 await show('hud');assert.equal(await p.locator('.cno42-plate').count(),0);assert.equal(await p.locator('.cno42-emblem').count(),2);
 await p.locator('#screen').screenshot({path:path.join(out,edition+'-hud.png')});
 for(const status of ['Started','Updated','Completed','Failed','Ended']){await p.evaluate(s=>{OuroborosQuestNotifications46.announce(s);OuroborosQuestNotifications46.seek(.5);},status);assert.equal(await p.locator('#questNotice46 .quest-frame-r27').count(),1);}
 await show('loading');await p.waitForFunction(()=>window.OuroborosSunlightR14?.ready);
 await p.evaluate(()=>{OuroborosSunlightR14.pause();OuroborosSunlightR14.seek(0);});
 const light=await p.evaluate(()=>{
  const canvas=document.querySelector('#scene-loading>.dynamic-sunlight-r13'),before=canvas.toDataURL();
  const renderer=OuroborosLoadingSunlightRendererR11.create(OuroborosLoadingSunlightSpecR11);
  const gains=[];for(let ms=0;ms<12000;ms+=500){OuroborosSurfaceLightR28.paint('loading',ms,renderer);gains.push([...document.querySelectorAll('#scene-loading [data-sun-gain28]')].map(n=>Number(n.dataset.sunGain28)));}
  return {backgroundUnchanged:before===canvas.toDataURL(),state:OuroborosSurfaceLightR28.state(),gains};
 });
 assert(light.backgroundUnchanged);assert(light.state.targets>=3,'loading frames receive foreground light');
 assert(light.gains.flat().every(Number.isFinite));assert(Math.max(...light.gains.flat())-Math.min(...light.gains.flat())>.15);
 await p.evaluate(()=>OuroborosSunlightR14.seek(3500));await p.locator('#screen').screenshot({path:path.join(out,edition+'-loading.png')});
 await show('main');await p.evaluate(()=>{OuroborosTitle17.seek(6000);OuroborosTitle17.press('qa');OuroborosTitle17.release('qa');});
 await p.waitForFunction(()=>OuroborosTitle17.state.phase==='menu',null,{timeout:10000});await idle();
 await p.locator('[data-main="load"]').evaluate(n=>n.click());
 await p.evaluate(async()=>{for(let i=0;i<8&&OuroborosMorph62.state.active;i++){OuroborosMorph62.finishExit();OuroborosMorph62.finishEntry();await new Promise(requestAnimationFrame)}});await idle();
 await p.evaluate(()=>{OuroborosSunlightR14.pause();OuroborosSunlightR14.seek(4500);});
 await p.locator('#screen').screenshot({path:path.join(out,edition+'-main-load.png')});
 assert(await p.locator('#scene-main #mainLoad [data-sun-gain28]').count()>0,'main foreground panel receives light');
 assert.deepEqual(errors,[]);report.push({edition,outgoing,foregroundTargets:light.state.targets,backgroundPixelsUnchanged:light.backgroundUnchanged,hudTitlePlates:0,questStatuses:5,horizontalFocus:true,rapidNavigation:'latest request wins',errors});
 await p.close();console.log('PASS',edition);
}}finally{await browser.close()}
fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
