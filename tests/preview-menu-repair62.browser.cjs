const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,chrome,out]=process.argv.slice(2);
const tabs=p=>p.locator('#inventoryTabs>button');
const geometry=p=>p.evaluate(()=>[...document.querySelectorAll('#inventoryTabs>button,.magic61-category')].map(b=>{
 const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100);
}));
// Chromium quantizes transformed layout to 1/64 CSS px, then applies viewport
// scaling. This tolerance is below a tenth of one physical screen pixel.
const unchanged=(actual,expected,message)=>{assert.equal(actual.length,expected.length);actual.forEach((r,i)=>r.forEach((v,j)=>assert(Math.abs(v-expected[i][j])<=.06,message+': '+JSON.stringify({actual,expected}))));};
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files']});
 const report={source_fix:62,skyrim_executed:false,materials:[]};
 try{for(const material of ['Silver','Crimson']){
  const p=await browser.newPage({viewport:{width:1600,height:1200},reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix62_PC_Preview.html`));await p.waitForFunction(()=>window.__previewDelivery?.ready);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>showScene('inventory'));
  await tabs(p).nth(1).click();
  for(const viewport of [{width:1280,height:800},{width:1920,height:1280},{width:2560,height:1440},{width:3440,height:1440}]){
   await p.setViewportSize(viewport);await p.evaluate(()=>OuroborosMagic61.selectCategory(0));const stable=await geometry(p);
   for(let i=0;i<4;i++){await tabs(p).nth(i).hover();unchanged(await geometry(p),stable,'Hover must not reflow either tab row');}
   for(let i=0;i<8;i++){
    await p.locator('.magic61-category').nth(i).hover();unchanged(await geometry(p),stable,'Category hover');
    await p.locator('.magic61-category').nth(i).click();unchanged(await geometry(p),stable,'Category selection must not move adjacent buttons');
    assert.equal(await p.locator('.magic61-category.active').getAttribute('data-magic-category'),String(i));
   }
   const top=(await geometry(p)).slice(0,4);
   for(const i of [0,2,3,1]){await tabs(p).nth(i).click();unchanged((await geometry(p)).slice(0,4),top,'Main-tab selection must keep all hit boxes fixed');}
   assert(await p.locator('.category-fill62').evaluateAll(es=>es.length===8&&es.every(n=>getComputedStyle(n).backgroundImage.includes('url(')&&+getComputedStyle(n).opacity>=.7)));
   assert(await p.locator('.magic61-category>span').evaluateAll(es=>es.every(n=>getComputedStyle(n).maskImage==='none'&&getComputedStyle(n).fontSize==='20px')));
   assert(await p.locator('.motion62.active>.tab-icon61,.motion62.active>.category-icon62').evaluateAll(es=>es.length===2&&es.every(n=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(n).transform).a-1.20)<.001)));
  }
  await p.setViewportSize({width:1600,height:1200});await p.evaluate(()=>OuroborosMagic61.selectCategory(0));
  await p.emulateMedia({reducedMotion:'no-preference'});
  const water=await p.evaluate(()=>{
   const buttons=[...document.querySelectorAll('#inventoryTabs>button,.magic61-category')];
   return buttons.map(b=>({active:b.classList.contains('active'),animations:b.querySelector('.tab-water62').getAnimations({subtree:true}).filter(a=>a.playState==='running').length}));
  });assert(water.filter(b=>b.active).every(b=>b.animations===5));assert(water.filter(b=>!b.active).every(b=>b.animations===0));
  const waterPose=async ms=>p.evaluate(ms=>{const n=document.querySelector('.magic61-category.active .ripple62');const a=n.getAnimations()[0];a.pause();a.currentTime=ms;return {opacity:getComputedStyle(n).opacity,transform:getComputedStyle(n).transform}},ms);
  const poseA=await waterPose(400),poseB=await waterPose(2400);assert.notDeepEqual(poseA,poseB,'Selected ripple must visibly change, not merely own an animation name');
  await p.locator('#screen').screenshot({path:path.join(out,`${material}-selected-tabs.png`)});
  // Direct category calls cover the controller/API path that missed capture.
  await p.clock.install({time:new Date('2030-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2030-01-01T00:00:01Z'));
  const stable=await geometry(p);await p.evaluate(()=>OuroborosMagic61.selectCategory(1));
  assert(await p.evaluate(()=>OuroborosMorph62.state.oldPageText.includes('Flames')&&OuroborosMorph62.state.outgoingCoverage===0));
  assert.equal(await p.locator('.menu-morph62-outgoing').count(),1);
  const masks=await p.locator('#menu-morph62-in feFlood').evaluateAll(es=>es.map(e=>+e.getAttribute('width')));assert(masks[0]>688,'Top row and shoulders stay fixed; lower schools belong to the morph');
  await p.clock.runFor(500);unchanged(await geometry(p),stable,'Fog cannot move tab rows');
  assert(await p.evaluate(()=>OuroborosMorph62.state.active&&OuroborosMorph62.state.outgoingCoverage<.4&&OuroborosMorph62.state.incomingCoverage<.4));
  await p.screenshot({path:path.join(out,`${material}-mid-morph.png`),fullPage:false});
  await p.clock.runFor(1100);assert.equal(await p.locator('.menu-morph62-outgoing').count(),0);assert.equal(await p.evaluate(()=>invCanvas.style.filter),'');
  // Immediate opening and rapid retarget never replace a visible source with
  // a hidden destination; there is only one retained outgoing page.
  await p.evaluate(()=>{showScene('main');showScene('inventory')});assert.equal(await p.evaluate(()=>OuroborosMorph62.state.incomingCoverage),.82);
  await p.clock.runFor(100);await p.evaluate(()=>OuroborosMagic61.selectCategory(2));
  await p.evaluate(()=>{for(const c of [4,6,7,0])OuroborosMagic61.selectCategory(c)});
  assert.equal(await p.locator('.menu-morph62-outgoing').count(),1);assert(await p.evaluate(()=>OuroborosMorph62.state.outgoingCoverage<.4));
  await p.clock.runFor(2100);assert.equal(await p.locator('.menu-morph62-outgoing').count(),0);
  // The actual Load panel must never send navigation back to the old row.
  await p.emulateMedia({reducedMotion:'reduce'});await p.evaluate(()=>showScene('main'));
  for(const viewport of [{width:1280,height:800},{width:1920,height:1080},{width:2560,height:1440},{width:3440,height:1440}]){
   await p.setViewportSize(viewport);await p.locator('[data-main="load"]').click();
   assert.deepEqual(await p.locator('.main-actions button').evaluateAll(bs=>bs.map(b=>[getComputedStyle(b).left,getComputedStyle(b).top])),[['124px','382px'],['124px','436px'],['124px','490px'],['124px','544px']]);
   assert(await p.evaluate(()=>{const panel=mainLoad.getBoundingClientRect(),screen=document.getElementById('screen').getBoundingClientRect(),m=new DOMMatrixReadOnly(getComputedStyle(mainLoad).transform);return m.a===m.d&&panel.right<screen.right&&panel.bottom<screen.bottom&&[...document.querySelectorAll('.main-actions button')].every(b=>b.getBoundingClientRect().right<panel.left)&&[...mainLoad.querySelectorAll('.keyline button')].every(b=>{const r=b.getBoundingClientRect();return r.left>panel.left&&r.right<panel.right&&r.top>panel.top&&r.bottom<panel.bottom})}));
   await p.locator('#loadBack').click();
  }
  await p.setViewportSize({width:1600,height:1200});await p.locator('[data-main="load"]').click();await p.locator('#screen').screenshot({path:path.join(out,`${material}-load.png`)});
  assert.deepEqual(errors,[]);report.materials.push({material,four_resolutions:true,no_hover_or_selection_reflow:true,selected_popout:1.20,only_two_selected_pools_animate:true,category_fill:true,fixed_top_navigation_during_morph:true,controller_capture:true,visible_opening_mist:true,rapid_retarget:true,vertical_load_layout:true,proportions_and_prompts_safe:true,errors});await p.close();
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS: stable tabs, visible selection/pop-out, selected water/mist, category fills, continuous fog and vertical Load in both skins at four resolutions.');
})().catch(e=>{console.error(e);process.exitCode=1});
