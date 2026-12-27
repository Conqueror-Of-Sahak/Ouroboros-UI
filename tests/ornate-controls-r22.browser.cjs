const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.OUROBOROS_QA_OUTPUT||'r22-qa');
const round=n=>Math.round(n*100)/100;
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={revision:'R22',browser:await browser.version(),skyrim_executed:false,editions:[]};
 try{for(const edition of ['Ultra_Silver','Silver','Crimson']){
  console.log('Checking',edition);
  const p=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
  await p.goto(pathToFileURL(path.join(root,'PC-Preview',`Ouroboros_${edition}_Fix62_PC_Preview.html`)).href);
  await p.waitForFunction(()=>window.__previewDelivery?.ready&&current==='main'&&OuroborosTitle17.state.loaded&&window.OuroborosSunlightR14);
  await p.evaluate(()=>OuroborosSunlightR14.pause());
  const poses=[];
  for(const t of [0,6000,12000,20000,24000,30000]){
   poses.push(await p.evaluate(t=>{OuroborosTitle17.seek(t);return{time:t,y:OuroborosTitle17.state.y,scale:OuroborosTitle17.state.scale,prompt:!titlePrompt17.hidden,fog:OuroborosTitleCues.pose(t).fog}},t));
  }
  assert(poses.every(x=>x.y===360&&x.scale===1));assert.equal(poses[2].fog,.5);assert.equal(poses[4].fog,1);assert(poses.every(x=>x.prompt===(x.time>=24000)));
  await p.keyboard.press('Enter');await p.waitForFunction(()=>OuroborosTitle17.state.phase==='menu');
  assert(await p.locator('#titleMainLogo20').isVisible());assert(!(await p.locator('#titlePivot17').isVisible()));
  await p.emulateMedia({reducedMotion:'reduce'});
  const geometry=selector=>p.locator(selector).evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height].map(n=>Math.round(n*100)/100)}));
  const stable=(a,b)=>{assert.equal(a.length,b.length);a.forEach((r,i)=>r.forEach((v,j)=>assert(Math.abs(v-b[i][j])<=.06,JSON.stringify({actual:a,expected:b}))));};
  const allMain='.main-actions button,.main-actions button>img,.main-actions button>canvas,#mainCaption60,#titleMainLogo20';
  for(const viewport of [{width:1280,height:800},{width:1920,height:1080},{width:2560,height:1440},{width:3440,height:1440}]){
   await p.setViewportSize(viewport);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const base=await geometry(allMain);
   for(const key of ['continue','new','load','quit']){
    await p.locator(`[data-main="${key}"]`).dispatchEvent('pointerenter');await p.locator(`[data-main="${key}"]`).focus();
    stable(await geometry(allMain),base);
    assert.equal(await p.locator(`[data-main="${key}"]`).evaluate(e=>getComputedStyle(e).outlineStyle),'none');
    assert.equal(await p.locator(`[data-main="${key}"]>.selection48-border`).count(),0);
    assert((await p.locator(`[data-main="${key}"] canvas`).count())===1);
   }
  }
  await p.setViewportSize({width:1280,height:900});
  // Every SVG crop uses one scale on both axes; no stretched corner carving.
  const checkPieces=async()=>{const pieces=await p.locator('#screen .selection48-border svg[data-fit52="piece"]').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().width>0).map(e=>{const b=e.viewBox.baseVal;return[e.width.baseVal.value/b.width,e.height.baseVal.value/b.height]}));assert(pieces.length>=8);assert(pieces.every(([x,y])=>Math.abs(x-y)<.00001));};
  await p.evaluate(()=>showScene('pause'));await p.waitForTimeout(100);
  const pauseFrame='.pause-shell,.pause-footer44,.pause-frame44,.fix36-scroll-shell,#pauseTabs>button';const pauseBase=await geometry(pauseFrame);
  for(const tab of ['journal','general_stats','system']){
   await p.locator(`#pauseTabs [data-engraved="${tab}"]`).evaluate(e=>e.click());await p.waitForTimeout(50);stable(await geometry(pauseFrame),pauseBase);
  }
  await p.locator('#pauseTabs [data-engraved="journal"]').evaluate(e=>e.click());await p.waitForTimeout(80);
  assert.equal(await p.locator('.pause-shell>.joined-frame22 [data-joined-corner22]').count(),4);
  assert.equal(await p.locator('.fix36-scroll-shell>.fit52-layer [data-joined-corner22]').count(),4);
  assert.equal(await p.locator('.pause-shell [data-footer-return22]').count(),2);
  assert.equal(await p.locator('.scroll-up,.scroll-down').count(),0);
  for(const tab of ['journal','general_stats','system']){
   const n=p.locator(`#pauseTabs [data-engraved="${tab}"]`),base=await geometry('#pauseTabs button,#pauseTabs img,#pauseTabs .selection48-border');
   await n.hover();stable(await geometry('#pauseTabs button,#pauseTabs img,#pauseTabs .selection48-border'),base);
   assert.equal(await n.locator('.engraved-normal').evaluate(e=>getComputedStyle(e).visibility),'visible');
   assert.equal(await n.locator('.engraved-pressed').evaluate(e=>getComputedStyle(e).display),'none');
   await checkPieces();
  }
  const scroll=await p.locator('#pauseSide').evaluate(e=>({max:e.scrollHeight-e.clientHeight,start:e.scrollTop}));assert(scroll.max>0);
  await p.locator('.scroll-thumb').focus();await p.keyboard.press('End');assert((await p.locator('#pauseSide').evaluate(e=>e.scrollTop))>0);
  await p.keyboard.press('Home');assert.equal(await p.locator('#pauseSide').evaluate(e=>e.scrollTop),0);
  const box=await p.locator('#pauseSide').boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.wheel(0,300);await p.waitForFunction(()=>document.getElementById("pauseSide").scrollTop>0);assert((await p.locator('#pauseSide').evaluate(e=>e.scrollTop))>0);
  await p.evaluate(()=>showScene('messages'));await p.waitForFunction(()=>document.querySelectorAll('.sample-message>.joined-frame22 [data-joined-corner22]').length===4);assert.equal(await p.locator('.sample-message>.joined-frame22 [data-joined-corner22]').count(),4);
  await p.evaluate(()=>showScene('dialogue'));await p.waitForFunction(()=>document.querySelectorAll('#scene-dialogue .choices>.joined-frame22 [data-joined-corner22]').length===4);assert.equal(await p.locator('#scene-dialogue .choices>.joined-frame22 [data-joined-corner22]').count(),4);
  await p.evaluate(()=>showScene('inventory'));await p.waitForTimeout(80);await p.locator('#inventoryTabs button').nth(1).evaluate(e=>e.click());await p.waitForTimeout(100);
  const tabs='#inventoryTabs>button,#inventoryTabs .tab-icon61,.magic61-category,.category-icon62';const tabBase=await geometry(tabs);
  for(let i=0;i<8;++i){await p.locator('.magic61-category').nth(i).evaluate(e=>e.click());await p.waitForTimeout(40);stable(await geometry(tabs),tabBase);assert.equal(await p.locator('.magic61-category.active').getAttribute('data-magic-category'),String(i));}
  await checkPieces();
  assert.equal(await p.locator('.magic61-category.active>.selection48-border').count(),0);
  assert.equal(await p.locator('.magic61-category.active .category-plate62>.ornate-border22').count(),1);
  assert((await p.locator('.magic42-frame [data-joined-corner22]').count())>=8);
  assert.equal(await p.locator('.review-inner-arch-r7,.magic42-preview-returns,.inner-returns20').count(),0);
  const materials=await p.evaluate(()=>({source:asset('ouroboros_controls_r22.png'),title:OuroborosTitleMetal19[location.pathname.includes('Ultra_Silver')?'Ultra_Silver':location.pathname.includes('Silver')?'Silver':'Crimson'].svg}));
  assert(materials.source);assert(!materials.title.includes('<pattern'));assert(materials.title.includes('<linearGradient'));
  assert.deepEqual(errors,[]);assert(!requests.some(s=>/scroll_(up|down)/.test(s)));
  report.editions.push({edition,title_fixed:true,title_reveal_ms:24000,poses,menu_logo_persistent:true,four_main_resolutions:true,main_art_caption_bounds_fixed:true,fresh_control_carving:true,one_frame_owner:true,inventory_and_magic_arch_overlays_removed:true,uniform_source_crops:true,no_pressed_art_swap:true,continuous_title_metal:true,pause_tabs_and_frames_fixed:true,magic_all_eight_categories_fixed:true,pause_outer_inner_and_footer_arches:true,message_and_dialogue_arches:true,scroll_wheel_and_keyboard:true,scrollbar_arrow_elements:0,scrollbar_arrow_requests:0,errors});
  await p.close();console.log('Passed',edition);
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log('All R22 browser checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
