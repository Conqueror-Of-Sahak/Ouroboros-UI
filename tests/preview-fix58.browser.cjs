const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});
 fs.mkdirSync(out,{recursive:true});const report={skyrim_executed:false,materials:{}};
 try{for(const material of ['Silver','Crimson']){
  const page=await browser.newPage(),errors=[],checks=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()));
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  await page.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`));
  await page.waitForFunction(()=>window.__previewStartup?.ready);await page.evaluate(()=>document.fonts.ready);
  for(const viewport of [{width:1280,height:800},{width:1600,height:1100},{width:2560,height:1440}]){
   await page.setViewportSize(viewport);await page.evaluate(()=>{showScene('loading');OuroborosLoading48.setTime(1500);});
   const motion=await page.evaluate(()=>({
    config:DATA.previewBuild.loading_indicator,
    mist:[...document.querySelectorAll('.lake57-mist')].map(n=>+getComputedStyle(n).opacity),
    ripple:[...document.querySelectorAll('.lake57-ripple:not(.lake59-trail)')].map(n=>({alpha:+getComputedStyle(n).opacity,filter:getComputedStyle(n).filter,source:n.querySelector('image').getAttribute('href'),ellipses:n.querySelectorAll('ellipse').length})),
    water:asset('ouroboros_loading_water_v048.png'),
    sword:getComputedStyle(document.querySelector('.lake48-hand')).transform
   }));
   assert(motion.mist[0]>.28&&motion.mist[1]>.49);assert.equal(motion.sword,'none');
   assert(motion.ripple.every(r=>r.source===motion.water&&r.ellipses===0&&r.alpha>.39&&r.filter==='brightness(1.55)'));
   assert.equal(motion.config.mist_asset,'ouroboros_loading_water_v048.png');assert.equal(motion.config.mist_brightness,2);
   assert(motion.config.ripple_patches.every(p=>p.y>=56&&p.y+p.h<=86));
   await page.evaluate(()=>showScene('pause'));
   await page.locator('#pauseTabs').getByRole('button',{name:'JOURNAL',exact:true}).click();
   const markers=await page.locator('#pauseSide .quest-row42[data-tracked=true]').evaluateAll(rows=>rows.map(row=>{
    const icon=row.querySelector('.tracked-knot42'),r=row.getBoundingClientRect(),i=icon.getBoundingClientRect();
    const bar=row.closest('.fix36-scroll-shell').querySelector('.fix36-scrollbar').getBoundingClientRect();
    const text=[...row.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).flatMap(n=>{const range=document.createRange();range.selectNodeContents(n);return [...range.getClientRects()].map(b=>({left:b.left,right:b.right}));});
    return {rightGap:r.right-i.right,iconLeft:i.left,iconRight:i.right,rowMid:(r.left+r.right)/2,scrollLeft:bar.left,text,passive:getComputedStyle(icon).pointerEvents};
   }));
   assert.equal(markers.length,2);
   for(const m of markers){assert(m.iconLeft>m.rowMid);assert(m.iconRight<m.scrollLeft);assert(m.rightGap>0);assert.equal(m.passive,'none');assert(m.text.every(t=>t.right<m.iconLeft),JSON.stringify(m));}
   await page.locator('#pauseSide .quest-row42').first().click();
   await page.getByRole('button',{name:'Toggle selected quest tracking',exact:true}).click();
   assert.equal(await page.locator('#pauseSide .quest-row42').first().locator('.tracked-knot42').count(),0);
   await page.getByRole('button',{name:'Toggle selected quest tracking',exact:true}).click();
   assert.equal(await page.locator('#pauseSide .quest-row42').first().locator('.tracked-knot42').count(),1);
   await page.locator('.fix36-scrollbar .scroll-thumb').press('End');assert(await page.locator('#pauseSide').evaluate(n=>n.scrollTop>0));
   await page.locator('.fix36-scrollbar .scroll-thumb').press('Home');assert.equal(await page.locator('#pauseSide').evaluate(n=>n.scrollTop),0);
   checks.push({viewport,mist_opacity:motion.mist,ripple_styles:motion.ripple,markers_on_right:true,text_clear:true,scrollbar_clear:true,toggle_and_scroll:true});
  }
  await page.setViewportSize({width:1600,height:1100});
  await page.evaluate(()=>{showScene('loading');OuroborosLoading48.setTime(3000);});
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-loading.png`)});
  await page.evaluate(()=>showScene('pause'));
  await page.locator('#pauseTabs').getByRole('button',{name:'JOURNAL',exact:true}).click();
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-journal.png`)});
  assert.deepEqual(errors,[]);report.materials[material]={checks,errors};await page.close();
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS: actual painted mist/ripples, anchored foreground water, right-side journal markers, clear text and working tracking/scrolling in both materials');
})().catch(e=>{console.error(e);process.exitCode=1});
