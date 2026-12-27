const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [standalone,complete,executablePath,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});
 const report={revision:'60-R1',skyrim_executed:false,checks:[]};
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url().slice(0,150)));page.on('request',r=>requests.push(r.url()));
  await page.goto('file://'+path.resolve(standalone));await page.waitForFunction(()=>window.__previewDelivery?.ready);await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('#mainCaption60').textContent(),'The road ahead calls to you');assert(await page.locator('#mainCaption60').isVisible());
  for(const material of ['silver','crimson'])for(const viewport of [{width:1280,height:800},{width:1920,height:1080},{width:2560,height:1440}]){
   await page.setViewportSize(viewport);await page.locator('#materialMode').selectOption(material);await page.locator('[data-main="new"]').hover();
   const box=await page.locator('.main-actions button').evaluateAll(bs=>bs.map(b=>{const s=getComputedStyle(b);return [parseFloat(s.left),parseFloat(s.top),parseFloat(s.width),parseFloat(s.height)]}));
   box.forEach((b,i)=>assert(Math.abs(b[0]-124)<.01&&Math.abs(b[1]-382-54*i)<.01&&Math.abs(b[2]-164.736)<.02&&Math.abs(b[3]-35.776)<.02));
   await page.locator('[data-main="load"]').hover();assert.equal(await page.locator('#mainCaption60').textContent(),'Remember your path');await page.locator('[data-main="load"]').click();assert(await page.locator('#mainLoad').isVisible());assert.equal(await page.locator('#mainCaption60').isVisible(),false);
   await page.locator('#loadSelected').click();await page.locator('#promptMode').selectOption('gamepad');
   assert.equal(await page.locator('#popupYes .key').textContent(),'A');assert.equal(await page.locator('#popupNo .key').textContent(),'B');
   const safe=await page.locator('#popup').evaluate(n=>{const r=n.getBoundingClientRect();return [...n.querySelectorAll('button')].every(b=>{const q=b.getBoundingClientRect();return q.left>r.left&&q.right<r.right&&q.bottom<r.bottom&&q.top>r.top})});assert(safe);
   await page.locator('#popupNo').click();await page.locator('#loadBack').click();
   const sets=await page.evaluate(()=>DATA.previewBuild.main_text.sets);
   for(const set of sets){await page.locator('#mainTextSet60').selectOption(set.id);await page.locator('[data-main="new"]').hover();assert.equal(await page.locator('#mainCaption60').textContent(),set.lines[1]);assert.equal(await page.locator('#mainCaption60').isVisible(),set.id!=='off')}
   await page.locator('#mainTextSet60').selectOption('journey');
   report.checks.push({scope:'standalone main menu',material,viewport,starts_on_new_game:true,all_six_text_sets:true,save_and_dialog_controls:true});
  }
  await page.setViewportSize({width:1600,height:1050});await page.locator('#materialMode').selectOption('silver');await page.locator('[data-main="new"]').hover();await page.locator('#screen').screenshot({path:path.join(out,'standalone-main.png')});
  assert.deepEqual(errors,[]);assert(requests.every(u=>u==='file://'+path.resolve(standalone)||u.startsWith('data:')||u.startsWith('blob:')),requests.filter(u=>!u.startsWith('data:')).map(u=>u.slice(0,150)));
  await page.close();
  for(const material of ['Silver','Crimson']){
   const p=await browser.newPage({viewport:{width:1600,height:1050}}),failures=[];p.on('pageerror',e=>failures.push(e.message));p.on('requestfailed',r=>failures.push(r.url().slice(0,180)));
   await p.goto('file://'+path.resolve(complete,`Ouroboros_${material}_Fix60_R1_PC_Preview.html`));await p.waitForFunction(()=>window.__previewDelivery?.modulesVerified&&window.__previewStartup.ready);await p.evaluate(()=>document.fonts.ready);
   assert.equal(await p.evaluate(()=>current),'main');assert.equal(await p.locator('#mainCaption60').textContent(),'The road ahead calls to you');assert(await p.locator('#mainCaption60').isVisible());
   assert.match(await p.locator('.brand b').textContent(),/FIX 60 R1/);
   const pages=[['inventory','Inventory'],['dialogue','Dialogue'],['hud','HUD'],['pause','Pause / journal'],['questart','Quest emblems'],['loading','Loading'],['messages','Messages'],['main','Main menu']];
   for(const [id,label] of pages){await p.locator('#screenNav').getByRole('button',{name:label,exact:true}).click();assert(await p.locator('#scene-'+id).isVisible());}
   await p.locator('[data-main="new"]').hover();await p.locator('#screen').screenshot({path:path.join(out,material+'-complete-main.png')});assert.deepEqual(failures,[]);
   report.checks.push({scope:'extracted complete archive',material,first_load:'main',initial_caption:'The road ahead calls to you',eight_scene_navigation:true,failed_requests:failures});await p.close();
  }
 }finally{await browser.close()}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: direct standalone HTML and freshly extracted complete preview start on the new main menu; no missing dependencies; all eight complete-preview scenes retained.');
})().catch(e=>{console.error(e);process.exitCode=1});
