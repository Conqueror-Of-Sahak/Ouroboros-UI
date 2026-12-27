const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [chrome,proof]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({executablePath:path.resolve(chrome),args:['--no-sandbox','--allow-file-access-from-files','--disable-gpu','--disable-dev-shm-usage']});
try{
 if(proof)fs.mkdirSync(proof,{recursive:true});
 for(const [skin,width,height] of [['Ultra_Silver',1280,720],['Silver',1920,1080],['Crimson',2560,1440]]){
  const page=await b.newPage({viewport:{width,height},reducedMotion:'no-preference'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const file=path.resolve(__dirname,'../PC-Preview','Ouroboros_'+skin+'_Fix62_PC_Preview.html');await page.goto(pathToFileURL(file).href+'?scene=main');
  await page.waitForFunction(()=>OuroborosTitle17.state.loaded&&OuroborosCaustics37.state().textureReady);
  await page.evaluate(()=>OuroborosTitle17.seek(6050));await page.waitForFunction(()=>OuroborosTitle17.state.phase==='ready');
  assert((await page.locator('#titleReference35 .portal-image49').getAttribute('src')).includes('intro-book'));
  await page.keyboard.press('Enter');await page.waitForFunction(()=>OuroborosTitle17.state.phase==='menu'&&!OuroborosMorph62.state.active);await page.evaluate(()=>document.fonts.ready);
  await page.waitForFunction(()=>getComputedStyle(document.getElementById('mainArt')).backgroundImage.includes('portal-book'));
  const energy=await page.evaluate(()=>{
   const engine=OuroborosCaustics37;engine.pause();
   function pixels(t){engine.seek(t);const cv=document.querySelector('#scene-main>.water-caustics37'),ctx=cv.getContext('2d');const w=cv.width,h=cv.height;
    return [[.58,.06,.38,.40],[.60,.52,.36,.40]].map(([x,y,a,b])=>ctx.getImageData(w*x,h*y,w*a,h*b).data);}
   const a=pixels(2200),c=pixels(8300);return a.map((d,i)=>{let changes=0,delta=0;for(let j=3;j<d.length;j+=4){let diff=Math.abs(d[j]-c[i][j]);delta+=diff;if(diff>=2)changes++;}
   return [changes/(d.length/4),delta/(d.length/4)];});
  });assert(energy.every(([frac,delta])=>frac>.025&&delta>.2),JSON.stringify(energy));
  if(proof&&skin==='Ultra_Silver'){for(const t of [2200,8300]){await page.evaluate(v=>OuroborosCaustics37.seek(v),t);await page.locator('#screen').screenshot({path:path.join(proof,'main-'+t+'.png')});}}
  const load=page.locator('[data-main="load"]');await load.focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>!document.querySelector('#mainLoad').hidden&&!OuroborosMorph62.state.active);
  await page.waitForTimeout(370);assert(await load.evaluate(n=>n.hasAttribute('data-locked-r51')&&getComputedStyle(n.querySelector('.portal-gem49')).opacity==='1'));
  await page.locator('#mainSaves button').nth(2).click();await page.waitForFunction(()=>document.getElementById('savePlace').textContent==='Riverwood');
  await page.locator('#mainSaves button').nth(2).press('ArrowDown');await page.waitForFunction(()=>document.getElementById('shotName').textContent==='Helgen Keep');
  const box=await page.evaluate(()=>{const R=n=>document.querySelector(n).getBoundingClientRect(),win=R('#mainLoad'),list=R('#mainSaves'),shot=R('.save-shot'),details=R('.save-detail'),foot=R('#mainLoad .keyline'),screen=R('#screen'),nav=R('[data-main="load"] .portal-label49');
   return [win.left-nav.right,shot.left-list.right,details.left-shot.right,screen.right-win.right,foot.top-Math.max(details.bottom,shot.bottom),win.bottom-foot.bottom];});
  assert(box.every(n=>n>=1),JSON.stringify(box));
  await page.locator('#characters').click();await page.waitForFunction(()=>document.querySelector('#mainSaves button').textContent==='DOVAHKIIN');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#mainSaves button').count(),16);
  if(proof&&skin==='Ultra_Silver')await page.locator('#screen').screenshot({path:path.join(proof,'load-final.png')});
  await page.locator('#loadBack').click();await page.waitForFunction(()=>document.querySelector('#mainLoad').hidden&&!OuroborosMorph62.state.active);assert.equal(await load.getAttribute('data-locked-r51'),null);
  for(const id of ['settings','new','quit']){
   const btn=page.locator('[data-main="'+id+'"]');await btn.click();
   await page.waitForFunction(s=>document.querySelector('[data-main="'+s+'"]').hasAttribute('data-locked-r51'),id);
   await page.waitForFunction(()=>!OuroborosMorph62.state.active);await page.waitForTimeout(370);assert.equal(await btn.locator('.portal-gem49').evaluate(n=>getComputedStyle(n).opacity),'1');
   if(id==='settings')await page.keyboard.press('Escape');else await page.locator('#popupNo').click();
   await page.waitForFunction(s=>!document.querySelector('[data-main="'+s+'"]').hasAttribute('data-locked-r51')&&!OuroborosMorph62.state.active,id,{timeout:8000}).catch(async err=>{throw new Error(id+' cancel '+JSON.stringify(await page.evaluate(()=>({popup:document.getElementById('popup').hidden,prefs:document.getElementById('portalSettings49').hidden,phase:OuroborosMorph62.state.phase,owner:document.querySelector('[data-locked-r51]')?.dataset.main})))+' '+err);});
  }
  assert.deepEqual(errors,[]);console.log(skin,width+'x'+height,'save selection, live details, character list, back, confirmation owner glows; right-half caustic coverage',JSON.stringify(energy));await page.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
