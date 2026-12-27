const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.OUROBOROS_QA_OUTPUT||'title-screen-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={revision:'R19',browser:await browser.version(),skyrim_executed:false,editions:[]};
 try{for(const [index,edition]of ['Ultra_Silver','Silver','Crimson'].entries()){
  const p=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],failed=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')failed.push({url:r.url(),error:r.failure()?.errorText})});
  await p.addInitScript(()=>{window.testPad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]})});
  await p.goto(pathToFileURL(path.join(root,'PC-Preview',`Ouroboros_${edition}_Fix62_PC_Preview.html`)).href);
  await p.waitForFunction(()=>window.__previewDelivery?.ready&&window.OuroborosTitle17?.state.loaded&&OuroborosTitle17.state.phase==='forming'&&window.OuroborosSunlightR14);
  // Freeze only the existing background light for reproducible screenshot samples.
  await p.evaluate(()=>OuroborosSunlightR14.pause());
  const cdp=await p.context().newCDPSession(p);
  const snapshots=[];
  for(const time of [0,1800,14293,25909,26850]){
   await p.evaluate(t=>OuroborosTitle17.seek(t),time);
   const sample=await p.evaluate(()=>({phase:OuroborosTitle17.state.phase,y:OuroborosTitle17.state.y,scale:OuroborosTitle17.state.scale,promptHidden:document.getElementById('titlePrompt17').hidden,menuVisibility:getComputedStyle(document.querySelector('.main-actions')).visibility,pivot:document.getElementById('titlePivot17').style.top,filter:document.getElementById('titleLetters17').style.filter,bitmapCount:document.querySelectorAll('#titleLetters17 image,#titleLetters17 img').length,glintCount:document.querySelectorAll('#titleLetters17 .glint19').length,glintAlphas:Array.from(document.querySelectorAll('#titleLetters17 .glint19')).map(x=>Number(x.getAttribute('opacity')))}));
   snapshots.push({time,...sample});assert.equal(sample.bitmapCount,0);assert.equal(sample.glintCount,6);assert(!sample.filter.includes('blur'));if(time===25909)assert(sample.glintAlphas.every(x=>x>=.55));assert.equal(sample.menuVisibility,'hidden');assert.equal(sample.promptHidden,time<26850);
   if(index===0&&[1800,25909,26850].includes(time)){const shot=await cdp.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,`${edition}-${time}.png`),Buffer.from(shot.data,'base64'));}
  }
  const layout=[];
  for(const size of [{width:1280,height:800},{width:1920,height:1080},{width:2560,height:1440},{width:3440,height:1440}]){
   await p.setViewportSize(size);
   const rect=await p.evaluate(()=>{const r=id=>document.getElementById(id).getBoundingClientRect().toJSON();return{screen:r('screen'),title:r('titleLetters17'),prompt:r('titlePrompt17')}});
   assert(Math.abs((rect.title.x+rect.title.width/2)-(rect.screen.x+rect.screen.width/2))<1);
   assert(rect.title.y>rect.screen.y&&rect.title.bottom<rect.prompt.y);assert(rect.prompt.bottom<rect.screen.bottom);
   assert(Math.abs(rect.title.width/rect.title.height-1000/280)<.01);layout.push({viewport:size,...rect});
  }
  await p.setViewportSize({width:1280,height:800});
  await p.evaluate(()=>{testPad.axes=[1,-1,.8,-.8]});await p.waitForTimeout(250);assert.equal(await p.evaluate(()=>OuroborosTitle17.state.phase),'ready');
  if(index===0){
   // Use the actual supplied composition; the audio and title share one clock.
   await p.getByRole('button',{name:'Play synced intro',exact:true}).click();
   await p.waitForFunction(()=>OuroborosAudioPreview.titleClock().status===2);
   const samples=[];
   // Run through the full track on Ultra Silver, testing frame-stall recovery.
   for(let i=0;i<34;i++){
    await p.waitForTimeout(1000);
    if(i===5)await p.evaluate(()=>{const until=performance.now()+350;while(performance.now()<until){}});
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const sample=await p.evaluate(()=>({clock:OuroborosAudioPreview.titleClock(),visual:OuroborosTitle17.state.elapsed,phase:OuroborosTitle17.state.phase}));
    if(sample.clock.status===2)assert(Math.abs(sample.visual-sample.clock.ms)<150,JSON.stringify(sample));
    samples.push(sample);
   }
   assert.equal(await p.evaluate(()=>OuroborosAudioPreview.state().titleEnded),true);
   assert.equal(await p.evaluate(()=>OuroborosAudioPreview.state().titleLoop),false);
   assert.equal(await p.evaluate(()=>OuroborosTitle17.state.phase),'ready');
   assert.equal(await p.evaluate(()=>OuroborosAudioPreview.state().musicPlaying),false);
   report.audio={duration:await p.evaluate(()=>OuroborosAudioPreview.state().titleDuration),samples};
   await p.keyboard.down('Enter');await p.waitForTimeout(700);assert.equal(await p.evaluate(()=>OuroborosTitle17.state.phase),'exiting');await p.keyboard.down('Enter');assert.equal(await p.evaluate(()=>OuroborosTitle17.state.phase),'exiting');await p.keyboard.up('Enter');
  }else if(index===1){
   await p.getByRole('button',{name:'Play synced intro',exact:true}).click();
   await p.waitForFunction(()=>OuroborosAudioPreview.titleClock().status===2);
   await p.keyboard.press('Space');await p.waitForTimeout(250);
   const skipped=await p.evaluate(()=>({clock:OuroborosAudioPreview.titleClock(),visual:OuroborosTitle17.state.elapsed}));
   assert(skipped.clock.ms>=26850&&skipped.clock.ms<28000);assert(Math.abs(skipped.visual-skipped.clock.ms)<150);

   await p.evaluate(()=>testPad.buttons[0]={pressed:true,value:1});await p.waitForTimeout(700);assert.equal(await p.evaluate(()=>OuroborosTitle17.state.phase),'exiting');await p.evaluate(()=>testPad.buttons[0]={pressed:false,value:0});
  }else{
   const box=await p.locator('#screen').boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height*.78);await p.mouse.down();await p.waitForTimeout(700);assert.equal(await p.evaluate(()=>OuroborosTitle17.state.phase),'exiting');await p.mouse.up();
  }
  await p.waitForFunction(()=>OuroborosTitle17.state.phase==='menu');
  const handoff=await p.evaluate(()=>({popupHidden:document.getElementById('popup').hidden,visibility:getComputedStyle(document.querySelector('.main-actions')).visibility,audio:OuroborosAudioPreview.state(),gated:document.getElementById('scene-main').hasAttribute('data-title-gated')}));
  assert.equal(handoff.popupHidden,true);assert.equal(handoff.visibility,'visible');assert.equal(handoff.gated,false);assert.equal(handoff.audio.titlePlaying,false);
  if(index===0){await p.waitForFunction(()=>OuroborosAudioPreview.state().musicPlaying);const shot=await cdp.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'Ultra_Silver-menu.png'),Buffer.from(shot.data,'base64'));}
  // Newly pressed native menu input must work after the gate finishes.
  await p.keyboard.press('Enter');await p.waitForFunction(()=>!document.getElementById('popup').hidden);
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  report.editions.push({edition,input:['keyboard','controller','mouse'][index],snapshots,layout,handoff,subsequent_native_action:true,errors,failed});console.log(edition+': artwork, pulse stages, four layouts, input consumption and menu handoff passed');await p.close();
 }
 }finally{await browser.close();fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2)+'\n')}
})().catch(e=>{console.error(e);process.exitCode=1});
