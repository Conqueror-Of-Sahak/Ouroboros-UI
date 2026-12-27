// A backing canvas must cover its real output footprint, including the CSS
// scale of the 1280/1536 scene. A page with no JS exceptions can still fail its
// artwork boot, so readiness and the failure overlay are both checked.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const [root,chrome,out]=process.argv.slice(2);
if(!root||!chrome||!out)throw Error('Usage: node clarity-r41.browser.cjs SOURCE CHROMIUM REPORT_JSON');
(async()=>{
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:3840,height:2460},deviceScaleFactor:1}),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))missing.push(r.url());});
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  await page.goto(pathToFileURL(path.join(root,'PC-Preview/Ouroboros_Ultra_Silver_Fix62_PC_Preview.html')).href+'?scene=inventory');
  await page.waitForFunction(()=>window.__previewDelivery?.ready&&window.OuroborosReference34,null,{timeout:30000});
  const settle=async()=>{
   await page.evaluate(async()=>{for(let i=0;i<40&&OuroborosMorph62.state.active;i++){OuroborosMorph62.finishExit();OuroborosMorph62.finishEntry();await new Promise(requestAnimationFrame);}});
   await page.waitForFunction(()=>!OuroborosMorph62.state.active);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  const scenes=[];
  for(const scene of ['inventory','pause','loading','dialogue','messages']){
   await page.evaluate(s=>showScene(s),scene);await settle();
   assert(!/The preview could not finish loading/.test(await page.locator('body').innerText()),scene+' failed artwork boot');
   const result=await page.evaluate(()=>{
    const visible=n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&getComputedStyle(n).display!=='none';
    const all=[...document.querySelectorAll('.frame34>canvas,.reference-frame37')].filter(visible).map(n=>{
     const r=n.getBoundingClientRect(),d=devicePixelRatio||1;
     return {owner:n.parentElement.id||n.parentElement.className,backing:[n.width,n.height],output:[r.width*d,r.height*d],ready:!!(n.dataset.frameRaster36||n.dataset.referenceReady)};
    });
    const samples=[];
    for(const kind of Object.keys(OuroborosReferenceArt37.specs))for(const size of [[1280,720],[443,190],[324,32],[56,27]]){
     const parts=OuroborosReferenceArt37.pieces(kind,...size,.75);
     for(const p of parts)if(p.w>0&&p.h>0)samples.push(Math.abs(p.w/p.sw-p.h/p.sh));
    }
    return {canvases:all,maximumAspectError:Math.max(...samples),detail:asset('ouroboros_leather_detail_r41.png')};
   });
   assert(result.canvases.length,scene+' has no visible repaired frame canvas');
   for(const c of result.canvases){assert(c.ready,scene+' '+c.owner+' frame not ready');assert(c.backing[0]+1>=c.output[0]&&c.backing[1]+1>=c.output[1],scene+' '+c.owner+' backing canvas is magnified: '+JSON.stringify(c));}
   assert(result.maximumAspectError<1e-9,scene+' source axes differ');
   assert(result.detail&&result.detail.includes('ouroboros_leather_detail_r41.png'),'detail asset is not registered');
   if(scene==='dialogue'){
    let nested;
    for(const candidate of page.frames())if(await candidate.evaluate(()=>!!window.OuroborosReferenceDialogue37)){nested=candidate;break;}
    assert(nested,'production Dialogue frame missing');
    const proof=await nested.evaluate(()=>{
     const n=document.querySelector('.speech canvas'),r=n.getBoundingClientRect(),f=window.frameElement,b=f.getBoundingClientRect(),s=Math.max(b.width/f.clientWidth,b.height/f.clientHeight);
     return {backing:[n.width,n.height],output:[r.width*s*devicePixelRatio,r.height*s*devicePixelRatio],ready:n.dataset.referenceReady,distinctFrameSource:OuroborosReferenceArt37.urls.frame41_dialogue!==OuroborosReferenceArt37.urls.detail};
    });
    assert.equal(proof.ready,'true');assert(proof.distinctFrameSource,'bundling substituted leather for the Dialogue frame');
    assert(proof.backing[0]+1>=proof.output[0]&&proof.backing[1]+1>=proof.output[1],'production Dialogue frame backing is magnified');
    result.productionDialogue=proof;
   }
   if(process.env.CLARITY_CAPTURE){
    const folder=path.join(path.dirname(out),'clarity-screens');fs.mkdirSync(folder,{recursive:true});
    await page.locator('#screen').screenshot({path:path.join(folder,scene+'-4k.png')});
   }
   scenes.push({scene,...result});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  const report={revision:'R41',viewport:[3840,2460],scenes,errors,missing};
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
  console.log('PASS: 4K scene canvases have adequate physical backing density; all reference frame samples preserve aspect; artwork loads without failure UI.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
