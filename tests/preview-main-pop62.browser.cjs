const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,chrome,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files']}),report=[];
 try{for(const material of ['Silver','Crimson']){
  const p=await browser.newPage({viewport:{width:1600,height:1200}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix62_PC_Preview.html`));await p.waitForFunction(()=>window.__previewDelivery?.ready);await p.evaluate(()=>{showScene('main');OuroborosMain50.setTime(0)});await p.evaluate(()=>document.fonts.ready);await p.waitForFunction(()=>!OuroborosMorph62.state.active);
  const boxes=()=>p.locator('.main-actions button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height]}));
  const shape=()=>p.locator('[data-main="new"]>.engraved-normal').evaluate(e=>{const m=new DOMMatrixReadOnly(getComputedStyle(e).transform),r=e.getBoundingClientRect();return{scale:m.a,sy:m.d,cx:r.x+r.width/2,cy:r.y+r.height/2}});
  const fixed=await boxes(),start=await shape();await p.locator('[data-main="new"]').hover();await p.waitForTimeout(90);const during=await shape();
  assert(during.scale>1&&during.scale<1.20,'Hover eases through an intermediate size');await p.waitForTimeout(160);const end=await shape();
  assert(Math.abs(end.scale-1.20)<.0001&&end.scale===end.sy);assert(Math.abs(end.cx-start.cx)<.01&&Math.abs(end.cy-start.cy)<.01);assert.deepEqual(await boxes(),fixed);
  await p.locator('#screen').screenshot({path:path.join(out,material+'-main-pop.png')});
  await p.keyboard.press('ArrowDown');await p.waitForTimeout(240);assert.equal(await p.locator('[data-main="load"]>.engraved-normal').evaluate(e=>new DOMMatrixReadOnly(getComputedStyle(e).transform).a),1.20);assert.deepEqual(await boxes(),fixed);
  await p.locator('[data-main="load"]').click();await p.waitForTimeout(240);
  assert(await p.locator('.main-actions button>.engraved-normal').evaluateAll(es=>es.every(e=>new DOMMatrixReadOnly(getComputedStyle(e).transform).a===1)));assert.deepEqual(await boxes(),fixed);
  await p.locator('#loadBack').click();await p.emulateMedia({reducedMotion:'reduce'});
  for(const viewport of [{width:1280,height:800},{width:1920,height:1080},{width:2560,height:1440},{width:3440,height:1440}]){
   await p.setViewportSize(viewport);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const stable=await boxes();
   for(const b of await p.locator('.main-actions button').all()){await b.hover();assert.deepEqual(await boxes(),stable);}
   assert(await p.evaluate(()=>{const c=mainCaption60.getBoundingClientRect();return[...document.querySelectorAll('.main-actions button>img')].every(e=>e.getBoundingClientRect().right<c.left)}));
  }
  assert.deepEqual(errors,[]);report.push({material,eased_hover:true,controller_selection:true,pop_scale:1.20,stationary_hit_boxes:true,centred_uniform_scale:true,load_suppresses_pop:true,four_resolutions:true,caption_clearance:true,errors});await p.close();
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: both skins, smooth main-button pop, fixed native-sized buttons, keyboard focus and Load.');
})().catch(e=>{console.error(e);process.exitCode=1});
