const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(__dirname,'../PC-Preview/Ouroboros_Ultra_Silver_Fix62_PC_Preview.html'));
  await p.waitForFunction(()=>window.__previewDelivery?.ready&&OuroborosTitle17.state.loaded);
  await p.evaluate(()=>OuroborosSunlightR14.pause());
  await p.getByRole('button',{name:'Play synced intro',exact:true}).click({force:true});
  await p.waitForFunction(()=>OuroborosAudioPreview.titleClock().status===2);
  assert.equal(await p.evaluate(()=>OuroborosAudioPreview.state().titleDuration),30);
  await p.waitForFunction(()=>OuroborosAudioPreview.state().titleEnded,{},{timeout:40000});
  const ended=await p.evaluate(()=>({audio:OuroborosAudioPreview.state(),phase:OuroborosTitle17.state.phase,y:OuroborosTitle17.state.y,scale:OuroborosTitle17.state.scale}));
  assert.equal(ended.phase,'ready');assert.equal(ended.y,360);assert.equal(ended.scale,1);assert.equal(ended.audio.titleLoop,false);assert.equal(ended.audio.musicPlaying,false);
  await p.keyboard.down('Enter');await p.waitForTimeout(800);assert.equal(await p.evaluate(()=>OuroborosTitle17.state.phase),'exiting');await p.keyboard.up('Enter');
  await p.waitForFunction(()=>OuroborosTitle17.state.phase==='menu'&&OuroborosAudioPreview.state().musicPlaying);
  assert(await p.locator('#titleMainLogo20').isVisible());assert.equal(await p.evaluate(()=>OuroborosAudioPreview.state().titlePlaying),false);
  assert.deepEqual(errors,[]);const out=process.env.OUROBOROS_QA_OUTPUT||'.';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'audio-browser-report.json'),JSON.stringify({revision:'R20',duration_seconds:30,played_to_completion:true,loop:false,held_key_consumed:true,menu_audio_handoff:true,main_menu_logo_visible:true,errors},null,2)+'\n');
  console.log('Passed actual 30-second playback and title/menu handoff.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
