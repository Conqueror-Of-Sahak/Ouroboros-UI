const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});fs.mkdirSync(out,{recursive:true});
 const report={skyrim_executed:false,materials:{}};
 try{for(const material of ['Silver','Crimson']){
  const page=await browser.newPage(),errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url().slice(0,200)));
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  await page.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`));await page.waitForFunction(()=>window.__previewStartup?.ready);await page.evaluate(()=>document.fonts.ready);
  for(const viewport of [{width:1280,height:800},{width:1600,height:1100},{width:2560,height:1440}]){
   await page.setViewportSize(viewport);await page.evaluate(()=>showScene('main'));
   const main=await page.locator('.main-actions button').evaluateAll(bs=>bs.map(b=>{const s=getComputedStyle(b);return {w:parseFloat(s.width),h:parseFloat(s.height),x:parseFloat(s.left),y:parseFloat(s.top),transform:s.transform};}));
   assert(main.every(b=>Math.abs(b.w-253.44*.65)<.02&&Math.abs(b.h-55.04*.65)<.02));
   for(let i=0;i<4;i++){assert(Math.abs(main[i].x-124)<.1);assert(Math.abs(main[i].y-(382+54*i))<.1);assert.equal(main[i].transform,'none');}
   await page.locator('[data-main="load"]').click();assert(await page.locator('#mainLoad').isVisible());
   const prompts=await page.locator('#mainLoad').evaluate(n=>{const r=n.getBoundingClientRect(),s=r.width/n.clientWidth;return [...n.querySelectorAll('.keyline button')].map(b=>{const a=b.getBoundingClientRect();return {left:(a.left-r.left)/s,right:(r.right-a.right)/s,bottom:(r.bottom-a.bottom)/s,top:(a.top-r.top)/s};})});
   assert(prompts.every(p=>p.left>29&&p.right>29&&p.bottom>12));
   assert.equal(await page.locator('.save-shot').evaluate(n=>getComputedStyle(n,'::before').display),'none');
   await page.locator('#loadBack').click();
   await page.evaluate(()=>showScene('pause'));
   for(const name of ['JOURNAL','GENERAL STATS','SYSTEM']){
    await page.locator('#pauseTabs').getByRole('button',{name,exact:true}).click();
    if(name==='JOURNAL'){
     const g=await page.evaluate(()=>{const n=document.querySelector('.pause-content'),s=document.querySelector('#pauseSide button');return {columns:getComputedStyle(n).gridTemplateColumns,font:parseFloat(getComputedStyle(s).fontSize),book:document.querySelectorAll('.book59 image').length};});
     assert(g.columns.startsWith('360px'));assert(Math.abs(g.font-18*1.4*.85)<.001);assert(g.book>=9);
     const overlap=await page.locator('#pauseSide .quest-row42[data-tracked=true]').evaluateAll(rows=>rows.some(row=>{const m=row.querySelector('.tracked-knot42').getBoundingClientRect();return [...row.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).some(n=>{const r=document.createRange();r.selectNodeContents(n);return [...r.getClientRects()].some(b=>b.right>=m.left);});}));assert.equal(overlap,false);
     await page.locator('.fix36-scrollbar .scroll-thumb').press('End');assert(await page.locator('#pauseSide').evaluate(n=>n.scrollTop>0));await page.locator('.fix36-scrollbar .scroll-thumb').press('Home');
    }
    const footer=await page.evaluate(()=>{const a=document.querySelector('.pause-footer44').getBoundingClientRect(),b=document.querySelector('.pause-foot').getBoundingClientRect(),c=document.querySelector('.pause-shell').getBoundingClientRect();return {rail:a.bottom,prompt:b.top,bottom:b.bottom,frame:c.bottom};});
    assert(footer.rail<footer.prompt&&footer.bottom<footer.frame-6,JSON.stringify(footer));
   }
   await page.evaluate(()=>{showScene('main');OuroborosLayout59.showMissingContent();});
   for(const long of [false,true]){
    if(long)await page.evaluate(()=>document.getElementById('popupText').textContent='The following content is not present:\n'+Array.from({length:70},(_,i)=>`MissingContent${i}.esp`).join('\n'));
    for(const device of ['keyboard','gamepad']){
     await page.locator('#promptMode').selectOption(device);
     const g=await page.locator('#popup').evaluate(n=>{const screen=document.getElementById('screen').getBoundingClientRect(),r=n.getBoundingClientRect(),text=document.getElementById('popupText').getBoundingClientRect();return {inside:r.top>screen.top&&r.bottom<screen.bottom,buttons:[...n.querySelectorAll('button')].map(b=>{const a=b.getBoundingClientRect();return {left:a.left,right:a.right,top:a.top,bottom:a.bottom,pass:a.left>r.left+20&&a.right<r.right-20&&a.bottom<r.bottom-10&&a.top>=text.bottom+8};})};});
     assert(g.inside&&g.buttons.every(b=>b.pass),JSON.stringify(g));assert(g.buttons[0].right<g.buttons[1].left);
    }
   }
   await page.locator('#popupNo').click();assert.equal(await page.locator('#popup').isVisible(),false);
   await page.evaluate(()=>showScene('loading'));
   const states=[];
   for(const t of [0,1500,3000,4500,6000,9000,12000]){
    await page.evaluate(t=>OuroborosLoading48.setTime(t),t);
    const s=await page.evaluate(()=>{const lake=document.querySelector('.lake48'),screen=document.getElementById('screen').getBoundingClientRect(),r=lake.getBoundingClientRect(),scale=screen.width/1280;return {right:(screen.right-r.right)/scale,bottom:(screen.bottom-r.bottom)/scale,h:r.height/scale,black:getComputedStyle(document.getElementById('scene-loading')).backgroundColor,hand:getComputedStyle(lake.querySelector('.lake48-hand')).transform,trails:[...lake.querySelectorAll('.lake59-trail')].map(n=>{const m=new DOMMatrixReadOnly(getComputedStyle(n).transform);return {dy:m.m42,scale:m.a,alpha:+getComputedStyle(n).opacity,ellipses:n.querySelectorAll('ellipse').length,source:n.querySelector('image').getAttribute('href')===asset('ouroboros_loading_water_v048.png')};})};});
    assert(Math.abs(s.right-16)<.05&&Math.abs(s.bottom-16)<.05&&Math.abs(s.h-168)<.05);assert.equal(s.black,'rgb(0, 0, 0)');assert.equal(s.hand,'none');assert.equal(s.trails.length,3);assert(s.trails.every(t=>t.source&&t.ellipses===0&&t.dy>=0&&t.dy<=42));states.push(s);
   }
   assert(states.some(s=>s.trails.some(t=>t.dy>25&&t.alpha<.3)));assert(states.some(s=>s.trails.some(t=>t.alpha>.4)));
   const tip=await page.locator('.load-caption').evaluate(n=>{const r=n.getBoundingClientRect(),s=r.width/n.clientWidth,body=n.querySelector('.loading-tip-text').getBoundingClientRect();return [...n.querySelectorAll('.loading-prompts59 button')].map(b=>{const a=b.getBoundingClientRect();return {left:(a.left-r.left)/s,right:(r.right-a.right)/s,top:(a.top-r.top)/s,bottom:(r.bottom-a.bottom)/s,bodyClear:a.top>body.bottom};});});assert(tip.every(p=>p.left>=40&&p.right>=40&&p.bottom>=8&&p.bodyClear));
   await page.getByRole('button',{name:'Next loading tip',exact:true}).click();assert.match(await page.locator('#loadingTipText').textContent(),/Nirnroot/);await page.getByRole('button',{name:'Previous loading tip',exact:true}).click();
   checks.push({viewport,main_scale:.65,quest_width:360,quest_font:21.42,quest_font_before:25.2,missing_content_short_long_devices:true,prompt_clearance:true,painted_trails:3,black_fade:true});
  }
  await page.setViewportSize({width:1600,height:1100});await page.locator('#promptMode').selectOption('gamepad');
  for(const scene of ['main','pause','loading','messages','dialogue','inventory','hud']){await page.evaluate(s=>{showScene(s);if(s==='loading')OuroborosLoading48.setTime(1500)},scene);if(scene==='pause')await page.locator('#pauseTabs').getByRole('button',{name:'JOURNAL',exact:true}).click();await page.locator('#screen').screenshot({path:path.join(out,`${material}-${scene}.png`)});}
  await page.evaluate(()=>{showScene('main');document.getElementById('mainLoad').hidden=false;});await page.locator('#screen').screenshot({path:path.join(out,`${material}-saves.png`)});
  await page.evaluate(()=>OuroborosLayout59.showMissingContent());await page.locator('#screen').screenshot({path:path.join(out,`${material}-missing-content.png`)});
  assert.deepEqual(errors,[]);report.materials[material]={checks,errors};await page.close();
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS Fix59: both materials, three sizes, smaller buttons, wider quest list, long dialogs, prompt clearance and painted ripple trails.');
})().catch(e=>{console.error(e);process.exitCode=1});
