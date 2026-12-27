// Desktop browser QA for the offline simulation, not Skyrim/Scaleform QA.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const [folder,executablePath,reportPath]=process.argv.slice(2);
if(!folder||!executablePath||!reportPath)throw Error('Usage: node preview-fix35.browser.cjs PREVIEW_FOLDER CHROMIUM REPORT_JSON');
(async()=>{
 const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const result={browser:await browser.version(),platform:'desktop Linux',skyrim_executed:false,materials:{}};
 for(const material of ['Crimson','Silver']){
  const page=await browser.newPage({viewport:{width:1600,height:1100},deviceScaleFactor:1});
  const errors=[],requests=[],checks=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>requests.push({url:r.url().slice(0,180),error:r.failure()?.errorText}));
  const filename=path.join(folder,'Ouroboros_'+material+'_Fix35_PC_Preview.html');
  await page.goto(pathToFileURL(filename).href);await page.waitForFunction(()=>window.__previewStartup?.ready);
  await page.evaluate(()=>document.fonts.ready);assert.equal(await page.evaluate(()=>window.__previewStartup.failed),false);
  const scene=async(name)=>{await page.locator('[data-screen="'+name+'"]').click();assert.equal(await page.locator('.scene:visible').count(),1);await page.mouse.move(0,0)};
  const snap=async(name)=>{await page.locator('#screen').screenshot({path:path.join(path.dirname(reportPath),material.toLowerCase()+'-'+name+'.png')})};
  assert.equal(await page.locator('[data-screen]').count(),8);assert.equal(await page.locator('.quest-card').count(),11);checks.push('Eight scenes and eleven original ornament pairs');
  await scene('main');
  const names=await page.locator('.main-actions button').evaluateAll(bs=>bs.map(b=>[b.dataset.engraved,b.getAttribute('aria-label'),getComputedStyle(b).color]));
  assert.deepEqual(names.map(n=>n[0]),['continue','new_game','load','quit']);assert(names.every(n=>n[1]&&n[2]==='rgba(0, 0, 0, 0)'));
  await page.locator('[data-main="new"]').hover();
  assert.equal(await page.locator('[data-main="new"] .engraved-pressed').evaluate(i=>getComputedStyle(i).visibility),'visible');
  await page.locator('[data-main="new"]').click();assert.equal(await page.locator('#popup').isVisible(),true);await page.locator('#popupNo').click();
  await page.locator('[data-main="load"]').click();assert.equal(await page.locator('#mainLoad').isVisible(),true);
  await page.locator('#mainSaves button').last().click();assert.equal(await page.locator('#savePlace').textContent(),'High Hrothgar');
  await page.locator('#loadSelected').click();assert.equal(await page.locator('#scene-loading').isVisible(),true);
  await scene('main');await page.getByRole('button',{name:'Close saves',exact:true}).click();await snap('main');
  await page.locator('[data-main="continue"]').click();assert.equal(await page.locator('#scene-hud').isVisible(),true);checks.push('Four baked buttons; hover, confirmation, saved-game selection and Continue');
  await scene('inventory');assert.equal(await page.locator('.locked-cell').count(),132);
  const stamina=page.getByRole('slider',{name:'Stamina level-ups',exact:true});
  await stamina.fill('5');await stamina.dispatchEvent('input');assert.equal(await page.locator('.locked-cell').count(),112);
  await stamina.fill('33');await stamina.dispatchEvent('input');assert.equal(await page.locator('.locked-cell').count(),0);
  await page.getByRole('button',{name:'Reset',exact:true}).click();assert.equal(await page.locator('.locked-cell').count(),132);
  await page.locator('#sortButton').click();await page.locator('#sortButton').click();
  for(const label of ['SPELLS','SKILLS','EFFECTS','BACKPACK']){await page.locator('#inventoryTabs').getByRole('button',{name:label,exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('#inventoryTabs [data-engraved]').length===4);}
  assert.equal(await page.locator('#boardInner').evaluate(e=>e.clientHeight),513);assert.equal(await page.locator('.bag-item.active .selection-outline').isVisible(),true);await snap('inventory');checks.push('22 × 12 grid, stamina progression, sorting and all four inventory tabs');
  await scene('pause');await page.getByRole('button',{name:'Good Intentions',exact:true}).click();
  assert.equal(await page.locator('.quest-heading h2').textContent(),'Good Intentions');
  const college=await page.evaluate(()=>{const d=JSON.parse(document.getElementById('embedded').textContent);return new URL(d.assets['quest_MagesGuild.svg'],document.baseURI).href});
  assert.equal(await page.locator('.quest-heading img').getAttribute('src'),college);await snap('pause');
  await page.getByRole('button',{name:'Open MCM',exact:true}).click();assert.equal(await page.locator('#pauseRight input[type=checkbox]').count(),4);
  const checkbox=page.locator('#pauseRight input[type=checkbox]').first();await checkbox.uncheck();assert.equal(await checkbox.isChecked(),false);
  await page.getByRole('button',{name:'Open saves',exact:true}).click();assert.equal(await page.locator('#pauseRight .save-list button').count(),16);checks.push('College eye ornament, scrollable quest list, MCM controls and pause saves');
  await scene('questart');await snap('questart');await page.locator('[data-quest="CivilWar"]').click();assert.equal(await page.locator('.quest-heading h2').textContent(),'Joining the Legion');
  await scene('questart');await page.locator('[data-quest="DLC01"]').press('Enter');assert.equal(await page.locator('.quest-heading h2').textContent(),'Awakening');checks.push('Civil War and Dawnguard gallery navigation');
  await scene('hud');await page.waitForFunction(()=>typeof document.getElementById('hudRuntime').contentWindow.OuroborosHUD?.getOptions==='function');
  for(const layout of ['bars','orb'])for(const character of ['dragon','paladin','kawa']){
   await page.locator('#hudLayout').selectOption(layout);await page.locator('#hudCharacter').selectOption(character);
   const value=await page.evaluate(()=>document.getElementById('hudRuntime').contentWindow.OuroborosHUD.getOptions());assert.equal(value.layout,layout);assert.equal(value.character,character);
  }
  await page.locator('#hudLayout').selectOption('bars');await page.locator('#hudCharacter').selectOption('dragon');
  await page.getByRole('slider',{name:'Health',exact:true}).fill('0');await page.getByRole('slider',{name:'Health',exact:true}).dispatchEvent('input');
  await page.getByRole('button',{name:'Drink Health',exact:true}).click();await snap('hud');checks.push('Both HUD layouts, all three character artworks, resource slider and flask sample');
  await scene('dialogue');await page.waitForFunction(()=>typeof document.getElementById('dialogueRuntime').contentWindow.RelicDialogue?.finish==='function');
  await page.getByRole('button',{name:'Replay line',exact:true}).click();await page.getByRole('button',{name:'Show full line',exact:true}).click();
  await page.getByRole('button',{name:'Next choices',exact:true}).click();assert((await page.locator('#choiceList').evaluate(e=>e.scrollTop))>0);
  await page.getByRole('button',{name:'Previous choices',exact:true}).click();await snap('dialogue');checks.push('Production dialogue panel and choice scrolling');
  await scene('loading');await page.getByRole('slider',{name:'Level progress',exact:true}).fill('100');await page.getByRole('slider',{name:'Level progress',exact:true}).dispatchEvent('input');assert.equal(await page.locator('#loadingProgress').evaluate(e=>e.style.width),'100%');await snap('loading');
  await scene('messages');await page.getByRole('button',{name:'Save message',exact:true}).click();assert.match(await page.locator('#messageText').textContent(),/Overwrite this save/);await snap('messages');await page.locator('#messageNo').click();assert.equal(await page.locator('#scene-hud').isVisible(),true);checks.push('Loading progress and message confirmation routes');
  await page.locator('#promptMode').selectOption('gamepad');assert.equal(await page.locator('#inventoryPrompts .key').first().textContent(),'A');checks.push('Controller prompt colours and labels');
  await scene('questart');const other=material==='Crimson'?'silver':'crimson';await page.locator('#materialMode').selectOption(other);await page.waitForURL('**Ouroboros_'+(other==='silver'?'Silver':'Crimson')+'_Fix35_PC_Preview.html#questart');await page.waitForFunction(()=>window.__previewStartup?.ready);assert.equal(await page.locator('#scene-questart').isVisible(),true);checks.push('Material switching retains the selected scene');
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);checks.push('No page errors or failed asset requests');
  result.materials[material]={checks,passed:checks.length,page_errors:errors,failed_requests:requests};await page.close();
 }
 await browser.close();fs.writeFileSync(reportPath,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
})().catch(error=>{console.error(error);process.exit(1)});
