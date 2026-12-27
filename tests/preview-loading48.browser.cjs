const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'));
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-gpu']});const results=[];
 for(const material of ['Silver','Crimson']) {
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[],failed=[];
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push(r.url()));
  await page.goto(pathToFileURL(path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`)).href);
  await page.waitForFunction(()=>window.__previewStartup?.ready&&window.OuroborosLoading48);
  await page.evaluate(()=>document.fonts.ready);
  await page.locator('[data-screen="loading"]').click();
  const sizes=await page.evaluate(()=>{
   const css=s=>getComputedStyle(document.querySelector(s));
   return {model:[css('.load-object').width,css('.load-object').height],spinner:css('.load-spinner').display,background:css('.level-banner').backgroundImage};
  });
  assert.deepEqual(sizes.model,['130px','175px']);assert.equal(sizes.spinner,'none');
  for(const t of [0,3000,6000,9000,12000]) {
   await page.evaluate(t=>window.OuroborosLoading48.setTime(t),t);
   const state=await page.locator('.lake48-hand').evaluate(e=>{const a=new DOMMatrixReadOnly(getComputedStyle(e).transform);return {x:a.m41,y:a.m42,a:a.a,b:a.b,c:a.c,d:a.d,loaded:e.complete&&e.naturalHeight>0};});
   assert(state.loaded);assert.equal(state.a,1);assert.equal(state.d,1);assert.equal(state.b,0);assert.equal(state.c,0);
   assert.equal(state.y,0);assert.equal(await page.locator('.lake48-hand').evaluate(e=>e.getAnimations().length),0);
   if(t===3000)await page.locator('#screen').screenshot({path:path.join(out,`${material.toLowerCase()}-loading-mist-right.png`)});
   if(t===0)await page.locator('#screen').screenshot({path:path.join(out,`${material.toLowerCase()}-loading-still-sword.png`)});
  }
  const pool=await page.locator('.lake48-water').boundingBox(),tip=await page.locator('.load-caption').boundingBox();assert(pool.y>=tip.y+tip.height);
  await page.locator('[data-screen="inventory"]').click();
  await page.locator('#inventoryTabs').getByRole('button',{name:'MAGIC',exact:true}).click();
  const selected=page.locator('.magic42-row[aria-selected="true"]');await selected.hover();
  await page.waitForFunction(()=>document.querySelector('.magic42-row .selection48-border svg'));
  assert.equal(await selected.locator('.selection48-border').evaluate(e=>getComputedStyle(e).display),'block');
  const vector=await selected.locator('.selection48-border svg').first().evaluate(el=>{
   return [...el.children].map(s=>({w:Number(s.getAttribute('width')),h:Number(s.getAttribute('height')),view:s.getAttribute('viewBox').split(' ').map(Number)}));
  });
  assert(vector.length>=8);for(const p of vector)assert(Math.abs(p.w/p.view[2]-p.h/p.view[3])<.00001);
  await page.locator('#screen').screenshot({path:path.join(out,`${material.toLowerCase()}-selection-magic.png`)});
  await page.locator('[data-screen="dialogue"]').click();
  const reply=page.locator('#choiceList .dialogue-reply').nth(1);
  await reply.hover();
  assert.equal(await reply.getAttribute('aria-current'),'true');
  assert.equal(await page.locator('#choiceList .active').count(),1);
  assert.equal(await page.locator('#choiceList .focus-halo-r27,#choiceList .reference-frame37').count(),0);
  await page.locator('#screen').screenshot({path:path.join(out,`${material.toLowerCase()}-selection-dialogue.png`)});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  results.push({material,passed:true,animation_samples:5,no_rotation:true,stationary_sword:true,indicator_scale:.5,model_preview_scale:.5,selector_proportions:true,errors,failed});
  await page.close();
 }
 await browser.close();fs.writeFileSync(path.join(out,'loading-browser.json'),JSON.stringify(results,null,2)+'\n');console.log('Both loading previews and selection states passed.');
})().catch(e=>{console.error(e);process.exit(1)});
