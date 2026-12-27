// Tests painted pixels: DOM visibility/counts alone miss an opaque overlay.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const modules=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium}=require(modules?path.join(modules,'playwright'):'playwright');
const {PNG}=require(modules?path.join(modules,'pngjs'):'pngjs');
const [folder,exe,out]=process.argv.slice(2);
function difference(a,b){
 const x=PNG.sync.read(a),y=PNG.sync.read(b);assert.equal(x.width,y.width);assert.equal(x.height,y.height);
 let pixels=0;
 for(let i=0;i<x.data.length;i+=4)if(Math.max(...[0,1,2].map(c=>Math.abs(x.data[i+c]-y.data[i+c])))>=3)pixels++;
 return {pixels,fraction:pixels/(x.width*x.height)};
}
(async()=>{
 const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--disable-gpu']});
 const report={skyrim_executed:false,native_files_changed:false,materials:{}};
 for(const material of ['Crimson','Silver']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  await page.goto(pathToFileURL(path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`)).href);
  await page.waitForFunction(()=>window.__previewStartup?.ready);await page.evaluate(()=>document.fonts.ready);
  await page.locator('[data-screen="inventory"]').click();await page.mouse.move(0,0);
  const board=page.locator('#board');
  const snapshot=()=>board.screenshot({animations:'disabled'});
  assert.equal(await page.locator('.locked-cell').count(),132);
  assert.equal(await page.locator('.bag-item').count(),15);
  const full=await snapshot(),paint={};
  for(const [name,rule,min] of [
   ['lattice','#boardInner{background-image:none!important}',.005],
   ['locks','.locked-cell{visibility:hidden!important}',.05],
   ['unselected_items','.bag-item:not(.active){visibility:hidden!important}',.025]]){
   const override=await page.addStyleTag({content:rule});
   paint[name]=difference(full,await snapshot());await override.evaluate(e=>e.remove());
   assert(paint[name].fraction>min,`${material}: ${name} must actually paint, not just exist in the DOM (${JSON.stringify(paint[name])})`);
  }
  // Reproduce the previous regression and prove the lock-pixel check catches it.
  const broken=await page.addStyleTag({content:'#scene-inventory .board{z-index:auto!important}#scene-inventory .bag-frame{isolation:isolate!important}#scene-inventory .bag-frame:before{z-index:auto!important}#scene-inventory .bag-frame:after{z-index:5!important}'});
  const covered=await snapshot();
  const hide=await page.addStyleTag({content:'.locked-cell{visibility:hidden!important}'});
  const hiddenDifference=difference(covered,await snapshot());
  assert.equal(hiddenDifference.pixels,0,'old frame background completely hid the locked cells');
  await hide.evaluate(e=>e.remove());await broken.evaluate(e=>e.remove());
  for(const [levels,locked] of [[5,112],[33,0],[0,132]]){
   const stamina=page.getByRole('slider',{name:'Stamina level-ups',exact:true});
   await stamina.fill(String(levels));await stamina.dispatchEvent('input');
   assert.equal(await page.locator('.locked-cell').count(),locked);
  }
  await page.getByRole('button',{name:'Sample carry potion: +5 slots',exact:true}).click();
  assert.equal(await page.locator('.locked-cell').count(),127);
  await page.getByRole('button',{name:'Expire carry bonus',exact:true}).click();
  assert.equal(await page.locator('.locked-cell').count(),132);
  await page.evaluate(()=>OuroborosParty43.select('inigo'));
  assert.equal(await page.locator('.locked-cell').count(),0,'follower capacity does not inherit player locks');
  await page.evaluate(()=>OuroborosParty43.select('player'));
  assert.equal(await page.locator('.locked-cell').count(),132);
  const bounds=await board.evaluate(e=>({w:e.clientWidth,h:e.clientHeight,scroll:e.scrollTop,overflow:getComputedStyle(e).overflow}));
  assert.deepEqual(bounds,{w:396,h:726,scroll:0,overflow:'hidden'});
  await page.locator('#screen').screenshot({path:path.join(path.dirname(out),`grid-${material.toLowerCase()}.png`)});
  assert.deepEqual(errors,[]);
  report.materials[material]={paint,old_regression_detected:true,locked_cells_initial:132,total_cells:264,items:15,progression_and_temporary_bonus:true,player_follower_switch:true,board:bounds,errors};
  await page.close();
 }
 await browser.close();fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exit(1)});
