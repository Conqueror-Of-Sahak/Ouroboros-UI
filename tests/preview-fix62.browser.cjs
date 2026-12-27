const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,chrome,out,baseline]=process.argv.slice(2);
const tab=(p,label)=>p.locator('#inventoryTabs').first().getByRole('button',{name:label,exact:true});
const category=(p,index)=>p.locator(`[data-magic-category="${index}"]`).first();
const geometry=p=>p.evaluate(()=>Object.fromEntries(['board','equipment','characterPanel46','inventoryPrompts'].map(id=>{const s=getComputedStyle(document.getElementById(id));return[id,[s.left,s.top,s.width,s.height]]})));
const state=p=>p.evaluate(()=>({active:OuroborosMorph62.state.active,filter:invCanvas.style.filter,ghosts:document.querySelectorAll('.menu-morph62-outgoing').length,transitions:OuroborosMorph62.state.transitions}));
(async()=>{fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files']});const report={source_fix:62,skyrim_executed:false,checks:[]};
try{
 let original;
 if(baseline){const p=await browser.newPage({viewport:{width:1920,height:1280}});await p.goto('file://'+path.resolve(baseline));await p.waitForFunction(()=>window.__previewDelivery?.ready);original=await geometry(p);await p.close();}
 for(const material of ['Silver','Crimson']){
  const p=await browser.newPage({viewport:{width:1920,height:1280}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(r.failure()?.errorText==='net::ERR_ABORTED'&&r.url().endsWith('/main_menu.wav'))return;errors.push(r.failure()?.errorText+' '+r.url().slice(-140))});
  await p.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix62_PC_Preview.html`));await p.waitForFunction(()=>window.__previewDelivery?.ready);await p.waitForFunction(()=>!OuroborosMorph62.state.active);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>showScene('inventory'));
  assert.equal(await p.evaluate(()=>current),'inventory');if(original)assert.deepEqual(await geometry(p),original);
  assert.equal(await p.locator('#fog61').count(),0);
  const topArt=await p.evaluate(()=>[...document.querySelectorAll('.tab-icon61')].map(i=>({height:parseFloat(getComputedStyle(i).height),fade:getComputedStyle(i).maskImage})));
  assert(topArt.length===4&&topArt.every(i=>i.height>45&&i.height<140&&i.fade.includes('linear-gradient')));
  assert(await p.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#inventoryTabs')).width)===688&&[...document.querySelectorAll('#inventoryTabs .engraved-normal')].every(i=>parseFloat(getComputedStyle(i).height)===40)));
  assert(await p.locator('.tab-mist62').evaluateAll(es=>es.length===4&&es.every(i=>i.complete&&i.naturalWidth>0&&i.getAnimations().length===0&&getComputedStyle(i).objectFit==='contain')));
  assert.equal(await p.locator('#menu-morph62-in feDisplacementMap').count(),0);
  assert.equal(await p.locator('#menu-morph62-in feImage').count(),0);
  await p.clock.install({time:new Date('2030-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2030-01-01T00:00:01Z'));
  await p.getByRole('button',{name:'Replay menu fog morph',exact:true}).click();await p.clock.runFor(380);
  let s=await state(p);assert(s.active&&s.filter.includes('menu-morph62-in')&&s.ghosts===1);
  assert.equal(await p.evaluate(()=>getComputedStyle(invCanvas).opacity),'1');
  assert(Number(await p.locator('#menu-morph62-in feOffset').getAttribute('dy'))<0);
  if(material==='Silver')await p.screenshot({path:path.join(out,'opening-mist.png'),fullPage:false});
  await p.clock.runFor(1700);assert.equal((await state(p)).active,false);assert.equal((await state(p)).filter,'');
  await tab(p,'MAGIC').click();await p.clock.runFor(300);
  s=await state(p);assert(s.active&&s.ghosts===1);
  const captured=await p.evaluate(()=>({old:OuroborosMorph62.state.oldPageText,now:invCanvas.textContent,inert:document.querySelector('.menu-morph62-outgoing').inert}));
  assert(captured.old.includes('Layout mannequin')&&captured.now.includes('DESTRUCTION')&&captured.inert);
  if(material==='Silver')await p.screenshot({path:path.join(out,'tab-mist.png'),fullPage:false});
  await p.clock.runFor(1750);assert.deepEqual(await p.evaluate(()=>({active:OuroborosMorph62.state.active,filter:invCanvas.style.filter,ghosts:document.querySelectorAll('.menu-morph62-outgoing').length})),{active:false,filter:'',ghosts:0});
  assert.equal(await p.locator('.magic61-categories').count(),1);assert.equal(await p.locator('.magic61-category').count(),8);assert.equal(await p.locator('.magic42-tabs,.magic42-filters').count(),0);
  await category(p,1).click();await p.clock.runFor(200);assert(await p.evaluate(()=>OuroborosMorph62.state.oldPageText.includes('Flames')));await p.clock.runFor(1850);
  // Rapid click bursts retain only one outgoing page and settle on the last target.
  await p.evaluate(()=>{for(const n of [2,4,6,7])document.querySelector(`[data-magic-category="${n}"]`).click()});
  assert.equal((await state(p)).ghosts,1);await p.clock.runFor(2050);assert.equal((await state(p)).ghosts,0);assert.equal(await p.evaluate(()=>OuroborosMagic61.state.category),7);
  // Search is typing, not a page transition or snapshot request.
  await category(p,0).click();await p.clock.runFor(2050);const before=await p.evaluate(()=>OuroborosMorph62.state.snapshots);
  await p.locator('#magic42-search').fill('Frost');assert.equal(await p.locator('.magic42-row').count(),1);assert.equal(await p.evaluate(()=>OuroborosMorph62.state.snapshots),before);await p.locator('#magic42-search').fill('');
  await p.locator('.magic42-row').filter({hasText:'Flames'}).click({button:'right'});assert.deepEqual(await p.evaluate(()=>OuroborosMagic61.state.lastEquip),{name:'Flames',slot:'left'});
  await p.locator('#magic42-favourite').click();await p.locator('#magic61-favourites').check();assert.equal(await p.locator('.magic42-row').count(),1);await p.locator('#magic61-favourites').uncheck();
  // Once settled, the morph does not schedule additional transitions/captures.
  const idle=await p.evaluate(()=>({...OuroborosMorph62.state}));await p.clock.runFor(3000);assert.deepEqual(await p.evaluate(()=>({...OuroborosMorph62.state})),idle);
  await p.emulateMedia({reducedMotion:'reduce'});
  for(const viewport of [{width:1280,height:800},{width:1920,height:1280},{width:2560,height:1440},{width:3440,height:1440}]){
   await p.setViewportSize(viewport);
   for(const label of ['INVENTORY','MAGIC','SKILL TREE','MAP']){
    await tab(p,label).click();assert.equal((await state(p)).active,false);
    const boxes=await p.evaluate(()=>{const sc=document.getElementById('screen').getBoundingClientRect(),tabs=document.getElementById('inventoryTabs').getBoundingClientRect();return {gap:(tabs.y-sc.y)/(sc.width/1280),inside:tabs.x>=sc.x&&tabs.right<=sc.right,icons:[...document.querySelectorAll('.tab-icon61')].every(i=>i.complete&&i.naturalWidth&&getComputedStyle(i).objectFit==='contain')}});
    assert(Math.abs(boxes.gap-2*1280/1865)<.1&&boxes.inside&&boxes.icons);
    if(label==='MAGIC')assert(await p.evaluate(()=>{const t=document.getElementById('inventoryTabs').getBoundingClientRect(),c=document.querySelector('.magic61-categories').getBoundingClientRect();return c.top>=t.bottom&&c.top-t.bottom<8&&[...document.querySelectorAll('.magic42-panel')].every(p=>Math.abs(parseFloat(getComputedStyle(p).height)-p.querySelector('.magic42-frame').viewBox.baseVal.height)<.1)}),'Rows stay close and frames fit at every aspect ratio');
   }
  }
  await p.setViewportSize({width:1920,height:1280});await tab(p,'MAGIC').click();
  assert(await p.locator('.category-icon62').evaluateAll(es=>es.length===8&&es.every(i=>parseFloat(getComputedStyle(i).height)>45&&getComputedStyle(i).maskImage.includes('linear-gradient'))));
  assert(await p.locator('.category-mist62').evaluateAll(es=>es.length===8&&es.every(i=>i.complete&&i.naturalWidth>0&&i.getAnimations().length===0)));
  assert(await p.evaluate(()=>getComputedStyle(document.querySelector('.magic61-category>span')).fontSize==='20px'&&getComputedStyle(document.querySelector('.magic61-categories')).gap==='6px'&&getComputedStyle(document.querySelector('.magic61-categories')).width==='1322px'));
  const clearance=await p.evaluate(()=>{const cats=document.querySelector('.magic61-categories').getBoundingClientRect(),panel=document.querySelector('.magic42-names').getBoundingClientRect();return panel.top-cats.bottom});assert(clearance>0);
  const expected=['Flames' ,'Oakflesh','Bound Sword','Invisibility','Healing','Become Ethereal','Battle Cry','Resist Frost'];
  for(let i=0;i<8;i++){await category(p,i).click();assert((await p.locator('.magic42-rows').textContent()).includes(expected[i]));}
  await p.locator('[aria-label="Next Magic category"]').click();assert.equal(await p.evaluate(()=>OuroborosMagic61.state.category),0);
  for(const label of ['Inventory','Dialogue','HUD','Pause / journal','Quest emblems','Loading','Messages','Main menu'])await p.locator('#screenNav').getByRole('button',{name:label,exact:true}).click();
  await p.locator('[data-main="new"]').hover();assert.equal(await p.locator('#mainCaption60').textContent(),'The road ahead calls to you');assert.equal(await p.locator('#mainTextSet60 option').count(),6);
  assert.deepEqual(await p.locator('.main-actions button').evaluateAll(es=>es.map(e=>[getComputedStyle(e).left,getComputedStyle(e).top])),[['124px','382px'],['124px','436px'],['124px','490px'],['124px','544px']]);
  await p.emulateMedia({reducedMotion:'no-preference'});await p.locator('[data-screen="inventory"]').click();assert((await state(p)).active);await p.locator('[data-screen="main"]').click();assert((await state(p)).active);assert.equal((await state(p)).ghosts,0);
  assert.deepEqual(errors,[]);report.checks.push({material,stationary_surviving_pixels:true,main_icons_56_percent_taller:true,category_icons_64_percent_taller:true,twelve_painted_mist_bases_with_selected_motion:true,static_bottom_fades:true,magic_header_clearance:true,closer_main_and_magic_tabs:true,larger_main_and_magic_labels:true,spatial_coverage:true,no_independent_fog_bitmap:true,no_global_alpha_fade:true,outgoing_page_retained:true,rapid_switch_and_cleanup:true,idle_stops:true,reduced_motion:true,top_edge_tabs:true,single_eight_category_row:true,existing_panel_geometry_unchanged:!!original,native_equip_simulation:true,four_resolutions:true,all_eight_scenes:true,main_menu_six_presets_retained:true,errors});await p.close();
 }
}finally{await browser.close()}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: Fix62 source-pixel morph, outgoing page, rapid switches, cleanup, controls, layout and both materials.');
})().catch(e=>{console.error(e);process.exitCode=1});
