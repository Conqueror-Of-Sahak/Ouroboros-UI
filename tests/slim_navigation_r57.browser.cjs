/* Exercise the actual page at the user's screenshot size, plus 720p, 1440p and 4K.
   node tests/slim_navigation_r57.browser.cjs CHROME PROOF_DIR */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const [exe,proof]=process.argv.slice(2);fs.mkdirSync(proof,{recursive:true});
const source=path.resolve(__dirname,'../PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html');
const idle=(p,i)=>p.waitForFunction(i=>OuroborosUnified44.activeIndex()===i&&!OuroborosMorph62.state.active,i);
async function boxes(p){
 return p.evaluate(()=>{
  const rect=n=>n.getBoundingClientRect();
  const game=rect(document.querySelector('#screen')),footer=rect(document.querySelector('#referenceControls34')),buttons=[...document.querySelectorAll('#referenceControls34>[data-action]')];
  const nav=document.querySelector('#unifiedNav44'),dots=[...nav.querySelectorAll('[role=tab]')].map(rect);
  const titles=[...nav.querySelectorAll('.shoulder44 span,.shoulder44 kbd,.menu-title45,.active-emblem47')].map(rect).sort((a,b)=>a.x-b.x);
  return {game:[game.width,game.height],bottom:footer.bottom,viewport:innerHeight,visible:game.height>100&&footer.top>=game.top-.5&&footer.bottom<=game.bottom+.5,
     fits:buttons.every((n,i)=>{const r=rect(n),prev=i&&rect(buttons[i-1]);return r.width>0&&r.left>=game.left&&r.right<=game.right&&(!prev||r.left+.5>=prev.right)}),
     nav:titles.every((r,i)=>!i||r.x+.5>=titles[i-1].right),dots:dots.length,indicator:dots.filter((r,i)=>nav.querySelectorAll('[role=tab]')[i].getAttribute('aria-selected')==='true').length,
     actionSize:Math.min(...buttons.map(n=>parseFloat(getComputedStyle(n.querySelector(".key34+span")).fontSize))),labels:buttons.map(n=>n.dataset.action),font:getComputedStyle(nav.querySelector('.menu-title45')).fontFamily};
 });
}
(async()=>{const browser=await chromium.launch({executablePath:path.resolve(exe),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 const p=await browser.newPage({viewport:{width:1203,height:655},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(source).href+'?scene=inventory');await idle(p,0);await p.evaluate(()=>document.fonts.ready);
 await p.selectOption('#promptMode','keyboard');
 for(const size of [[1203,655],[1280,720],[2560,1440],[3840,2160]]){
  await p.setViewportSize({width:size[0],height:size[1]});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const view=await boxes(p);assert(view.visible&&view.fits&&view.nav&&view.dots===7&&view.indicator===1&&view.font.includes('Ironbound'),JSON.stringify(view));
  assert.equal(view.actionSize,24);assert.equal(view.labels.length,9);console.log(size,view.game,view.bottom,'nine prompts, seven dots and every label fit');
 }
 await p.setViewportSize({width:1203,height:655});assert(await p.locator('#screenNav').isVisible());assert(await p.locator('#reviewEditionR7').isVisible());
 assert.equal(await p.evaluate(()=>!!document.fullscreenElement),false);
 await idle(p,0);
 // Real pointer clicks on the controls and actual keyboard input, including asynchronous commit focus.
 const nav=p.locator('#unifiedNav44');await nav.locator('.next').click();await idle(p,1);assert.equal((await boxes(p)).labels.length,7);
 await nav.locator('[role=tab]').nth(1).focus();await p.keyboard.press('ArrowLeft');await idle(p,0);
 assert(await nav.locator('[role=tab]').first().evaluate(e=>e===document.activeElement));
 await p.keyboard.press('End');await idle(p,6);await p.keyboard.press('Home');await idle(p,0);
 await p.keyboard.press('Numpad8');await idle(p,1);await p.keyboard.press('Numpad5');await idle(p,0);
 await p.selectOption('#promptMode','gamepad');
 // Feed a standard controller through the actual frame polling path.
 await p.evaluate(()=>{
  window.samplePad57={connected:true,mapping:'standard',index:0,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[samplePad57]});
 });
 const press=async(button,index)=>{
  await p.evaluate(n=>{samplePad57.buttons[n]={pressed:true,value:1};},button);await idle(p,index);
  await p.evaluate(n=>{samplePad57.buttons[n]={pressed:false,value:0};},button);await p.waitForTimeout(100);
  assert.equal(await p.evaluate(()=>OuroborosUnified44.activeIndex()),index);
 };
 await press(5,1);await press(4,0);
 assert.equal(await nav.locator('.prev kbd').innerText(),'LB');
 assert.equal(await p.locator('#referenceControls34[data-device="gamepad"] .gesture57').count(),2);
 await p.selectOption('#promptMode','keyboard');await p.locator('.menu-title45').evaluate(n=>n.blur());
 await p.screenshot({path:path.join(proof,'inventory-1203x655.png')});
 assert.deepEqual(errors,[]);console.log('Real pointer, arrow/Home/End, configured numpad shortcuts, preview tools and standard-pad shoulder polling passed.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
