// Loading owns presentation only: ordered content, transparent frames, and an
// independent continuously running R40 light field. No game/input handoff gate.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const {PNG}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'pngjs'):'pngjs');
const [root,chrome,out]=process.argv.slice(2);
if(!root||!chrome||!out)throw Error('Usage: node loading-r43.browser.cjs SOURCE CHROMIUM REPORT_JSON');
(async()=>{
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))missing.push(r.url());});
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  await page.goto(pathToFileURL(path.join(root,'PC-Preview/Ouroboros_Ultra_Silver_Fix62_PC_Preview.html')).href+'?scene=loading');
  await page.waitForFunction(()=>window.__previewDelivery?.ready&&window.OuroborosLoadingReveal42?.state().modelDecoded&&OuroborosCaustics37.state().textureReady&&current==='loading');
  await page.waitForFunction(()=>!OuroborosMorph62.state.active);
  await page.waitForFunction(()=>[...document.querySelectorAll('#scene-loading .reference-frame37')].length===4&&[...document.querySelectorAll('#scene-loading .reference-frame37')].every(n=>n.dataset.referenceReady==='true'));
  const sample=()=>page.evaluate(()=>{
   const scene=document.getElementById('scene-loading'),style=n=>{const c=getComputedStyle(n);return {opacity:+c.opacity,filter:c.filter,background:c.backgroundImage,display:c.display,visibility:c.visibility};};
   const frames=[...scene.querySelectorAll('.reference-frame37')],glints=[...scene.querySelectorAll('.caustic-metal39')];
   return {state:OuroborosLoadingReveal42.state(),caustics:OuroborosCaustics37.state(),background:getComputedStyle(scene).backgroundColor,
    headers:[...scene.querySelectorAll('.loading42-header')].map(style),lore:[...scene.querySelectorAll('.loading42-lore')].map(style),frames:frames.map(style),glints:glints.map(style),
    frameCentreAlpha:frames.map(n=>n.getContext('2d').getImageData(Math.floor(n.width/2),Math.floor(n.height/2),1,1).data[3]),
    opaqueLayers:[...scene.querySelectorAll('.review-background-r7,.component-book64,.book62-loading,.book59-surface,.world')].filter(n=>getComputedStyle(n).display!=='none'&&getComputedStyle(n).visibility!=='hidden'&&n.getClientRects().length).length,
    model:style(scene.querySelector('.load-object')),indicator:style(scene.querySelector('.lake48')),light:style(scene.querySelector(':scope>.water-caustics37')),
    unowned:[scene.querySelector('.load-object'),scene.querySelector('.lake48'),scene.querySelector(':scope>.water-caustics37')].every(n=>!n.closest('[data-morph-component],.loading42-header,.loading42-lore')),
    anyGlobalLoadingMask:!!scene.querySelector('[data-morph-component]')};
  });
  const renderedShield=async(buffer)=>{
   const png=PNG.sync.read(buffer),box=await page.evaluate(()=>{const s=document.getElementById('screen').getBoundingClientRect(),m=document.querySelector('#scene-loading .load-object').getBoundingClientRect();return{x:(m.x-s.x)/s.width,y:(m.y-s.y)/s.height,w:m.width/s.width,h:m.height/s.height};});
   const x0=Math.ceil((box.x+box.w*.25)*png.width),x1=Math.floor((box.x+box.w*.75)*png.width),y0=Math.ceil((box.y+box.h*.15)*png.height),y1=Math.floor((box.y+box.h*.75)*png.height);
   let n=0,sum=0,bright=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*png.width+x)*4,l=.2126*png.data[i]+.7152*png.data[i+1]+.0722*png.data[i+2];sum+=l;bright+=l>=35;n++;}
   const result={meanLuminance:sum/n,visiblePixelFraction:bright/n};
   assert(result.meanLuminance>35&&result.visiblePixelFraction>.5,'shield pixels are absent despite visible CSS');return result;
  };
  const phases=[];
  for(const ms of [0,500,1075,1612.5,2150,2687.5,3225]){
   await page.evaluate(t=>OuroborosLoadingReveal42.seek(t),ms);
   const s=await sample();phases.push({ms,...s});
   assert.equal(s.background,'rgb(0, 0, 0)');assert.equal(s.opaqueLayers,0);assert(s.unowned);assert(!s.anyGlobalLoadingMask);
   assert(s.frameCentreAlpha.every(a=>a===0),'a static opaque fill survives inside a frame');
   assert(s.model.opacity===1&&s.model.filter==='none');assert(s.indicator.opacity===1);assert(s.light.opacity===1&&s.light.filter==='none');
   assert(s.headers.length===3&&s.lore.length===2&&s.frames.length===4,'live group ownership changed');
   assert(s.frames.every(n=>Math.abs(n.opacity-s.state.frameOpacity)<.00001));assert(s.glints.length===4&&s.glints.every(n=>Math.abs(n.opacity-s.state.frameOpacity)<.00001));
   if(ms===0)assert(s.headers.every(n=>n.opacity===0));
   if(ms<1075)assert(s.lore.every(n=>n.opacity===0));
   if(ms>=1075)assert(s.headers.every(n=>n.opacity===1&&n.filter==='none'));
   if(ms>=2150)assert(s.lore.every(n=>n.opacity===1&&n.filter==='none'));
   if(ms<=2150)assert(s.frames.every(n=>n.opacity===0)&&s.glints.every(n=>n.opacity===0));
   if(ms===2687.5){assert.equal(s.state.frameProgress,.5);assert.equal(s.state.frameOpacity,1);assert(s.frames.every(n=>n.filter.includes('loading-frames-r43'))&&s.glints.every(n=>n.filter.includes('loading-frames-r43')),'frame and glint fog masks differ');}
   if(ms>=3225)assert(s.frames.every(n=>n.filter==='none'&&n.opacity===1)&&s.glints.every(n=>n.filter==='none'&&n.opacity===1),'completed frames do not remain fully visible');
   const capture=await page.locator('#screen').screenshot();phases.at(-1).renderedShield=await renderedShield(capture);
   if(process.env.R42_CAPTURE){const folder=path.join(path.dirname(out),'loading-stages');fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,String(ms).replace('.','_')+'ms.png'),capture);}
  }
  // Seeking the presentation must not seek, pause or replace the light clock.
  await page.evaluate(()=>OuroborosLoadingReveal42.seek(500));const clock=await page.evaluate(()=>OuroborosCaustics37.state().elapsed);
  await page.waitForTimeout(200);assert(await page.evaluate(t=>OuroborosCaustics37.state().elapsed>t,clock));assert.equal(await page.evaluate(()=>OuroborosLoadingReveal42.state().elapsed),500);
  // Exercise the existing live Location setter while its text is forming.
  await page.locator('#tools label').filter({hasText:'Location'}).locator('select').selectOption('Blackreach');
  await page.waitForFunction(()=>document.querySelector('#locationLabel>.loading42-location')?.textContent==='Blackreach'&&document.querySelector('#locationLabel>.reference-frame37')?.dataset.referenceReady==='true');
  const live=await sample();assert(live.frames.every(n=>n.opacity===0)&&live.glints.every(n=>n.opacity===0));assert(live.frameCentreAlpha.every(a=>a===0));
  await page.evaluate(()=>OuroborosLoadingReveal42.seek(3225));const oldTip=await page.locator('#loadingTipText').innerText();await page.getByRole('button',{name:'Next loading tip',exact:true}).click();assert.notEqual(await page.locator('#loadingTipText').innerText(),oldTip);
  // A large viewport changes #screen's transform, not its layout box. All four
  // Loading frame canvases must automatically refresh without a manual call.
  await page.setViewportSize({width:3840,height:2560});
  await page.waitForFunction(()=>document.querySelector('#scene-loading .loading-outer').getBoundingClientRect().width>3600&&[...document.querySelectorAll('#scene-loading .reference-frame37')].every(c=>{const b=c.getBoundingClientRect();return c.width>=b.width*devicePixelRatio&&c.height>=b.height*devicePixelRatio;}));
  const canvasDensity4k=await page.evaluate(()=>[...document.querySelectorAll('#scene-loading .reference-frame37')].map(c=>{const b=c.getBoundingClientRect();return{panel:c.parentNode.className,backing:[c.width,c.height],display:[b.width,b.height],devicePixelRatio};}));
  const capture4k=await page.locator('#screen').screenshot();const shield4k=await renderedShield(capture4k);
  if(process.env.R42_CAPTURE)fs.writeFileSync(path.join(path.dirname(out),'loading-stages','4k.png'),capture4k);
  await page.setViewportSize({width:1600,height:1000});
  // Cancel during the second group and re-enter. Neither frames nor filters
  // may leak from the abandoned sequence; other menus retain their old morph.
  await page.evaluate(()=>{OuroborosLoadingReveal42.seek(1612.5);showScene('pause')});await page.waitForFunction(()=>current==='pause');
  const hidden=await page.evaluate(()=>OuroborosLoadingReveal42.state());assert.equal(hidden.phase,'hidden');assert(!hidden.active);
  await page.evaluate(()=>OuroborosMorph62.finishEntry());await page.waitForFunction(()=>!OuroborosMorph62.state.active);
  await page.evaluate(()=>showScene('loading'));await page.evaluate(()=>OuroborosMorph62.finishExit());await page.waitForFunction(()=>current==='loading');
  await page.evaluate(()=>OuroborosLoadingReveal42.seek(0));const restarted=await sample();assert(restarted.headers.every(n=>n.opacity===0)&&restarted.lore.every(n=>n.opacity===0)&&restarted.frames.every(n=>n.opacity===0));
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert(!await page.locator('#previewStartup').isVisible());
  const report={revision:'R43',content_then_lore_then_frames:true,full_frame_fog_morph:true,completed_frames_independent_of_caustics:true,total_ms:3225,persistent_black_caustics_only_backdrop:true,static_fills_absent:true,light_clock_independent:true,live_location_and_lore_controls:true,early_exit_and_reentry_clean:true,shield_visible_in_all_phases:true,canvas_density_follows_display_scale:true,canvasDensity4k,shield4k,phases,errors,missing};
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log('PASS R43: staged content, transparent frames, persistent caustics-only backdrop, live controls, independent light clock and clean cancellation.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
