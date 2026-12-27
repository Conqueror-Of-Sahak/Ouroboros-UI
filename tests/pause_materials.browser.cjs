/* Run against the extracted offline previews. Chromium is optional via CHROMIUM_PATH. */
const assert=require('node:assert/strict'),path=require('node:path'),{fileURLToPath,pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const dir=path.resolve(__dirname,'../PC-Preview');
const url=name=>pathToFileURL(path.join(dir,name)).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [edition,width,height,dpr] of [['Silver',1280,720,1],['Crimson',1920,1080,1],['Silver',3840,2160,1]]){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
   const faults=[];page.on('pageerror',e=>faults.push(e.message));
   await page.addInitScript(()=>{
    const request=Element.prototype.requestFullscreen;window.fullscreenCalls=0;
    Element.prototype.requestFullscreen=function(...args){window.fullscreenCalls++;return request.apply(this,args);};
   });
   const waitMaterial=t=>page.waitForFunction(m=>document.documentElement.dataset.material===m.toLowerCase()&&window.OuroborosUnified44,t);
   await page.goto(url('Ouroboros_'+edition+'_Fix62_PC_Preview.html')+'?scene=main');
   await waitMaterial(edition);await page.evaluate(()=>document.fonts.ready);
   const canvas=()=>page.locator('#viewport').evaluate(n=>[n.clientWidth,n.clientHeight]);
   const before=await canvas();
   await page.locator('#screenNav [data-screen="inventory"]').click();
   await page.waitForFunction(()=>OuroborosUnified44.activeIndex()===0);
   assert.deepEqual(await canvas(),before);
   assert(await page.locator('#screenNav').isVisible());assert(await page.locator('#reviewEditionR7').isVisible());
   assert.deepEqual(await page.evaluate(()=>[fullscreenCalls,!!document.fullscreenElement]),[0,false]);
   assert.equal(await page.getByRole('button',{name:/turn character (left|right)/i}).count(),0);
   assert.deepEqual(await page.locator('#reviewEditionR7 option').allTextContents(),['Silver (Recommended)','Crimson']);
   await page.locator('#fullscreen').click();
   await page.waitForFunction(()=>document.fullscreenElement===document.getElementById('viewer'));
   await page.evaluate(()=>document.exitFullscreen());assert.equal(await page.evaluate(()=>fullscreenCalls),1);
   for(const [i,name] of ['journal','stats','system'].entries()){
    await page.locator('#unifiedNav44 [role=tab]').nth(i+4).click();
    await page.waitForFunction(n=>document.querySelector('.folio59')?.dataset.folio===n,name);
    // General Stats appears on the right in Journal, in the middle when
    // selected and on the left in System. Test the actual painted label boxes.
    const shadow=await page.locator('#unifiedNav44').evaluate(async nav=>{
     const box=nav.getBoundingClientRect(),paint=getComputedStyle(nav,'::before');
     const texture=new Image();texture.src=paint.backgroundImage.slice(5,-2);await texture.decode();
     const start=box.left+parseFloat(paint.left),width=parseFloat(paint.width);
     const inset=145*box.width/1049.6;
     const labels=[...nav.querySelectorAll('.shoulder44 span,.shoulder44 kbd,.menu-title45,.active-emblem47,.neighbour-emblem')];
     const inside=labels.every(el=>{
      const r=el.getBoundingClientRect();
      return r.left>=start+inset && r.right<=start+width-inset;
     });
     return {src:texture.src,size:[texture.naturalWidth,texture.naturalHeight],inside};
    });
    assert(shadow.inside,'A tab label is outside the shaded center in '+edition+' '+name);
    assert.deepEqual(shadow.size,[2099,240]);
    assert.equal(shadow.src.includes('/material-crimson/'),edition==='Crimson');
    if(i===0){
     // A data URL lets the browser inspect the actual offline PNG on file://.
     const encoded=readFileSync(fileURLToPath(shadow.src)).toString('base64');
     const fade=await page.evaluate(async data=>{
      const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
      const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      const rgba=ctx.getImageData(0,0,c.width,c.height).data;
      const alpha=(x,y)=>rgba[4*(Math.round(y*(c.height-1))*c.width+Math.round(x*(c.width-1)))+3];
      return {black:rgba.every((v,k)=>k%4===3||v===0),edges:[alpha(0,.57),alpha(1,.57),alpha(.5,0),alpha(.5,1)],
              center:alpha(.5,.57),sides:[alpha(.25,.57),alpha(.75,.57)],below:alpha(.5,.8)};
     },encoded);
     assert(fade.black);assert.deepEqual(fade.edges,[0,0,0,0]);
     assert(fade.center>105&&fade.center<170);
     assert([...fade.sides,fade.below].every(a=>a>0&&a<fade.center));
    }
    const art=await page.locator('.folio59').evaluate(async n=>{
     const background=getComputedStyle(n,'::before').backgroundImage;
     const img=new Image();img.src=background.slice(5,-2);await img.decode();
     const emblem=document.querySelector('#unifiedNav44 .active-emblem47');await emblem.decode();
     return {art:new URL(img.src).pathname,emblem:new URL(emblem.src).pathname,extent:[img.naturalWidth,img.naturalHeight],material:n.dataset.material};
    });
    assert.equal(art.material,edition.toLowerCase());
    assert(art.art.endsWith('/r59/'+(edition==='Crimson'?'crimson/':'')+name+'.png'));
    assert.equal(art.emblem.includes('/material-crimson/'),edition==='Crimson');
    assert.deepEqual(art.extent,[1672,i===1?307:308]);
   }
   const other=edition==='Silver'?'Crimson':'Silver';
   await page.locator('#reviewEditionR7').selectOption(other.toLowerCase());await waitMaterial(other);
   await page.waitForFunction(()=>OuroborosUnified44.activeIndex()===6&&document.querySelector('.folio59')?.dataset.material===document.documentElement.dataset.material);
   assert.equal(await page.evaluate(()=>fullscreenCalls),0);
   assert.deepEqual(faults,[]);
   console.log(edition,width+'×'+height,'windowed Inventory, manual fullscreen, two finishes, three folios, tab-preserving switch passed');
   await page.close();
  }
  const page=await browser.newPage();
  await page.goto(url('Ouroboros_Ultra_Silver_Fix62_PC_Preview.html')+'?edition=ultraSilver&scene=pause&tab=stats');
  await page.waitForFunction(()=>document.documentElement.dataset.material==='silver'&&window.OuroborosUnified44?.activeIndex()===5);
  assert(new URL(page.url()).pathname.endsWith('/Ouroboros_Silver_Fix62_PC_Preview.html'));
  await page.goto(url('FOMOD-Previews.html'));assert.deepEqual(await page.locator('#material option').allTextContents(),['Silver (Recommended)','Crimson']);
  await page.selectOption('#feature','material');assert.equal(await page.locator('#choice option').count(),2);
  for(const id of ['ultra-silver','crimson']){await page.selectOption('#choice',id);await page.locator('#preview').evaluate(n=>n.decode());}
  await page.close();console.log('Legacy Silver bookmarks and both installer gallery previews passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
