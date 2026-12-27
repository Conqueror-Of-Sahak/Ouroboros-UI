const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});
 fs.mkdirSync(out,{recursive:true});const results=[];
 for(const material of ['Silver','Crimson']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()));
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  await page.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`));
  await page.waitForFunction(()=>window.__previewStartup?.ready&&window.OuroborosLayout52);
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>{showScene('pause');pauseTab='JOURNAL';renderPause();});
  const categories=await page.evaluate(()=>DATA.questEmblems.map(q=>q.label)),cards=[];
  for(const category of categories){
   await page.evaluate(c=>{pausePage=questSamples.find(q=>q[0]===c)[1];renderPause();},category);
   await page.waitForFunction(()=>{const h=document.querySelector('.quest-heading');return h?.style.getPropertyValue('--quest53-inset')&&h.querySelector('img').complete;});
   await page.waitForTimeout(40);
   const metrics=await page.locator('.quest-heading').evaluate((n,category)=>{
    const image=n.querySelector('img'),title=n.querySelector('h2'),frame=n.querySelector('.quest51-border');
    const area=n.getBoundingClientRect(),b=frame.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(title);const t=r.getBoundingClientRect();
    const unit=area.width/n.clientWidth,q=DATA.questEmblems.find(q=>q.label===category),s=Math.min(image.clientWidth/550,image.clientHeight/100);
    const extent=(Math.max(Math.abs(q.bounds_twips[0]),Math.abs(q.bounds_twips[1]))+14)/20*s;
    const invalid=[...frame.querySelectorAll('svg svg')].filter(e=>{const v=e.viewBox.baseVal;return Math.abs(e.width.baseVal.value/v.width-e.height.baseVal.value/v.height)>1e-5;}).length;
    return {category,available_width:n.clientWidth,frame_width:b.width/unit,ornament_scale:s,ornament_padding:b.width/(2*unit)-extent,
     text_inside:t.left>=b.left&&t.right<=b.right&&t.top>=b.top&&t.bottom<=b.bottom,invalid,brightness:getComputedStyle(frame).filter,font:parseFloat(getComputedStyle(title).fontSize)};
   },category);
   assert(metrics.frame_width<metrics.available_width*.8,JSON.stringify(metrics));
   assert(metrics.ornament_padding>=11.9&&metrics.ornament_padding<12.6,JSON.stringify(metrics));
   assert.equal(metrics.ornament_scale,1);assert.equal(metrics.text_inside,true);assert.equal(metrics.invalid,0);
   assert.equal(metrics.brightness,'brightness(1.4)');assert.equal(metrics.font,28);cards.push(metrics);
  }
  await page.evaluate(()=>{pausePage=questSamples[0][1];renderPause();});await page.waitForTimeout(80);
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-Journal.png`)});
  await page.evaluate(()=>{pauseTab='SYSTEM';pausePage='Settings';renderPause();});await page.waitForTimeout(50);
  assert.equal(await page.locator('#pauseRight>.fit52-layer').count(),1);
  await page.evaluate(()=>{pauseTab='GENERAL STATS';pausePage='General';renderPause();});
  for(const name of ['General','Quest','Combat','Magic','Crafting','Crime']){
   await page.locator('#pauseSide').getByRole('button',{name,exact:true}).click();await page.waitForTimeout(30);
   assert.equal(await page.locator('#pauseSide').locator('..').locator(':scope>.fit52-layer').count(),1);
   assert.equal(await page.locator('#pauseRight>.fit52-layer').count(),0);
   assert.equal(await page.locator('#pauseRight').evaluate(n=>getComputedStyle(n).backgroundImage),'none');
   assert.equal(await page.locator('#pauseRight>h2').textContent(),name);
  }
  await page.locator('#pauseSide').getByRole('button',{name:'General',exact:true}).click();await page.waitForTimeout(50);
  assert(await page.locator('#pauseRight>label').filter({hasText:'Locations discovered'}).isVisible());assert(await page.locator('#pauseRight>label').filter({hasText:'Dungeons cleared'}).isVisible());
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-General-Stats.png`)});
  assert.deepEqual(errors,[]);results.push({material,cards,stats_categories_checked:6,stats_left_boxes:1,stats_right_boxes:0,errors});await page.close();
 }
 await browser.close();fs.writeFileSync(path.join(out,'journal-stats-browser.json'),JSON.stringify(results,null,2)+'\n');
 console.log('PASS: 22 compact quest cards preserve ornament size, font and brightness; all 12 Stats categories have only the left box');
})().catch(e=>{console.error(e);process.exit(1)});
