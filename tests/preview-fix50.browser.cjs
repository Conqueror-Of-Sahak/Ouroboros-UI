const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});
 const report={skyrim_executed:false,materials:{}};fs.mkdirSync(out,{recursive:true});
 for(const material of ['Silver','Crimson']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[],failed=[];
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push(r.url()));
  await page.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`));
  await page.waitForFunction(()=>window.__previewStartup?.ready&&window.OuroborosMain50);
  await page.evaluate(()=>document.fonts.ready);
  const scenes={};
  for(const scene of ['main','inventory','hud','pause','dialogue','loading','messages','questart']){
   await page.evaluate(scene=>showScene(scene),scene);await page.waitForTimeout(120);
   await page.evaluate(()=>document.fonts.ready);
   scenes[scene]=await page.evaluate(()=>{
    const e=document.querySelector('.scene:not([hidden])');
    const texts=[...e.querySelectorAll('*')].filter(n=>n.childNodes.length&&[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()));
    return {visible_texts:texts.length,wrong_fonts:texts.filter(n=>!getComputedStyle(n).fontFamily.includes('OuroborosIronbound')).map(n=>n.className),missing_images:[...e.querySelectorAll('img')].filter(i=>i.src&&(!i.complete||!i.naturalWidth)).map(i=>i.src)};
   });
   assert.deepEqual(scenes[scene].wrong_fonts,[]);assert.deepEqual(scenes[scene].missing_images,[]);
   const rect=await page.locator('#screen').boundingBox();await page.screenshot({path:path.join(out,`${material}-${scene}.png`),clip:rect});
  }
  await page.evaluate(()=>showScene('hud'));await page.waitForTimeout(100);
  const quests=await page.locator('.cno42-title').evaluateAll(nodes=>nodes.map(e=>({size:parseFloat(getComputedStyle(e).fontSize),width:e.clientWidth,scroll:e.scrollWidth,text:e.textContent})));
  assert(quests.length>=2);assert(quests.every(q=>q.size===33.6&&q.scroll<=q.width),JSON.stringify(quests));
  assert(await page.locator('.cno42-plate svg image').count()>0);
  assert.equal(await page.locator('.lake48-mist').count(),0);
  await page.evaluate(()=>showScene('main'));
  const motion=[];
  for(const ms of [0,4000,8000]){
   await page.evaluate(ms=>window.OuroborosMain50.setTime(ms),ms);await page.waitForTimeout(60);
   motion.push(await page.locator('.main50-mist').evaluateAll(nodes=>nodes.map(n=>({transform:getComputedStyle(n).transform,opacity:getComputedStyle(n).opacity}))));
   if(ms===0||ms===8000)await page.screenshot({path:path.join(out,`${material}-mist-${ms}.png`),clip:await page.locator('#screen').boundingBox()});
  }
  assert.notDeepEqual(motion[0],motion[1]);assert.notDeepEqual(motion[1],motion[2]);
  const sizes=await page.locator('[data-font-base50]').evaluateAll(nodes=>nodes.filter(n=>!n.closest('[hidden]')).map(n=>({text:n.textContent.trim().slice(0,40),base:Number(n.dataset.fontBase50),size:parseFloat(getComputedStyle(n).fontSize)})));
  assert(sizes.every(n=>Math.abs(n.base*1.4-n.size)<.01),JSON.stringify(sizes.filter(n=>Math.abs(n.base*1.4-n.size)>=.01)));
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  report.materials[material]={scenes,quests,motion,enlarged_labels:sizes.length,errors,failed};await page.close();
 }
 await browser.close();fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: both complete previews, fonts, enlarged headings, book quest frames and mist motion');
})().catch(e=>{console.error(e);process.exit(1)});
