const {chromium}=require('playwright'),{PNG}=require('pngjs');
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.OUROBOROS_BROWSER||'/tmp/ouroboros-qa-browser/headless-chromium-fast',args:['--no-sandbox','--allow-file-access-from-files','--disable-dev-shm-usage']});
 const results=[];
 try{for(const theme of ['Silver','Crimson']){
  const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1,offline:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('file://'+path.resolve(__dirname,'../PC-Preview/Ouroboros_'+theme+'_Fix62_PC_Preview.html')+'?scene=messages');
  await page.waitForFunction(()=>window.__previewDelivery?.ready,{timeout:45000});
  await page.locator('#fullscreen').click();await page.evaluate(()=>document.fonts.ready);
  await page.waitForFunction(()=>!document.getElementById('screen').hasAttribute('aria-busy'));
  const panel=page.locator('.sample-message');
  await page.locator('#messageNo').hover();await page.waitForTimeout(350);
  const before=PNG.sync.read(await panel.screenshot());
  const regions=await panel.evaluate(e=>{
   const box=e.getBoundingClientRect();
   return {w:box.width,h:box.height,buttons:[...e.querySelectorAll('.keyline>button')].map(b=>{
    const r=b.getBoundingClientRect(),scale=r.width/b.offsetWidth,inset=8*scale;
    return {left:r.left-box.left+inset,top:r.top-box.top+inset,right:r.right-box.left-inset,bottom:r.bottom-box.top-inset};
   })};
  });
  await page.locator('#messageYes').hover();await page.waitForTimeout(350);
  const face=await page.locator('#messageYes').evaluate(e=>{const s=getComputedStyle(e,'::after');return {display:s.display,opacity:s.opacity}});
  assert.equal(face.display,'block');assert.equal(face.opacity,'1');
  const after=PNG.sync.read(await panel.screenshot());
  assert.equal(before.width,after.width);assert.equal(before.height,after.height);
  let inside=0,outside=0;const unexpected=[];
  for(let y=0;y<before.height;y++)for(let x=0;x<before.width;x++){
   const i=(y*before.width+x)*4;
   if(Math.max(...[0,1,2].map(c=>Math.abs(before.data[i+c]-after.data[i+c])))<4)continue;
   // One physical pixel tolerance accounts for rasterized clip edges.
   const px=(x+.5)*regions.w/before.width,py=(y+.5)*regions.h/before.height;
   if(regions.buttons.some(r=>px>=r.left-1&&px<=r.right+1&&py>=r.top-1&&py<=r.bottom+1))inside++;
   else{outside++;if(unexpected.length<5)unexpected.push([x,y]);}
  }
  assert(inside>15000,'selection must visibly highlight the face, not only its text');
  assert.equal(outside,0,theme+' changed pixels outside the inner face: '+JSON.stringify(unexpected));
  assert.deepEqual(errors,[]);
  if(process.env.OUROBOROS_CAPTURE_DIR){
   fs.mkdirSync(process.env.OUROBOROS_CAPTURE_DIR,{recursive:true});await page.mouse.move(1,1);
   await page.screenshot({path:path.join(process.env.OUROBOROS_CAPTURE_DIR,'Ouroboros_R60_2K_'+theme+'_Inner_Button_Highlight.png')});
  }
  results.push({theme,changed_inside:inside,changed_outside:outside});await page.close();
 }}finally{await browser.close()}
 console.log(JSON.stringify(results,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
