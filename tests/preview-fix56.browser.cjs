// Exercise the complete previews' real slider and inspect the rendered layers.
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
   await page.setViewportSize(viewport);await page.evaluate(()=>showScene('loading'));
   const slider=page.locator('#tools input[type=range]');let frameSize;
   for(const percent of [0,1,25,50,62,75,100,0]){
    await slider.fill(String(percent));await slider.dispatchEvent('input');
    await page.waitForFunction(p=>+document.querySelector('.level-banner .xp-track').getAttribute('aria-valuenow')===15000*p/100,percent);
    const state=await page.locator('.level-banner .xp-track').evaluate(track=>{
     const cavity=track.querySelector('.xp-cavity'),fill=cavity.querySelector('i'),frame=track.querySelector('.fit52-layer');
     const css=getComputedStyle(frame),r=frame.getBoundingClientRect();
     return {fills:track.querySelectorAll('.xp-cavity>i').length,frames:track.querySelectorAll('.fit52-layer').length,
      ratio:fill.getBoundingClientRect().width/cavity.getBoundingClientRect().width,
      frame:{w:r.width,h:r.height,bg:css.backgroundColor,position:css.position,
       before:getComputedStyle(frame,':before').content,after:getComputedStyle(frame,':after').content},
      text:track.querySelector('.xp-value').textContent};
    });
    assert.equal(state.fills,1);assert.equal(state.frames,1);
    assert(Math.abs(state.ratio-percent/100)<.001,JSON.stringify(state));
    assert.equal(state.frame.bg,'rgba(0, 0, 0, 0)');assert.equal(state.frame.position,'absolute');
    assert.equal(state.frame.before,'none');assert.equal(state.frame.after,'none');
    assert.equal(state.text,`${15000*percent/100}/15000`);
    if(frameSize)assert.deepEqual(state.frame,frameSize);else frameSize=state.frame;
   }
   const location=page.getByLabel('Location');const options=await location.locator('option').evaluateAll(os=>os.map(o=>o.value));
   for(const name of options){
    await location.selectOption(name);
    const v=await page.locator('#locationLabel').evaluate(n=>{
     const r=n.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(n);
     const t=range.getBoundingClientRect(),css=getComputedStyle(n);
     return {top:r.top,bottom:r.bottom,textTop:t.top,textBottom:t.bottom,align:css.alignItems,font:css.fontSize};
    });
    assert.equal(v.align,'center');assert.equal(v.font,'28px');
    assert(v.textTop>=v.top&&v.textBottom<=v.bottom,JSON.stringify({name,v}));
   }
   // The shared decorative layer also appeared on the inventory XP track.
   await page.evaluate(()=>showScene('inventory'));
   const decorative=await page.locator('.xp-track>.fit52-layer').evaluateAll(ns=>ns.map(n=>({bg:getComputedStyle(n).backgroundColor,before:getComputedStyle(n,':before').content,after:getComputedStyle(n,':after').content})));
   assert(decorative.length>=2);for(const d of decorative)assert.deepEqual(d,{bg:'rgba(0, 0, 0, 0)',before:'none',after:'none'});
   checks.push({viewport,progress_values:[0,1,25,50,62,75,100,0],location_names:options,one_working_fill:true});
  }
  await page.setViewportSize({width:1600,height:1100});await page.evaluate(()=>showScene('loading'));
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-loading.png`)});
  await page.locator('.level-banner').screenshot({path:path.join(out,`${material}-one-xp-bar.png`)});
  assert.deepEqual(errors,[]);report.materials[material]={checks,errors};await page.close();
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS: one responsive XP bar; no decorated fill duplicate; centred loading labels; both materials at three resolutions');
})().catch(e=>{console.error(e);process.exitCode=1});
