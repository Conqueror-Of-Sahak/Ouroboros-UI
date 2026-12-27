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
   const states=[];
   for(const t of [0,1500,3000,6000,9000,12000]){
    await page.evaluate(t=>OuroborosLoading48.setTime(t),t);
    const s=await page.evaluate(()=>{
     const lake=document.querySelector('.lake48'),hand=lake.querySelector('.lake48-hand'),water=lake.querySelector('.lake48-water'),r=lake.getBoundingClientRect(),screen=document.getElementById('screen').getBoundingClientRect(),scale=screen.width/1280;
     return {w:r.width/scale,h:r.height/scale,right:(screen.right-r.right)/scale,bottom:(screen.bottom-r.bottom)/scale,
      hand:getComputedStyle(hand).transform,handAnimations:hand.getAnimations().length,water:getComputedStyle(water).transform,
      handBox:[hand.getBoundingClientRect().left,hand.getBoundingClientRect().top,hand.getBoundingClientRect().width,hand.getBoundingClientRect().height],
      mist:[...lake.querySelectorAll('.lake57-mist')].map(n=>{const m=new DOMMatrixReadOnly(getComputedStyle(n).transform);return {x:m.m41,y:m.m42,alpha:+getComputedStyle(n).opacity,loaded:!!n.querySelector('image')};}),
      ripples:[...lake.querySelectorAll('.lake57-ripple:not(.lake59-trail)')].map(n=>({scale:new DOMMatrixReadOnly(getComputedStyle(n).transform).a,alpha:+getComputedStyle(n).opacity}))};
    });
    for(const [k,n] of Object.entries({w:110,h:168,right:16,bottom:16}))assert(Math.abs(s[k]-n)<.03,JSON.stringify(s));
    assert.equal(s.hand,'none');assert.equal(s.handAnimations,0);assert.equal(s.water,'none');
    assert.equal(s.mist.length,2);assert.equal(s.ripples.length,2);assert(s.mist.every(m=>m.loaded&&m.y===0));
    if(states.length)assert.deepEqual(s.handBox,states[0].handBox);
    states.push(s);
   }
   assert(states[2].mist[1].x>11.9&&states[4].mist[1].x<-11.9);
   assert.notEqual(states[0].ripples[0].scale,states[1].ripples[0].scale);
   assert.notEqual(states[0].ripples[0].alpha,states[1].ripples[0].alpha);
   await page.evaluate(()=>{OuroborosLoading48.play();showScene('hud');});
   assert(await page.evaluate(()=>OuroborosLoading48.animations.every(a=>a.playState==='paused')));
   const count=await page.evaluate(()=>questSamples.length);
   for(const status of ['Started','Completed'])for(let i=0;i<count;i++){
    await page.evaluate(([s,i])=>OuroborosQuestNotifications46.announce(s,i),[status,i]);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const v=await page.locator('#questNotice46').evaluate(n=>{
     const h=n.querySelector('.notice57-status'),q=n.querySelector('.notice57-name'),r=n.getBoundingClientRect(),a=h.getBoundingClientRect(),b=q.getBoundingClientRect();
     return {heading:h.textContent,quest:q.textContent,top:r.top,bottom:r.bottom,headTop:a.top,headBottom:a.bottom,questTop:b.top,questBottom:b.bottom,headFont:parseFloat(getComputedStyle(h).fontSize),questFont:parseFloat(getComputedStyle(q).fontSize)};
    });
    assert.equal(v.heading,status);assert.equal(v.quest,await page.evaluate(i=>questSamples[i][1],i));
    assert(v.headTop>v.top&&v.headBottom<v.questTop&&v.questBottom<v.bottom,JSON.stringify(v));
    assert(v.headFont>v.questFont);
   }
   checks.push({viewport,indicator_pixels:[110,168],inset:16,stationary_sword:true,mist_layers:2,ripples:2,quest_notices:2*count});
  }
  await page.setViewportSize({width:1600,height:1100});
  await page.evaluate(()=>{showScene('loading');OuroborosLoading48.setTime(3000);});
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-loading.png`)});
  await page.evaluate(()=>{showScene('hud');OuroborosQuestNotifications46.announce('Completed');});
  await page.locator('#screen').screenshot({path:path.join(out,`${material}-completed.png`)});
  assert.deepEqual(errors,[]);report.materials[material]={checks,errors};await page.close();
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS: stationary half-size corner indicator, moving mist/ripples, and two-line quest notices in both materials');
})().catch(e=>{console.error(e);process.exitCode=1});
