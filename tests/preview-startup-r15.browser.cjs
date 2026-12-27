/* Real Chromium, local file URLs and default file-origin security.
   Usage: node tests/preview-startup-r15.browser.cjs PC-Preview CHROME QA_DIR */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const preview=path.resolve(process.argv[2]),executablePath=path.resolve(process.argv[3]),out=path.resolve(process.argv[4]);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={revision:'R15',browser:await browser.version(),localFileURLs:true,fileSecurityDisabled:false,motionChecks:'Normal animated startup and canopy; navigation uses supported reduced-motion mode with canopy paused after live-motion verification to avoid software-raster stalls',editions:[]};
 try{for(const material of ['Ultra_Silver','Silver','Crimson']){
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],failed=[],consoleErrors=[],abortedMedia=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});
  page.on('requestfailed',r=>{const x={url:r.url().slice(0,300),error:r.failure()?.errorText};if(x.error==='net::ERR_ABORTED'&&/\.(wav|mp3)(?:\?|$)/.test(x.url))abortedMedia.push(x);else failed.push(x)});
  await page.goto(pathToFileURL(path.join(preview,'START.html')).href);
  await page.locator('a[href^="Ouroboros_'+material+'_Fix62_PC_Preview.html"]').click();
  await page.waitForFunction(()=>window.__previewDelivery?.ready&&window.OuroborosSunlightR14&&[...document.querySelectorAll('.main-actions button')].every(b=>b.classList.contains('main-button-r14-ready')),null,{timeout:20000});
  await page.waitForFunction(()=>current==='main'&&!window.OuroborosMorph62?.state?.active,null,{timeout:15000});
  const initial=await page.evaluate(()=>({startup:window.__previewStartup,detail:document.getElementById('previewStartupText')?.textContent,panel:!document.getElementById('previewStartup').hidden,current,hidden:document.hidden,sceneHidden:document.getElementById('scene-main').hidden,display:getComputedStyle(document.getElementById('scene-main')).display,light:window.OuroborosSunlightR14.state(),buttons:[...document.querySelectorAll('.canopy-button-r14')].map(c=>({width:c.width,height:c.height,hidden:c.hidden,frame:c.dataset.frame}))}));
  console.log(material+' startup '+JSON.stringify(initial));assert.equal(initial.startup.failed,false);assert.equal(initial.panel,false);assert.equal(initial.current,'main');
  await page.waitForFunction(()=>window.OuroborosSunlightR14.elapsedMs>300,null,{timeout:15000});
  assert.equal(initial.buttons.length,4);assert(initial.buttons.every(b=>!b.hidden&&b.width===800&&b.height===200));
  const labelSources=await page.evaluate(()=>['continue','new_game','load','quit'].map(key=>asset('ouroboros_main_button_'+key+'_pc.png')));assert(labelSources.every(Boolean));
  await page.evaluate(()=>window.OuroborosSunlightR14.pause());
  await page.screenshot({path:path.join(out,material+'-main.png')});
  await page.emulateMedia({reducedMotion:'reduce'});
  const sceneChecks=[];
  for(const id of ['inventory','dialogue','hud','pause','questart','loading','messages','main']){
   console.log(material+' navigating '+id);
   await page.locator('#screenNav button[data-screen="'+id+'"]').click();
   try{await page.waitForFunction(id=>current===id&&!window.OuroborosMorph62?.state?.active,id,{timeout:60000});}
   catch(e){const state=await page.evaluate(()=>({current,morph:window.OuroborosMorph62?.state,startup:window.__previewStartup,detail:document.getElementById('previewStartupText')?.textContent}));console.log('NAV FAILURE '+JSON.stringify({id,state,errors,failed,consoleErrors}));await page.screenshot({path:path.join(out,material+'-failure.png')});report.editions.push({material,failedScene:id,state,errors,failed,consoleErrors});throw e;}
   assert(await page.locator('#scene-'+id).isVisible(),id);sceneChecks.push(id);
  }
  await page.locator('[data-main="load"]').click();
  await page.waitForFunction(()=>!document.getElementById('mainLoad').hidden&&!window.OuroborosMorph62.state.active);
  await page.locator('#loadBack').click();
  await page.waitForFunction(()=>document.getElementById('mainLoad').hidden&&!window.OuroborosMorph62.state.active);
  await page.locator('[data-main="new"]').focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>!document.getElementById('popup').hidden&&!window.OuroborosMorph62.state.active);
  await page.locator('#popupNo').click();
  await page.waitForFunction(()=>document.getElementById('popup').hidden&&!window.OuroborosMorph62.state.active);
  await page.evaluate(()=>window.OuroborosSunlightR14.play());
  await page.waitForFunction(()=>window.OuroborosSunlightR14.running);
  assert.equal(await page.locator('#previewStartup').isVisible(),false);
  report.editions.push({material,initial,labelSources,scenes:sceneChecks,mainButtons:'Load, Back, keyboard New Game and Cancel passed',errors,failed,consoleErrors,abortedMedia});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(consoleErrors,[]);
  console.log(material+' passed');await page.close();
 }}finally{await browser.close();fs.writeFileSync(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');}
 console.log('PASS: all three extracted source previews start and navigate with default local-file security.');
})().catch(e=>{console.error(e);process.exitCode=1});
