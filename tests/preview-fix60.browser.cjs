const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});fs.mkdirSync(out,{recursive:true});
 const report={source_fix:60,skyrim_executed:false,materials:{}};
 try{for(const material of ['Silver','Crimson']){
  const page=await browser.newPage(),errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`));await page.waitForFunction(()=>window.__previewStartup?.ready);await page.evaluate(()=>document.fonts.ready);
  for(const viewport of [{width:1280,height:800},{width:1600,height:1200},{width:2560,height:1080}]){
   await page.setViewportSize(viewport);await page.evaluate(()=>showScene('main'));
   const data=await page.evaluate(()=>DATA.previewBuild.main_text);
   for(const set of data.sets){
    await page.locator('#mainTextSet60').selectOption(set.id);
    for(const [i,key] of ['continue','new','load','quit'].entries()){
     await page.locator(`[data-main="${key}"]`).hover();
     if(set.id==='off'){assert.equal(await page.locator('#mainCaption60').isVisible(),false);continue;}
     assert.equal(await page.locator('#mainCaption60').textContent(),set.lines[i]);
     const g=await page.locator('#mainCaption60').evaluate((n,i)=>{
      const b=document.querySelectorAll('.main-actions button')[i],r=b.getBoundingClientRect(),t=n.getBoundingClientRect(),s=document.getElementById('screen').getBoundingClientRect(),scale=s.width/1280;
      const range=document.createRange();range.selectNodeContents(n);const ink=range.getBoundingClientRect();
      const image=b.querySelector('.engraved-normal');return {gap:(t.left-r.right)/scale,centres:Math.abs(t.top+t.height/2-r.top-r.height/2)/scale,right:ink.right<s.right-20,top:ink.top>=s.top,bottom:ink.bottom<s.bottom,button:[b.offsetWidth,b.offsetHeight],font:parseFloat(getComputedStyle(n).fontSize),imageFit:getComputedStyle(image).objectFit,glow:+getComputedStyle(b.querySelector('.engraved-glow')).opacity};
     },i);
     assert(g.gap>=28&&g.centres<8&&g.right&&g.top&&g.bottom,JSON.stringify(g));assert.equal(g.font,18);assert.equal(g.imageFit,'contain');
    }
   }
   await page.locator('#mainTextSet60').selectOption('journey');await page.locator('[data-main="quit"]').hover();
   await page.keyboard.press('ArrowDown');assert.equal(await page.locator('#mainCaption60').textContent(),'Continue your journey');
   await page.locator('[data-main="new"]').focus();
   await page.keyboard.press('ArrowDown');assert.equal(await page.locator('#mainCaption60').textContent(),'Remember your path');
   await page.keyboard.press('ArrowUp');assert.equal(await page.locator('#mainCaption60').textContent(),'The road ahead calls to you');
   await page.keyboard.press('Enter');assert(await page.locator('#popup').isVisible());assert.equal(await page.locator('#mainCaption60').isVisible(),false);
   await page.locator('#popupNo').click();await page.locator('[data-main="load"]').click();assert(await page.locator('#mainLoad').isVisible());assert.equal(await page.locator('#mainCaption60').isVisible(),false);
   const tops=await page.locator('.main-actions button').evaluateAll(bs=>bs.map(b=>parseFloat(getComputedStyle(b).top)));assert.deepEqual(tops,[382,436,490,544]);
   await page.locator('#loadBack').click();await page.locator('[data-main="new"]').focus();assert(await page.locator('#mainCaption60').isVisible());
   checks.push({viewport,all_six_sets:true,four_rows:true,caption_clearance:true,arrow_navigation:true,save_dialog_suppression:true});
  }
  await page.setViewportSize({width:1600,height:1100});await page.locator('[data-main="new"]').hover();
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-new-game.png`)});
  assert.deepEqual(errors,[]);report.materials[material]={checks,errors};await page.close();
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS Fix60: six text sets, mouse/keyboard focus, three viewports, both materials, native-shaped buttons, save/confirmation clearance.');
})().catch(e=>{console.error(e);process.exitCode=1});
