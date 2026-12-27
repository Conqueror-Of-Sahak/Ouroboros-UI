const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,chrome,out,baseline]=process.argv.slice(2);
const labels=['DESTRUCTION','ALTERATION','CONJURATION','ILLUSION','RESTORATION','SHOUTS','POWERS','STATUS EFFECTS'];
const expected=['Flames','Oakflesh','Bound Sword','Invisibility','Healing','Become Ethereal','Battle Cry','Resist Frost'];
async function geometry(p){return p.evaluate(()=>Object.fromEntries(['board','equipment','characterPanel46','inventoryPrompts'].map(id=>{const e=document.getElementById(id),s=getComputedStyle(e);return[id,[s.left,s.top,s.width,s.height]]})));}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files']});const report={source_fix:61,skyrim_executed:false,checks:[]};
 try{
  let original;
  if(baseline){const b=await browser.newPage({viewport:{width:1920,height:1280}});await b.goto('file://'+path.resolve(baseline));await b.waitForFunction(()=>window.__previewStartup?.ready);await b.locator('[data-screen="inventory"]').click();original=await geometry(b);await b.close();}
  for(const material of ['Silver','Crimson']){
   const p=await browser.newPage({viewport:{width:1920,height:1280}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(r.failure()?.errorText==='net::ERR_ABORTED'&&r.url().endsWith('/main_menu.wav'))return;errors.push(r.failure()?.errorText+' '+r.url().slice(-160))});
   await p.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix61_PC_Preview.html`));await p.waitForFunction(()=>window.__previewStartup?.ready&&window.__previewDelivery?.ready);await p.evaluate(()=>document.fonts.ready);
   assert.equal(await p.evaluate(()=>current),'inventory');await p.waitForFunction(()=>!OuroborosTabs61.state.active);
   if(original)assert.deepEqual(await geometry(p),original,'Existing inventory content geometry must remain unchanged');
   for(const viewport of [{width:1280,height:800},{width:1920,height:1280},{width:2560,height:1440},{width:3440,height:1440}]){
    await p.setViewportSize(viewport);
    for(const label of ['INVENTORY','MAGIC','SKILL TREE','MAP']){
     await p.locator('#inventoryTabs').getByRole('button',{name:label,exact:true}).click();await p.waitForFunction(()=>!OuroborosTabs61.state.active);
     const boxes=await p.evaluate(()=>{const screen=document.getElementById('screen').getBoundingClientRect(),tabs=document.getElementById('inventoryTabs').getBoundingClientRect();return {gap:(tabs.y-screen.y)/(screen.width/1280),inside:tabs.x>=screen.x&&tabs.right<=screen.right,icons:[...document.querySelectorAll('.tab-icon61')].map(i=>({loaded:i.complete&&i.naturalWidth>0,fit:getComputedStyle(i).objectFit}))}});
     assert(Math.abs(boxes.gap-2*1280/1865)<.1,'Tabs must remain at the screen edge');assert(boxes.inside);assert(boxes.icons.every(i=>i.loaded&&i.fit==='contain'));
    }
   }
   await p.setViewportSize({width:1920,height:1280});await p.locator('#inventoryTabs').getByRole('button',{name:'MAGIC',exact:true}).click();await p.waitForFunction(()=>!OuroborosTabs61.state.active);
   assert.equal(await p.locator('.magic61-categories').count(),1);assert.equal(await p.locator('.magic61-category').count(),8);assert.equal(await p.locator('.magic42-tabs,.magic42-filters').count(),0);
   for(let i=0;i<labels.length;i++){
    const transitions=await p.evaluate(()=>OuroborosTabs61.state.transitions);
    await p.locator('[data-magic-category="'+i+'"]').click();
    assert.equal(await p.evaluate(()=>OuroborosMagic61.state.category),i);
    assert.equal(await p.locator('[data-magic-category="'+i+'"]').getAttribute('aria-selected'),'true');
    if(i!==0)assert((await p.evaluate(()=>OuroborosTabs61.state.transitions))>transitions);
    await p.waitForFunction(()=>!OuroborosTabs61.state.active);
    assert((await p.locator('.magic42-rows').textContent()).includes(expected[i]));
    assert(await p.locator('.magic61-category img').evaluateAll(es=>es.every(i=>i.complete&&i.naturalWidth>0)));
   }
   await p.locator('#magic61-effects-filter').selectOption('TIMED');assert(!(await p.locator('.magic42-rows').textContent()).includes('Resist Frost'));
   await p.locator('[data-magic-category="0"]').click();await p.waitForFunction(()=>!OuroborosTabs61.state.active);
   await p.locator('.magic42-row').filter({hasText:'Flames'}).click({button:'right'});assert.deepEqual(await p.evaluate(()=>OuroborosMagic61.state.lastEquip),{name:'Flames',slot:'left'});
   await p.locator('#magic42-favourite').click();await p.locator('#magic61-favourites').check();assert.equal(await p.locator('.magic42-row').count(),1);await p.locator('#magic61-favourites').uncheck();
   await p.locator('#magic42-search').fill('Frost');assert.equal(await p.locator('.magic42-row').count(),1);await p.locator('[data-magic-category="2"]').click();assert.equal(await p.locator('#magic42-search').inputValue(),'');
   await p.locator('[data-magic-category="7"]').click();await p.locator('[aria-label="Next Magic category"]').click();assert.equal(await p.evaluate(()=>OuroborosMagic61.state.category),0);
   await p.waitForFunction(()=>!OuroborosTabs61.state.active);await p.locator('#screen').screenshot({path:path.join(out,material+'-magic.png')});
   for(const label of ['Inventory','Dialogue','HUD','Pause / journal','Quest emblems','Loading','Messages','Main menu'])await p.locator('#screenNav').getByRole('button',{name:label,exact:true}).click();
   await p.locator('[data-main="new"]').hover();assert.equal(await p.locator('#mainCaption60').textContent(),'The road ahead calls to you');assert.equal(await p.locator('#mainTextSet60 option').count(),6);
   const oldMain=await p.locator('.main-actions button').evaluateAll(es=>es.map(e=>[getComputedStyle(e).left,getComputedStyle(e).top]));assert.deepEqual(oldMain,[['124px','382px'],['124px','436px'],['124px','490px'],['124px','544px']]);
   await p.locator('[data-screen="inventory"]').click();await p.getByRole('button',{name:'Replay fog reveal',exact:true}).click();assert(await p.locator('#fog61').isVisible());await p.waitForFunction(()=>!OuroborosTabs61.state.active);assert(!(await p.locator('#fog61').isVisible()));
   await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#inventoryTabs').getByRole('button',{name:'MAP',exact:true}).click();assert.equal(await p.evaluate(()=>OuroborosTabs61.state.active),false);
   assert.deepEqual(errors,[]);report.checks.push({material,first_scene:'inventory',four_resolutions:true,top_edge_tabs:true,single_eight_category_row:true,fog_replay_and_settle:true,reduced_motion:true,native_equip_simulation:true,existing_panel_geometry_unchanged:!!original,main_menu_and_six_poetry_options_retained:true,all_eight_scenes:true,errors});await p.close();
  }
 }finally{await browser.close()}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: Fix61 painted tabs, single Magic category row, fog transitions, controls and preserved menu layout.');
})().catch(e=>{console.error(e);process.exitCode=1});
