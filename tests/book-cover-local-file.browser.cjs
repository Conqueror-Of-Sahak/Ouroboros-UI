/* Regression for ordinary double-click/file:// launches. Deliberately no local
   server, --allow-file-access-from-files or --disable-web-security. Screenshot
   pixels are inspected in Node; the page never exports a material canvas. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{PNG}=require('pngjs');
const root=path.resolve(process.env.OUROBOROS_SOURCE_ROOT||path.join(__dirname,'..'));
const output=process.env.OUROBOROS_CAPTURE_DIR,reportFile=process.env.OUROBOROS_QA_REPORT;
const catalogue=JSON.parse(fs.readFileSync(path.join(root,'authoring/book-cover-variants.json'),'utf8'));
const inputPaths=['PC-Preview/START.html','PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html','PC-Preview/Ouroboros_Crimson_Fix62_PC_Preview.html','PC-Preview/book-cover-backgrounds.js','authoring/book-cover-variants.json',...catalogue.variants.map(v=>v.material.asset)];
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const inputHashes=()=>Object.fromEntries(inputPaths.map(name=>[name,sha(fs.readFileSync(path.join(root,name)))]));
const before=inputHashes();
if(output)fs.mkdirSync(output,{recursive:true});
async function frames(page,count=6){await page.evaluate(async count=>{for(let n=0;n<count;n++)await new Promise(requestAnimationFrame);},count);}
async function ready(page){
 await page.waitForFunction(()=>(window.__previewDelivery?.ready&&window.OuroborosBookCovers?.image?.naturalWidth>0)||window.__previewStartup?.failed,undefined,{timeout:30000});
 assert.equal(await page.evaluate(()=>!!window.__previewStartup?.failed),false,await page.evaluate(()=>document.body.innerText.slice(-2200)));
 await page.evaluate(async()=>{
  await Promise.race([Promise.all([OuroborosBookCovers.ready,OuroborosStatsOverlay.ready,document.fonts.ready]),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Local-file artwork readiness timed out')),15000))]);
 });
 await settle(page);
}
async function settle(page){
 await page.waitForFunction(()=>!window.OuroborosMorph62?.state.active&&!document.querySelector('#unifiedNav44 [data-tab-ghost]'));
 await frames(page);
 assert.equal(await page.evaluate(()=>!!window.__previewStartup?.failed),false,'startup must remain healthy after artwork and asynchronous layout updates');
}
async function screenshot(page,name){if(output)await page.screenshot({path:path.join(output,name+'.png')});}
function comparePixels(actualBytes,expectedBytes){
 const a=PNG.sync.read(actualBytes),b=PNG.sync.read(expectedBytes);assert.equal(a.width,b.width);assert.equal(a.height,b.height);
 let sum=0,count=0,max=0;const colors=new Set();
 for(let y=2;y<a.height-2;y++)for(let x=2;x<a.width-2;x++){
  const i=(y*a.width+x)*4;colors.add(a.data[i]+','+a.data[i+1]+','+a.data[i+2]);
  for(let c=0;c<3;c++){const delta=Math.abs(a.data[i+c]-b.data[i+c]);sum+=delta;count++;max=Math.max(max,delta);}
 }
 return {width:a.width,height:a.height,meanChannelError:sum/count,maxChannelError:max,distinctColors:colors.size};
}
async function visibleSvg(page,edition,id){
 const geometry=await page.evaluate(async()=>{
  const api=OuroborosBookCovers,w=320,h=128,unit=5/6,m=api.definition().asset,im=api.image;
  const source=api.materialSource(im.naturalWidth,im.naturalHeight,{w,h},m.sourceRect,m.referenceSize,unit),[sx,sy,sw,sh]=source;
  const host=document.createElement('div');host.id='localFileMaterialFixture';host.style.cssText='position:fixed;left:4px;top:4px;z-index:2147483647;width:650px;height:128px;pointer-events:none;isolation:isolate';
  const shadow=host.attachShadow({mode:'open'});shadow.innerHTML='<style>.sample{position:absolute;top:0;width:320px;height:128px;overflow:hidden;background:#ff00ff}#actual{left:0}#expected{left:330px}.sample>svg{display:block;width:100%;height:100%}</style><div class="sample" id="actual"></div><div class="sample" id="expected"></div>';
  const actual=shadow.getElementById('actual');actual.innerHTML=api.svg(w,h,{unit});
  // Keep the reference in the SVG image sampling pipeline: a CSS <img>
  // downsamples the same fine grain differently. This independent reference
  // uses a zero-origin viewport and positions the original image directly.
  const expected=shadow.getElementById('expected'),scale=w/sw,ns='http://www.w3.org/2000/svg',reference=document.createElementNS(ns,'svg'),image=document.createElementNS(ns,'image');
  reference.setAttribute('width',w);reference.setAttribute('height',h);reference.setAttribute('viewBox','0 0 '+w+' '+h);
  for(const[key,value]of Object.entries({x:-sx*scale,y:-sy*scale,width:im.naturalWidth*scale,height:im.naturalHeight*scale,href:im.currentSrc||im.src}))image.setAttribute(key,String(value));
  reference.append(image);expected.append(reference);(document.fullscreenElement||document.body).append(host);
  const svg=actual.querySelector('svg'),node=svg?.querySelector('image');
  return {source,viewBox:svg?.getAttribute('viewBox'),href:node?.getAttribute('href'),imageWidth:im.naturalWidth,imageHeight:im.naturalHeight,gain:api.defaults.brightness};
 });
 assert(geometry.href?.startsWith('file:'),'inline SVG must use the real local image, not a raster export');
 assert.deepEqual(geometry.viewBox.split(' ').map(Number),geometry.source);assert.equal(geometry.gain,1);
 await frames(page,3);
 const actual=await page.locator('#localFileMaterialFixture #actual').screenshot(),expected=await page.locator('#localFileMaterialFixture #expected').screenshot();
 const pixels=comparePixels(actual,expected);
 if(output){fs.writeFileSync(path.join(output,edition.toLowerCase()+'-'+id+'-inline-svg.png'),actual);fs.writeFileSync(path.join(output,edition.toLowerCase()+'-'+id+'-reference-crop.png'),expected);fs.writeFileSync(path.join(output,edition.toLowerCase()+'-'+id+'-crop-proof.json'),JSON.stringify({...geometry,pixels},null,2));}
 assert(pixels.distinctColors>32,'the inline SVG must visibly contain textured material');
 assert(pixels.meanChannelError<1.5,'inline SVG must match an independently positioned local image at the declared crop: '+JSON.stringify(pixels));
 await page.locator('#localFileMaterialFixture').evaluate(n=>n.remove());
 return {...geometry,pixels};
}
(async()=>{
 const args=['--no-sandbox','--disable-dev-shm-usage','--enable-automation'];
 const browser=await chromium.launch({executablePath:process.env.OUROBOROS_BROWSER,headless:true,args});
 const report={scope:'Normal-security file:// startup, background selection, inline material rendering and route regression',browserVersion:browser.version(),requestedArgs:args,source:root,sourceInputs:before,editions:[],startedAt:new Date().toISOString()};
 try{
  const cdp=await browser.newBrowserCDPSession();report.effectiveArgs=(await cdp.send('Browser.getBrowserCommandLine')).arguments;
  assert(!report.effectiveArgs.some(arg=>/^--(?:allow-file-access-from-files|disable-web-security)(?:=|$)/.test(arg)),'test must retain ordinary file-origin security');
  for(const edition of ['Silver','Crimson']){
   const context=await browser.newContext({viewport:{width:2560,height:1440},deviceScaleFactor:1,reducedMotion:'reduce',offline:true});
   const page=await context.newPage(),record={edition,errors:[],consoleErrors:[],failedRequests:[],themes:[],routes:[]};report.editions.push(record);
   page.on('pageerror',e=>record.errors.push({name:e.name,message:e.message,stack:e.stack}));
   page.on('console',m=>{if(m.type()==='error')record.consoleErrors.push({text:m.text(),location:m.location()});});
   page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))record.failedRequests.push({url:r.url(),failure:r.failure()});});
   const filename='Ouroboros_'+edition+'_Fix62_PC_Preview.html',url=pathToFileURL(path.join(root,'PC-Preview',filename)).href+'?scene=inventory';record.url=url;
   await page.goto(url,{waitUntil:'load'});await ready(page);
   record.taintProbe=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=2;canvas.getContext('2d').drawImage(OuroborosBookCovers.image,0,0,2,2);
    try{canvas.toDataURL();return {blocked:false};}catch(e){return {blocked:true,name:e.name,message:e.message};}
   });
   assert.equal(record.taintProbe.blocked,true,'the browser must really reject readback of a local-file material');assert.equal(record.taintProbe.name,'SecurityError');
   await page.locator('#fullscreen').click();await page.waitForFunction(()=>!!document.fullscreenElement);await settle(page);await page.mouse.move(0,0);
   await screenshot(page,edition.toLowerCase()+'-startup');console.log('PASS '+edition+' direct-file startup; local canvas readback remains blocked.');
   for(const {id}of catalogue.variants){
    await page.evaluate(id=>OuroborosBookCovers.set(id),id);await settle(page);
    assert.equal(await page.evaluate(()=>OuroborosBookCovers.get()),id);
    const svg=await visibleSvg(page,edition,id);record.themes.push({id,svg});
    await page.evaluate(()=>OuroborosInventoryInspect.close());await screenshot(page,edition.toLowerCase()+'-'+id+'-inventory');
   }
   await page.evaluate(()=>OuroborosBookCovers.set('carved-walnut'));await settle(page);
   for(const [route,index]of [['inventory',0],['magic',1],['journal',4],['dialogue',null],['messages',null],['loading',null]]){
    await page.evaluate(({route,index})=>index===null?showScene(route):OuroborosUnified44.select(index),{route,index});await settle(page);
    const state={route,theme:await page.evaluate(()=>OuroborosBookCovers.get())};
    if(route==='dialogue'){
     await page.waitForFunction(()=>document.getElementById('dialogueRuntime')?.contentWindow?.OuroborosSpeechBook);
     state.speech=await page.evaluate(async()=>{await OuroborosBookCovers.syncSpeechTheme();const speech=document.getElementById('dialogueRuntime').contentWindow.OuroborosSpeechBook;await speech.ready;return speech.geometry();});
     assert.equal(state.speech.theme,'carved-walnut');assert.equal(state.speech.gain,1);
     await page.waitForFunction(()=>document.getElementById('dialogueRuntime')?.contentDocument?.getElementById('subtitle')?.textContent==='The roads are quiet tonight. Keep an eye on the pass — not everyone who walks it is a traveller.');
    }
    await frames(page);record.routes.push(state);await screenshot(page,edition.toLowerCase()+'-'+route);
    assert.deepEqual(record.errors,[]);assert.deepEqual(record.consoleErrors,[]);assert.deepEqual(record.failedRequests,[]);
   }
   if(await page.evaluate(()=>!!document.fullscreenElement))await page.evaluate(()=>document.exitFullscreen());
   await page.goto(pathToFileURL(path.join(root,'PC-Preview/START.html')).href);
   await page.locator('a[href="'+filename+'?scene=inventory"]').click();await ready(page);
   record.launcher={url:page.url(),ready:await page.evaluate(()=>__previewDelivery.ready),startupFailed:await page.evaluate(()=>!!__previewStartup.failed)};
   assert(page.url().startsWith('file:'));assert(page.url().endsWith(filename+'?scene=inventory'));assert.equal(record.launcher.startupFailed,false);
   assert.deepEqual(record.errors,[]);assert.deepEqual(record.consoleErrors,[]);assert.deepEqual(record.failedRequests,[]);
   await context.close();
  }
  assert.deepEqual(inputHashes(),before,'compatibility test inputs changed while running');report.inputsUnchanged=true;report.passed=true;
 }catch(error){report.failure={message:error.message,stack:error.stack};throw error;}
 finally{report.completedAt=new Date().toISOString();if(reportFile){fs.mkdirSync(path.dirname(reportFile),{recursive:true});fs.writeFileSync(reportFile,JSON.stringify(report,null,2));}await browser.close();}
 console.log(JSON.stringify({passed:report.passed,editions:report.editions.length,materialSelections:report.editions.reduce((n,r)=>n+r.themes.length,0),routes:report.editions.reduce((n,r)=>n+r.routes.length,0),launcherEntries:report.editions.filter(r=>r.launcher?.ready).length,taintProbes:report.editions.filter(r=>r.taintProbe?.blocked).length,report:reportFile}));
})().catch(error=>{console.error(error);process.exitCode=1;});
