// Actual production HUD in both complete previews; native CNO is simulated.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});
 fs.mkdirSync(out,{recursive:true});const report={skyrim_executed:false,materials:{}};
 for(const material of ['Silver','Crimson']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[],failed=[],checks=[];
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push(r.url()));
  await page.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`));
  await page.waitForFunction(()=>window.__previewStartup?.ready);
  await page.evaluate(()=>showScene('hud'));
  await page.waitForFunction(()=>document.getElementById('hudRuntime').contentWindow.OuroborosLiquidView?.getState().textureReady);
  for(const viewport of [{width:1600,height:1100},{width:1280,height:800},{width:2560,height:1440}]){
   await page.setViewportSize(viewport);
   for(const layout of ['orb','bars'])for(const character of ['dragon','paladin','kawa']){
    await page.locator('#hudLayout').selectOption(layout);await page.locator('#hudCharacter').selectOption(character);
    const state=await page.evaluate(()=>{
     const f=document.getElementById('hudRuntime'),w=f.contentWindow,d=f.contentDocument,q=document.getElementById('questTracker42');
     const rect=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom};};
     return {layout:w.OuroborosHUD.getOptions().layout,character:w.OuroborosHUD.getOptions().character,
      top:parseFloat(getComputedStyle(q).top),questScale:getComputedStyle(q).transform,
      hudBottom:Math.max(...['avatar','flasks','wheel-caption','ammo','charges'].map(id=>rect(d.getElementById(id)).bottom)),
      caps:[...d.querySelectorAll('.carved-endcap54')].map(e=>({width:+e.getAttribute('width'),height:+e.getAttribute('height'),viewBox:e.getAttribute('viewBox').split(' ').map(Number),src:e.querySelector('image').getAttribute('href')})),
      expectedCap:new URL(DATA.hud.assets['hud-orb-fittings-v31.png'],document.baseURI).href,
      font:getComputedStyle(q.querySelector('.cno42-title')).fontSize,liquid:w.OuroborosLiquidView.getState()};
    });
    assert.equal(state.layout,layout);assert.equal(state.character,character);
    assert.equal(state.top,layout==='orb'?216:302.4);assert(state.top-state.hudBottom>=5,JSON.stringify(state));
    assert.equal(state.caps.length,4);assert(state.caps.every(c=>c.width===40&&c.height===40&&c.viewBox[2]===32&&c.viewBox[3]===32&&c.src===state.expectedCap));
    assert.equal(state.font,'33.6px');assert.equal(state.liquid.renderer,'canvas2d');
    checks.push({viewport,layout,character,quest_top:state.top,hud_bottom:state.hudBottom,clearance:state.top-state.hudBottom,caps:state.caps.length});
    if(viewport.width===1600&&character==='dragon')await page.locator('#screen').screenshot({path:path.join(out,material+'-'+layout+'.png')});
   }
  }
  await page.locator('#hudLayout').selectOption('orb');
  for(const value of [0,.01,.5,1]){
   await page.evaluate(v=>{resources[1]=v;resources[2]=v;sendHUD();},value);
   const state=await page.evaluate(()=>document.getElementById('hudRuntime').contentWindow.OuroborosLiquidView.getState());
   assert(state.wave.every(Number.isFinite));assert.equal(await page.frameLocator('#hudRuntime').locator('.carved-endcap54').count(),4);
  }
  await page.evaluate(()=>showScene('pause'));await page.evaluate(()=>showScene('hud'));assert.equal(await page.locator('#questTracker42').evaluate(e=>parseFloat(getComputedStyle(e).top)),216);
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);report.materials[material]={checks,errors,failed};await page.close();
 }
 await browser.close();fs.writeFileSync(path.join(out,'hud-browser.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS: 36 HUD layout/artwork/viewport states, four material-matched caps, resource values and scene return');
})().catch(e=>{console.error(e);process.exit(1)});
