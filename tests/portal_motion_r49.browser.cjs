const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.argv[2],args:['--no-sandbox','--disable-gpu','--allow-file-access-from-files']});
try{const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'no-preference'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(path.resolve(__dirname,'../PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html')).href+'?scene=main');
await page.waitForFunction(()=>window.OuroborosTitle17?.state.loaded&&window.OuroborosCaustics37?.state().textureReady);
const states=await page.evaluate(()=>{const t=OuroborosTitle17,caustic=OuroborosCaustics37;
 caustic.pause();function sample(ms){caustic.seek(ms);const cv=document.querySelector('#titleReference35>.water-caustics37');
  if(!cv)return null;const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
  let sum=0,hash=2166136261;for(let i=3;i<d.length;i+=4){sum+=d[i];hash=Math.imul(hash^d[i],16777619);}return [sum,hash];}
 t.seek(2000);const letter=document.querySelector('#titleLetters17'),brand=document.querySelector('#titleBrand36');
 const first=[letter.style.filter,brand.hidden];const a=sample(1200),b=sample(7700);
 t.seek(4600);const mid=[brand.hidden,brand.style.filter];t.seek(6005);caustic.play();
 return {first,mid,a,b,phase:t.state.phase};
});assert(states.first[0].includes('url')&&states.first[1]);assert(!states.mid[0]&&states.mid[1].includes('url'));assert.equal(states.phase,'ready');assert(states.a&&states.b&&states.a[0]>0&&states.b[0]>0&&states.a[1]!==states.b[1],JSON.stringify(states));
await page.keyboard.down('Enter');await page.waitForFunction(()=>{
 const opacity=Number(getComputedStyle(document.querySelector('#titleReference35')).opacity);
 return OuroborosTitle17.state.phase==='exiting'&&opacity>.1&&opacity<.95;});
const middle=await page.evaluate(()=>({title:document.querySelector('#titleLetters17').style.filter,
 base:getComputedStyle(document.querySelector('#mainArt')).visibility,
 under:getComputedStyle(document.querySelector('#mainArt')).backgroundImage}));
assert.equal(middle.title,'');assert.equal(middle.base,'visible');assert(middle.under.includes('r51/portal-book'));
await page.keyboard.up('Enter');await page.waitForFunction(()=>OuroborosTitle17.state.phase==='menu'&&!OuroborosMorph62.state.active);
await page.locator('[data-main="load"]').click();await page.waitForFunction(()=>!document.getElementById('mainLoad').hidden&&!OuroborosMorph62.state.active);
assert(await page.locator('#titleMainLogo20').isVisible());assert.deepEqual(errors,[]);console.log('Live title and delayed second line, changing caustic pixels, start handoff and Load action passed.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
