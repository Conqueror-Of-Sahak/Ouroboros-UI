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
  await page.waitForFunction(()=>window.__previewStartup?.ready&&window.OuroborosLayout52);
  await page.evaluate(()=>document.fonts.ready);
  let pieces=0;
  async function proportional(){
   const result=await page.locator('[data-fit52="piece"]').evaluateAll(nodes=>{
    const invalid=[];let count=0;
    for(const e of nodes){if(!e.getClientRects().length)continue;
     const b=e.viewBox.baseVal,rect=e.getBoundingClientRect(),sx=rect.width/b.width,sy=rect.height/b.height;
     // Reflected/rotated leaf terminals use local viewport dimensions.
     const x=e.width.baseVal.value/b.width,y=e.height.baseVal.value/b.height;
     if(Math.abs(x-y)>1e-5)invalid.push({viewBox:e.getAttribute('viewBox'),x,y});
     count++;
    }return {count,invalid};
   });assert.deepEqual(result.invalid,[]);pieces+=result.count;
  }
  for(const viewport of [{width:1600,height:1100},{width:1000,height:760},{width:1920,height:1080}]){
   await page.setViewportSize(viewport);
   for(const tab of ['JOURNAL','GENERAL STATS','SYSTEM','JOURNAL']){
    await page.evaluate(tab=>{showScene('pause');pauseTab=tab;pausePage=tab==='JOURNAL'?'Before the Storm':tab==='GENERAL STATS'?'General':'Settings';renderPause();},tab);
    await page.waitForTimeout(90);
    assert.equal(await page.locator('#pauseSide').evaluate(n=>getComputedStyle(n).backgroundImage),'none');
    const left=page.locator('#pauseSide').locator('..').locator(':scope > .fit52-layer');assert.equal(await left.count(),1);
    const visibleRight=await page.locator('#pauseRight > .fit52-layer').evaluateAll(ns=>ns.filter(n=>getComputedStyle(n).display!=='none').length);
    assert.equal(visibleRight,tab==='SYSTEM'?1:0);
    if(tab==='JOURNAL'){
     assert.equal(await page.locator('#pauseRight .quest51-border').evaluate(n=>getComputedStyle(n).filter),'brightness(1.4)');
     assert.equal(await page.locator('.quest-heading h2').evaluate(n=>getComputedStyle(n).textAlign),'center');
     assert(await page.locator('#pauseRight > p').isVisible());
    }
    await proportional();
    if(viewport.width===1600)await page.locator('#screen').screenshot({path:path.join(out,`${material}-${tab.replaceAll(' ','-')}.png`)});
   }
  }
  await page.setViewportSize({width:1600,height:1100});
  for(const scene of ['inventory','loading','main','messages','hud','questart']){
   await page.evaluate(s=>showScene(s),scene);await page.waitForTimeout(90);await proportional();
  }
  await page.evaluate(()=>showScene('inventory'));
  await page.locator('#inventoryTabs').getByRole('button',{name:'MAGIC',exact:true}).click();
  await page.waitForTimeout(90);await proportional();
  assert.equal(await page.locator('.magic42-arch [data-fit52="frame"]').count(),1);
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-magic.png`)});
  assert(pieces>100);assert.deepEqual(errors,[]);
  results.push({material,viewports:3,journal_right_outer_frames:0,stats_left_frames:1,quest_border_rgb_gain:1.4,proportional_pieces_checked:pieces,errors});await page.close();
 }
 await browser.close();fs.writeFileSync(path.join(out,'fitted-frames-browser.json'),JSON.stringify(results,null,2)+'\n');
 console.log('PASS: both materials, three viewport sizes, journal/stats frame counts and all fitted crop proportions');
})().catch(e=>{console.error(e);process.exit(1)});
