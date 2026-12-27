// Browser fixtures exercise appearance and controls, not Skyrim's native menus.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const [folder,executablePath,reportPath]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-gpu']});
 const report={skyrim_executed:false,native_spell_capture_tested:false,materials:{}};
 for(const material of ['Crimson','Silver']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[],failed=[];
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push(r.url()));
  await page.goto(pathToFileURL(path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`)).href);
  await page.waitForFunction(()=>window.__previewStartup?.ready);await page.evaluate(()=>document.fonts.ready);
  assert.match(await page.title(),/Candidate 4/);
  await page.locator('[data-screen="main"]').click();
  await page.locator('#screen').screenshot({path:path.join(path.dirname(reportPath),`${material.toLowerCase()}-main.png`)});
  await page.locator('[data-screen="inventory"]').click();
  const tabs=page.locator('#inventoryTabs');
  await tabs.getByRole('button',{name:'MAGIC',exact:true}).click();
  for(const tab of [0,1,2,3]){
   await page.locator(`[data-magic-tab="${tab}"]`).click();
   const surfaces=await page.locator('.magic42-surface').evaluateAll(es=>es.map(e=>({opacity:getComputedStyle(e).opacity,color:getComputedStyle(e).backgroundColor,filter:getComputedStyle(e).filter})));
   assert.equal(surfaces.length,2);assert(surfaces.every(s=>s.opacity==='1'&&s.color==='rgba(0, 0, 0, 0)' &&s.filter==='none'));
   if(tab!==3){
    assert.match(await page.locator('.offline-model').textContent(),/Live model appearsin Skyrim/);
    const a=await page.locator('.magic42-arch').boundingBox(),b=await page.locator('.magic42-info').boundingBox();assert(b.x>a.x+a.width);
   }
  }
  await page.locator('#screen').screenshot({path:path.join(path.dirname(reportPath),`${material.toLowerCase()}-effects.png`)});
  await page.locator('[data-magic-tab="0"]').click();
  await page.locator('#magic42-search').fill('Flames');
  assert.equal(await page.locator('.magic42-row').count(),1);
  await tabs.getByRole('button',{name:'MAP',exact:true}).click();
  assert.equal(await page.evaluate(()=>invTab),'MAP');assert.equal(await page.locator('.magic42-names').count(),0);
  assert.equal(await page.locator('[data-native-target="MapMenu"]').isVisible(),true);
  await tabs.getByRole('button',{name:'SKILL TREE',exact:true}).click();
  assert.equal(await page.evaluate(()=>invTab),'SKILL TREE');
  assert.equal(await page.locator('[data-native-target="StatsMenu"]').isVisible(),true);
  await tabs.getByRole('button',{name:'MAGIC',exact:true}).click();
  await page.locator('#magic42-search').fill('');
  await page.locator('#screen').screenshot({path:path.join(path.dirname(reportPath),`${material.toLowerCase()}-magic.png`)});
  await page.locator('[data-screen="pause"]').click();
  await page.locator('#pauseTabs').getByRole('button',{name:'SYSTEM',exact:true}).click();
  await page.locator('#pauseSide').getByRole('button',{name:'Settings',exact:true}).click();
  assert.equal(await page.locator('.pause-footer44').evaluate(e=>e.complete&&e.naturalWidth>0),true);
  assert.equal(await page.locator('.pause-skin').evaluate(e=>e.complete&&e.naturalWidth>0),true);
  const rail=await page.locator('.pause-footer44').boundingBox(),commands=await page.locator('.pause-foot').boundingBox();
  assert(rail.y+rail.height<=commands.y,'footer carving must clear the command buttons');
  await page.locator('#screen').screenshot({path:path.join(path.dirname(reportPath),`${material.toLowerCase()}-pause.png`)});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  report.materials[material]={passed:true,checks:['SC4 title','main menu render','four opaque Magic categories','info right of arch','explicit native-preview limitation','search','Map/Skills browser navigation','Pause System settings','production footer and panel assets'],errors,failed_requests:failed};
  await page.close();
 }
 await browser.close();fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
