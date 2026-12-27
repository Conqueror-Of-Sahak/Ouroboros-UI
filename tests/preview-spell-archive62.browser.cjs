const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,chrome,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files']});
 const report={baseline:62,skyrim_executed:false,checks:[]};
 try{for(const material of ['Silver','Crimson']){
  const p=await browser.newPage({viewport:{width:1920,height:1280},reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix62_PC_Preview.html`));await p.waitForFunction(()=>window.__previewDelivery?.ready);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>showScene('inventory'));
  await p.locator('#inventoryTabs').getByRole('button',{name:'MAGIC',exact:true}).click();
  await p.locator('#magic42-favourite').click();assert(await p.evaluate(()=>OuroborosMagic61.state.favourites.has('0:Flames')));
  const forget=p.locator('#magic62-forget');
  await forget.click();assert.equal(await p.locator('#popupNo').textContent(),'KEEP');
  await p.keyboard.press('Enter');assert(await p.locator('#popup').isHidden());assert.equal(await p.evaluate(()=>OuroborosMagic61.spellManager.forgotten.size),0);
  await forget.click();const before=await p.evaluate(()=>({category:OuroborosMagic61.state.category,equip:OuroborosMagic61.state.lastEquip||null}));
  await p.evaluate(()=>{OuroborosMagic61.selectCategory(6);OuroborosMagic61.equip(false);OuroborosMagic61.step(1)});
  await p.keyboard.press('e');assert.deepEqual(await p.evaluate(()=>({category:OuroborosMagic61.state.category,equip:OuroborosMagic61.state.lastEquip||null})),before);
  await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');
  assert(await p.locator('#popup').isHidden());assert(!await p.evaluate(()=>OuroborosMagic61.state.favourites.has('0:Flames')));assert(!await p.locator('.magic42-rows').textContent().then(s=>s.includes('Flames')));
  await p.locator('#magic62-archive').click();assert.equal(await p.locator('.spell62-row strong').textContent(),'Flames');
  await p.locator('[data-spell-restore]').click();assert.equal(await p.evaluate(()=>OuroborosMagic61.spellManager.forgotten.size),0);assert(await p.evaluate(()=>OuroborosMagic61.state.favourites.has('0:Flames')));
  await p.keyboard.press('Escape');assert(await p.locator('#popup').isHidden());assert.equal(await p.evaluate(()=>current),'inventory');
  for(const viewport of [{width:1280,height:800},{width:1920,height:1280},{width:2560,height:1440},{width:3440,height:1440}]){
   await p.setViewportSize(viewport);await p.evaluate(()=>OuroborosMagic61.selectCategory(0));
   const geometry=await p.evaluate(()=>{
    const x=document.querySelector('#magic62-forget').getBoundingClientRect(),detail=document.querySelector('.magic42-info').getBoundingClientRect(),f=document.querySelector('#magic42-favourite').getBoundingClientRect(),a=document.querySelector('#magic62-archive').getBoundingClientRect(),c=document.querySelector('.magic61-filter').getBoundingClientRect();
    return{xInside:x.x>detail.x&&x.right<detail.right&&x.y>detail.y&&x.bottom<detail.bottom,xAboveFavourite:x.bottom<f.y,filtersSeparate:a.x>c.right};
   });assert(Object.values(geometry).every(Boolean),JSON.stringify({viewport,geometry}));
   await forget.click();
   assert(await p.evaluate(()=>{
    const s=document.querySelector('#screen').getBoundingClientRect(),pop=document.querySelector('#popup').getBoundingClientRect();
    return pop.x>=s.x&&pop.y>=s.y&&pop.right<=s.right&&pop.bottom<=s.bottom&&[...document.querySelectorAll('#popup button')].every(b=>{const r=b.getBoundingClientRect();return r.x>pop.x&&r.right<pop.right&&r.y>pop.y&&r.bottom<pop.bottom});
   }));await p.locator('#popupNo').click();await p.locator('#magic62-archive').click();
   assert(await p.evaluate(()=>{const s=document.querySelector('#screen').getBoundingClientRect(),r=document.querySelector('#popup').getBoundingClientRect();return r.top>=s.top&&r.bottom<=s.bottom&&r.left>=s.left&&r.right<=s.right}));await p.locator('#popupNo').click();
  }
  for(const category of [5,7]){await p.evaluate(c=>OuroborosMagic61.selectCategory(c),category);assert.equal(await forget.count(),0);}
  await p.evaluate(()=>OuroborosMagic61.selectCategory(6));await forget.click();await p.locator('#popupYes').click();assert.equal(await p.evaluate(()=>OuroborosMagic61.spellManager.forgotten.size),1);await p.locator('#magic62-archive').click();await p.locator('[data-spell-restore]').click();await p.locator('#popupNo').click();
  // Nine real fixture records exercise pagination and the last-row/empty-list transitions.
  for(const category of [0,1,2,3,4,6]){
   await p.evaluate(c=>OuroborosMagic61.selectCategory(c),category);
   while(await forget.count()){await forget.click();await p.locator('#popupYes').click();}
  }
  assert.equal(await p.evaluate(()=>OuroborosMagic61.spellManager.forgotten.size),9);
  await p.locator('#magic62-archive').click();assert.equal(await p.locator('.spell62-row').count(),6);await p.getByRole('button',{name:'Next forgotten spells'}).click();assert.equal(await p.locator('.spell62-row').count(),3);
  await p.locator('[data-spell-restore]').first().click();assert.equal(await p.locator('.spell62-row').count(),2);
  await p.setViewportSize({width:1920,height:1280});await p.screenshot({path:path.join(out,`${material}-archive.png`)});
  await p.locator('#popupNo').click();await p.evaluate(()=>OuroborosMagic61.selectCategory(0));
  await p.locator('#magic62-archive').click();while(await p.locator('[data-spell-restore]').count())await p.locator('[data-spell-restore]').first().click();
  assert.equal(await p.evaluate(()=>OuroborosMagic61.spellManager.forgotten.size),0);await p.locator('#popupNo').click();await forget.click();await p.screenshot({path:path.join(out,`${material}-confirm.png`)});await p.locator('#popupNo').click();
  await p.screenshot({path:path.join(out,`${material}-magic.png`)});
  // Closing/changing scene restores the original popup nodes and its existing actions.
  await forget.click();await p.evaluate(()=>showScene('main'));assert(!await p.evaluate(()=>OuroborosMagic61.spellManager.isOpen));
  await p.locator('[data-main="new"]').click();assert.equal(await p.locator('#popupTitle').textContent(),'Start a new game?');await p.locator('#popupNo').click();
  assert.deepEqual(errors,[]);
  report.checks.push({material,cancel_default:true,forget_restore:true,favourites_restored:true,background_actions_blocked:true,four_resolutions:true,shouts_and_effects_excluded:true,powers_supported:true,nine_record_pagination:true,original_popups_restored:true,errors});await p.close();
 }
 fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
