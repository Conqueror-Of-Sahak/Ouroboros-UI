// Layout and visibility checks only; cannot execute Skyrim or SKSE.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'));
const [root,exe,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--disable-gpu']});
 const report={skyrim_executed:false,native_windows_compiled:false,materials:{}};
 for(const material of ['Crimson','Silver']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.testAxes46=[0,0,0,0];
   Object.defineProperty(navigator,'getGamepads',{value:()=>[{connected:true,axes:window.testAxes46,buttons:[],mapping:'standard'}]});
  });
  await page.goto(pathToFileURL(path.join(root,`Ouroboros_${material}_Fix42_PC_Preview.html`)).href);
  await page.waitForFunction(()=>window.__previewStartup?.ready);await page.evaluate(()=>document.fonts.ready);
  await page.locator('[data-screen="inventory"]').click();
  const figure=page.locator('#character45');assert(await figure.isVisible());
  await page.waitForFunction(()=>window.OuroborosCharacter46);
  const geometry=await page.evaluate(()=>{const c=document.querySelector('#character45').getBoundingClientRect(),v=document.querySelector('#invCanvas').getBoundingClientRect();return {centre:c.x+c.width/2,canvasCentre:v.x+v.width/2};});
  assert(Math.abs(geometry.centre-geometry.canvasCentre)<1);
  const slots=await page.locator('#equipment .slot42 .square42').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
  assert(slots.length>5);for(const s of slots)assert(Math.abs(s.w-s.h)<1,'equipment stays square');
  for(const viewport of [{width:1280,height:900},{width:1600,height:1100},{width:2300,height:1300}]) {
   await page.setViewportSize(viewport);
   const bounds=await page.evaluate(()=>Object.fromEntries(['characterPanel46','character45','rightStick46','poseButton'].map(id=>{
    const r=document.getElementById(id).getBoundingClientRect();return [id,{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}];
   })));
   const b=bounds.characterPanel46,c=bounds.character45,r=bounds.rightStick46,p=bounds.poseButton;
   assert(r.x>c.right&&p.x>c.right,'controls clear character room');
   assert(r.right<b.right&&r.bottom<b.bottom&&p.y>b.y,'controls inside perimeter');
   assert(p.bottom<r.y&&Math.abs(p.x-r.x)<1,'pose directly above right stick');
  }
  await page.setViewportSize({width:1600,height:1100});
  const manual=await page.locator('#promptMode').inputValue();
  await page.evaluate(()=>{OuroborosCharacter46.reset();window.testAxes46=[0,0,1,0];});
  await page.waitForTimeout(120);
  assert.equal(await page.locator('#promptMode').inputValue(),manual,'physical input cannot switch preview prompt mode');
  await page.evaluate(()=>window.testAxes46=[1,1,0,0]);
  await page.selectOption('#promptMode','gamepad');await page.evaluate(()=>OuroborosCharacter46.reset());
  await page.waitForTimeout(120);
  assert.equal(await page.evaluate(()=>OuroborosCharacter46.view.yaw),0,'left stick does not rotate character');
  await page.evaluate(()=>window.testAxes46=[0,0,.1,.1]);await page.waitForTimeout(120);
  assert.equal(await page.evaluate(()=>OuroborosCharacter46.view.yaw),0,'right-stick dead zone');
  const scroll=await page.evaluate(()=>({x:scrollX,y:scrollY,bag:document.querySelector('.board').scrollTop}));
  await page.evaluate(()=>window.testAxes46=[0,0,1,-1]);
  await page.waitForFunction(()=>OuroborosCharacter46.view.yaw>3&&OuroborosCharacter46.view.pitch>0);
  await page.evaluate(()=>window.testAxes46=[0,0,0,0]);
  assert.deepEqual(await page.evaluate(()=>({x:scrollX,y:scrollY,bag:document.querySelector('.board').scrollTop})),scroll,'right stick does not scroll Inventory');
  await page.locator('#rightStick46').click();assert.equal(await page.evaluate(()=>OuroborosCharacter46.view.yaw),0);
  await page.selectOption('#camera37','current');assert(!await figure.isVisible());
  await page.selectOption('#camera37','player');assert(await figure.isVisible());
  const after=await page.locator('#equipment .slot42 .square42').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));assert.deepEqual(after,slots);
  for(const tab of ['MAGIC','SKILL TREE','MAP']){
   await page.evaluate(tab=>{invTab=tab;renderInvTabs();},tab);assert(!await figure.isVisible(),tab);
   const before=await page.evaluate(()=>({...OuroborosCharacter46.view}));
   await page.evaluate(()=>window.testAxes46=[0,0,1,-1]);await page.waitForTimeout(100);
   assert.deepEqual(await page.evaluate(()=>({...OuroborosCharacter46.view})),before,tab+' blocks character input');
   assert(!await page.locator('#rightStick46').isVisible());
  }
  await page.evaluate(()=>window.testAxes46=[0,0,0,0]);
  await page.evaluate(()=>{invTab='INVENTORY';renderInvTabs();});assert(await figure.isVisible());
  await page.selectOption('#promptMode','gamepad');
  await page.locator('[data-actor="inigo"][role="tab"]').click();
  assert.equal(await page.locator('#promptMode').inputValue(),'gamepad');
  assert.equal(await figure.getAttribute('data-actor'),'inigo');assert.equal(await page.locator('#character45Name').textContent(),'Inigo');
  assert(!await page.locator('#poseButton').isVisible());
  await page.waitForFunction(()=>OuroborosParty43.book.images.get('inigo')?.level===20);
  await page.evaluate(()=>OuroborosParty43.select('player'));assert(await page.locator('#poseButton').isVisible());
  await page.screenshot({path:path.join(path.dirname(out),`character-${material.toLowerCase()}.png`),fullPage:true});
  await page.locator('[data-screen="hud"]').click();
  for(const status of ['Started','Completed'])for(let index=0;index<11;index++){
   await page.evaluate(({status,index})=>OuroborosQuestNotifications46.announce(status,index),{status,index});
   assert(await page.locator('#questNotice46').isVisible());
   assert((await page.locator('#questNotice46 p').textContent()).startsWith(status+': '));
   assert((await page.locator('#questNotice46').evaluate(e=>getComputedStyle(e).fontFamily)).includes('OuroborosPreview'));
   assert(await page.locator('#questNotice46 img').evaluate(async e=>{await e.decode();return e.naturalWidth>0;}));
  }
  await page.screenshot({path:path.join(path.dirname(out),`quest-${material.toLowerCase()}.png`),fullPage:true});
  await page.locator('[data-screen="main"]').click();assert(!await figure.isVisible());
  assert.deepEqual(errors,[]);
  report.materials[material]={visibility:true,centred:true,equipmentSquaresUnchanged:slots.length,followerSwitch:true,portraitDelay:true,controlsClearAtThreeViewports:true,rightStickOnly:true,inventoryDoesNotScroll:true,promptModeManual:true,questNotificationExamples:22,browserErrors:errors};
  await page.close();
 }
 await browser.close();fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
