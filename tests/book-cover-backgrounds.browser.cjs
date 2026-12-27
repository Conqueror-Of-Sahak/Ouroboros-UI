/* Offline browser verification of the V13 shared silver-frame owners.
   This is preview evidence, not a Skyrim engine test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),output=process.env.OUROBOROS_QA_REPORT;
async function settle(page){await page.waitForFunction(()=>!window.OuroborosMorph62?.state.active&&!document.querySelector('#unifiedNav44 [data-tab-ghost]'));await page.evaluate(async()=>{await Promise.all([OuroborosBookCovers.ready,OuroborosStatsOverlay.ready,document.fonts.ready]);for(let i=0;i<8;i++)await new Promise(requestAnimationFrame);});}
async function materialAndFrame(){
 const api=OuroborosBookCovers,image=await api.load(),actual=document.querySelector('#forgedHousing>canvas'),expected=document.createElement('canvas');
 expected.width=actual.width;expected.height=actual.height;
 const c=expected.getContext('2d'),w=1642.9333333333,h=865,scale=Math.max(w/image.naturalWidth,h/image.naturalHeight),sw=w/scale,sh=h/scale;
 c.setTransform(actual.width/w,0,0,actual.height/h,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.filter='none';
 c.drawImage(image,(image.naturalWidth-sw)/2,(image.naturalHeight-sh)/2,sw,sh,0,0,w,h);
 const source=expected.getContext('2d').getImageData(300,550,30,30).data,rendered=actual.getContext('2d').getImageData(300,550,30,30).data;
 let max=0,total=0;for(let i=0;i<source.length;i++){max=Math.max(max,Math.abs(source[i]-rendered[i]));total+=Math.abs(source[i]-rendered[i]);}
 const style=n=>({alpha:getComputedStyle(n).opacity,mask:getComputedStyle(n).maskImage,filter:getComputedStyle(n).filter,brightness:Number(n.dataset.brightness),pieces:Number(n.dataset.framePieces),theme:n.dataset.bookCover});
 const frame=document.querySelector('#menuFrame48>.book-frame-canvas'),bytes=frame.getContext('2d').getImageData(0,0,frame.width,frame.height).data;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const apertureX=Math.round((1272+76.9333333333)/w*actual.width),apertureY=Math.round((450+40)/h*actual.height);
 return{theme:api.get(),maxMaterialPixelError:max,meanMaterialPixelError:total/source.length,
  materialAsset:api.definition().asset.asset,frameHash:hash,frame:style(frame),
  upperMaskBounds:JSON.parse(document.querySelector('#unifiedNav44>.book-material-canvas').dataset.materialMaskBounds),navOverflow:getComputedStyle(document.getElementById('unifiedNav44')).overflow,upperMaterial:style(document.querySelector('#unifiedNav44>.book-material-canvas')),upperFrame:style(document.querySelector('#unifiedNav44>.book-frame-canvas')),
  partyFrame:style(document.querySelector('#partyBookBinding>.book-frame-canvas')),footerFrame:style(document.querySelector('#referenceControls34>.book-frame-canvas')),
  oldRim:document.querySelectorAll('#inventoryPlainLeftRim').length,oldGridRim:document.querySelectorAll('[data-forged-rim="grid.frame"]').length,
  ownerTag:frame.parentElement.tagName,ownerBackground:getComputedStyle(frame.parentElement).backgroundImage,
  apertureAlpha:actual.getContext('2d').getImageData(apertureX,apertureY,1,1).data[3],menuCoverVisibility:getComputedStyle(document.getElementById('menuCover49')).visibility};
}
function verifyMaterial(r){assert(r.maxMaterialPixelError<=1,'generated dark source pixels must be rendered unchanged');assert.match(r.materialAsset,/-material\.png$/);assert.equal(r.frame.brightness,1);assert.equal(r.frame.pieces,8);assert.equal(r.frame.filter,'none');assert.equal(r.ownerBackground,'none');assert.equal(r.ownerTag,'DIV');assert.equal(r.oldRim,0);assert.equal(r.oldGridRim,0);assert.equal(r.apertureAlpha,0);assert.equal(r.upperMaterial.brightness,1);assert.equal(r.upperMaterial.alpha,'0.8');assert.equal((r.upperMaterial.mask.match(/linear-gradient\(/g)||[]).length,2);const edges=[...r.upperMaterial.mask.matchAll(/rgba\(0,\s*0,\s*0,\s*0\) ([\d.]+)px/g)].map(m=>Number(m[1]));assert.equal(edges.length,4);[r.upperMaskBounds[0],r.upperMaskBounds[2],r.upperMaskBounds[1],r.upperMaskBounds[3]].forEach((v,i)=>assert(Math.abs(v-edges[i])<.01,'fade reaches zero at the actual material boundary'));assert.equal(r.navOverflow,'visible');assert.equal(r.upperFrame.mask,'none');assert.equal(r.upperFrame.alpha,'1');assert.equal(r.upperFrame.pieces,1);assert.equal(r.partyFrame.pieces,1);assert.equal(r.footerFrame.pieces,1);}
async function dialogue(page){
 await page.evaluate(()=>showScene('dialogue'));await page.waitForFunction(()=>document.getElementById('dialogueRuntime')?.contentWindow?.OuroborosSpeechBook);
 await page.evaluate(async()=>{await OuroborosBookCovers.syncSpeechTheme();await document.getElementById('dialogueRuntime').contentWindow.OuroborosSpeechBook.ready;});await settle(page);
 const result=await page.evaluate(()=>{
  const choice=document.querySelector('#scene-dialogue .choices'),frame=choice.querySelector('.book-frame-canvas'),material=choice.querySelector('.book-material-canvas'),bounds=frame.getBoundingClientRect(),view=document.getElementById('viewport').getBoundingClientRect();
  const speech=document.getElementById('dialogueRuntime').contentWindow.OuroborosSpeechBook;
  const alpha=c=>c.getContext('2d').getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data[3];
  return{theme:OuroborosBookCovers.get(),speech:speech.geometry(),oldChoiceFrames:choice.querySelectorAll('.reference-frame37').length,framePieces:Number(frame.dataset.framePieces),frameCenterAlpha:alpha(frame),materialCenterAlpha:alpha(material),frameZ:Number(getComputedStyle(frame).zIndex),materialZ:Number(getComputedStyle(material).zIndex),contained:bounds.left>=view.left-.1&&bounds.top>=view.top-.1&&bounds.right<=view.right+.1&&bounds.bottom<=view.bottom+.1,prompts:[...document.querySelectorAll('#dialogueSelect,#dialogueExit')].map(n=>({frame:getComputedStyle(n.querySelector('.fit52-layer')).display,material:getComputedStyle(n.querySelector('.component-book64')).display}))};
 });
 assert.equal(result.oldChoiceFrames,0);assert.equal(result.framePieces,8);assert.equal(result.frameCenterAlpha,0);assert.equal(result.materialCenterAlpha,255);assert(result.frameZ>result.materialZ);assert(result.contained);
 assert.equal(result.speech.theme,result.theme);assert.equal(result.speech.gain,1);for(const p of result.prompts){assert.equal(p.frame,'none');assert.equal(p.material,'none');}
 return result;
}
(async()=>{
 const browser=await chromium.launch({...(process.env.OUROBOROS_BROWSER?{executablePath:process.env.OUROBOROS_BROWSER}:{}),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--allow-file-access-from-files']});
 const report={version:13,themes:[],routes:[],dialogue:[],errors:[]};
 try{
  const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1,offline:true,reducedMotion:'reduce'});page.on('pageerror',e=>report.errors.push(String(e)));page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))report.errors.push(r.url()+': '+r.failure()?.errorText);});
  await page.goto('file://'+path.join(root,'PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html')+'?scene=inventory');await page.waitForFunction(()=>window.__previewDelivery?.ready,undefined,{timeout:45000});await settle(page);
  assert.equal(await page.locator('#bookBackground option').count(),7);
  for(const{id}of await page.evaluate(()=>OuroborosBookCovers.themes)){
   await page.locator('#bookBackground').selectOption(id);await page.waitForFunction(id=>OuroborosBookCovers.get()===id,id);await settle(page);
   const r=await page.evaluate(materialAndFrame);verifyMaterial(r);report.themes.push(r);
  }
  assert.equal(new Set(report.themes.map(r=>r.frameHash)).size,1,'every material uses byte-identical silver foreground pixels at the same geometry');
  for(const mode of['gamepad','keyboard','gamepad']){await page.locator('#promptMode').selectOption(mode);await settle(page);const intact=await page.locator('#referenceControls34').evaluate(n=>({materials:n.querySelectorAll('.book-material-canvas').length,frames:n.querySelectorAll('.book-frame-canvas').length,pieces:Number(n.querySelector('.book-frame-canvas')?.dataset.framePieces)}));assert.deepEqual(intact,{materials:1,frames:1,pieces:1},'prompt rebuild must preserve one whole footer frame');}
  await page.reload();await page.waitForFunction(()=>window.__previewDelivery?.ready,undefined,{timeout:45000});await settle(page);report.persistence=await page.evaluate(()=>({theme:OuroborosBookCovers.get(),toolbar:document.getElementById('bookBackground').value,settings:document.getElementById('settingsBookBackground').value}));assert.deepEqual(Object.values(report.persistence),['dusk-parchment','dusk-parchment','dusk-parchment']);
  await page.locator('#fullscreen').click();await page.waitForFunction(()=>!!document.fullscreenElement);await settle(page);
  for(const[name,index]of[['Magic',1],['Journal',4],['Stats',5],['System',6]]){await page.evaluate(i=>OuroborosUnified44.select(i),index);await settle(page);const r=await page.evaluate(()=>{const cover=document.querySelector('#menuCover49>.book-material-canvas'),frame=document.querySelector('#menuFrame48>.book-frame-canvas');return{theme:cover.dataset.bookCover,gain:Number(cover.dataset.brightness),framePieces:Number(frame.dataset.framePieces),profile:frame.dataset.frameProfile,background:getComputedStyle(frame.parentElement).backgroundImage};});assert.deepEqual(r,{theme:'dusk-parchment',gain:1,framePieces:8,profile:name==='Magic'?'magic':'default',background:'none'});if(name==='Magic'){const collision=await page.evaluate(()=>{const canvas=document.querySelector('#menuFrame48>.book-frame-canvas'),frame=canvas.getBoundingClientRect(),image=document.querySelector('.magic42-live-preview').getBoundingClientRect(),sx=canvas.width/frame.width,sy=canvas.height/frame.height,x=Math.ceil((image.left-frame.left)*sx),y=Math.ceil((image.top-frame.top)*sy),w=Math.floor(image.width*sx),h=Math.floor(image.height*sy),pixels=canvas.getContext('2d').getImageData(x,y,w,h).data;let visiblePixels=0,maxAlpha=0;for(let i=3;i<pixels.length;i+=4){maxAlpha=Math.max(maxAlpha,pixels[i]);if(pixels[i]>=16)visiblePixels++;}return{visiblePixels,maxAlpha,imageWidth:image.width,imageHeight:image.height};});assert.equal(collision.visiblePixels,0,'complete silver frame must clear the live Magic illustration');r.illustrationClearance=collision;}report.routes.push({name,...r});}
  report.dialogue.push({viewport:'full',...await dialogue(page)});
  for(const selector of['#scene-messages .sample-message','#popup']){await page.evaluate(s=>s==='#popup'?popup('Keep these settings?','The selected material stays inside the new silver frame.',()=>{}):showScene('messages'),selector);await settle(page);const r=await page.locator(selector).evaluate(n=>({legacy:n.querySelectorAll('.reference-frame37').length,pieces:Number(n.querySelector('.book-frame-canvas').dataset.framePieces),gain:Number(n.querySelector('.book-material-canvas').dataset.brightness)}));assert.deepEqual(r,{legacy:0,pieces:8,gain:1});report.routes.push({name:selector,...r});if(selector==='#popup')await page.locator('#popupNo').click();}
  await page.evaluate(()=>document.exitFullscreen());await page.setViewportSize({width:1139,height:663});await page.locator('#fullscreen').click();await page.waitForFunction(()=>!!document.fullscreenElement);await page.evaluate(()=>{showScene('inventory');OuroborosUnified44.select(0);});await settle(page);const compact=await page.evaluate(materialAndFrame);verifyMaterial(compact);report.compact=compact;report.dialogue.push({viewport:'compact',...await dialogue(page)});
  assert.deepEqual(report.errors,[]);report.passed=true;
 }finally{if(output){fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2));}await browser.close();}
 console.log(JSON.stringify({passed:report.passed,themes:report.themes.length,routes:report.routes.length,dialogue:report.dialogue.length,errors:report.errors}));
})().catch(e=>{console.error(e);process.exitCode=1;});
