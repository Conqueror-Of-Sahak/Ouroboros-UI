const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});
 fs.mkdirSync(out,{recursive:true});const results=[];
 for(const material of ['Silver','Crimson']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()));
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  await page.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`));
  await page.waitForFunction(()=>window.__previewStartup?.ready&&document.getElementById('fix51-quests'));
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>showScene('hud'));
  const titles=await page.locator('.cno42-title').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent,align:getComputedStyle(n).textAlign,width:n.clientWidth,scroll:n.scrollWidth,size:parseFloat(getComputedStyle(n).fontSize)})));
  assert(titles.length>=2&&titles.every(n=>n.align==='center'&&n.scroll<=n.width&&n.size===33.6));
  await page.screenshot({path:path.join(out,`${material}-centered-hud.png`),clip:await page.locator('#screen').boundingBox()});
  const categories=await page.evaluate(()=>DATA.questEmblems.map(q=>q.label));assert.equal(categories.length,11);
  await page.evaluate(()=>{showScene('pause');pauseTab='JOURNAL';renderPause();});
  for(const category of categories){
   await page.evaluate(category=>{const sample=questSamples.find(q=>q[0]===category);if(!sample)throw Error('Missing category '+category);pausePage=sample[1];renderPause();},category);
   await page.waitForFunction(()=>{const n=document.querySelector('.quest-heading img');return n?.complete&&n.naturalWidth>0&&document.querySelector('.quest51-border svg');});
   assert(await page.locator('.quest-heading img').evaluate((n,c)=>n.src.endsWith(asset('quest_'+c+'.svg')),category));
   assert.equal(await page.locator('.quest-heading h2').evaluate(n=>getComputedStyle(n).textAlign),'center');
   assert.equal(await page.locator('.quest-heading .quest51-border').evaluate(n=>getComputedStyle(n).filter),'brightness(1.4)');
  }
  await page.evaluate(()=>{pausePage=questSamples[0][1];renderPause();});
  await page.mouse.move(1,1);await page.waitForTimeout(150);
  const first=page.locator('#pauseSide .selectable').nth(0),second=page.locator('#pauseSide .selectable').nth(1);
  assert.equal(await first.locator('.selection48-border').evaluate(n=>getComputedStyle(n).display),'block');
  assert.equal(await first.locator('.selection48-border').evaluate(n=>getComputedStyle(n).filter),'none');
  await first.screenshot({path:path.join(out,`${material}-selection-bright.png`)});
  await first.locator('.selection48-border').evaluate(n=>n.style.filter='brightness(1)');
  await first.screenshot({path:path.join(out,`${material}-selection-original.png`)});
  await first.locator('.selection48-border').evaluate(n=>n.style.removeProperty('filter'));
  await second.click();await page.mouse.move(1,1);await page.waitForTimeout(100);
  assert.equal(await page.locator('#pauseSide .selectable').nth(0).locator('.selection48-border').evaluate(n=>getComputedStyle(n).display),'none');
  assert.equal(await page.locator('#pauseSide .selectable').nth(1).locator('.selection48-border').evaluate(n=>getComputedStyle(n).display),'block');
  await page.screenshot({path:path.join(out,`${material}-journal-selection.png`),clip:await page.locator('#screen').boundingBox()});
  await page.evaluate(()=>showScene('questart'));await page.waitForTimeout(150);
  assert.equal(await page.locator('.quest-card .quest51-border > svg').count(),11);
  await page.screenshot({path:path.join(out,`${material}-all-quest-emblems.png`),clip:await page.locator('#screen').boundingBox()});
  assert.deepEqual(errors,[]);results.push({material,titles,categories,selection_follows_native_state:true,quest_border_rgb_gain:1.4,errors});await page.close();
 }
 await browser.close();fs.writeFileSync(path.join(out,'quests-selection-browser.json'),JSON.stringify(results,null,2)+'\n');
 console.log('PASS: both materials, centered HUD titles, 22 journal category transitions and active selection changes');
})().catch(e=>{console.error(e);process.exit(1)});
