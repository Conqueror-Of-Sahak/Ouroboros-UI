/* Run against the two shipped offline previews. CHROMIUM_PATH selects a local browser. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const icons=['inventory','magic','perks','map','journal','stats','system'];
const names=['Inventory','Magic','Perk Tree','Map','Journal','General Stats','System'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const edition of ['Silver','Crimson']){
   const page=await browser.newPage({viewport:{width:1440,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.resolve(__dirname,'../PC-Preview/Ouroboros_'+edition+'_Fix62_PC_Preview.html')).href+'?scene=inventory';
   await page.goto(url);await page.waitForFunction(()=>window.OuroborosUnified44?.activeIndex()===0);await page.evaluate(()=>document.fonts.ready);
   const picker=page.locator('#fogStyle62');assert(await picker.isVisible());
   assert.deepEqual(await picker.locator('option').allTextContents(),['Smooth fade','Black fog']);assert.equal(await picker.inputValue(),'off');
   // Check the measured artwork and hit targets rather than just the styles.
   for(let index=0;index<7;index++){
    await page.evaluate(i=>OuroborosUnified44.select(i),index);
    await page.waitForFunction(()=>!document.querySelector('[data-tab-ghost]'));
    const layout=await page.locator('#unifiedNav44').evaluate(async nav=>{
     const result=[];
     for(const [container,icon,text] of [[nav,'.active-emblem47','.menu-title45'],[nav.querySelector('.prev'),'.neighbour-emblem','.shoulder-caption span'],[nav.querySelector('.next'),'.neighbour-emblem','.shoulder-caption span']]){
      const image=container.querySelector(icon),label=container.querySelector(text);await image.decode();
      const a=image.getBoundingClientRect(),b=label.getBoundingClientRect(),rect=nav.getBoundingClientRect(),u=rect.width/1049.6;
      result.push({icon:image.src.split('/').pop(),text:label.textContent.toLowerCase(),center:Math.abs((a.left+a.width/2)-(b.left+b.width/2)),gap:b.top-a.bottom,size:a.width/u,natural:image.naturalWidth});
     }return result;
    });
    for(const [j,entry] of layout.entries()){
     const k=(index+[0,-1,1][j]+7)%7;
     assert.equal(entry.icon,icons[k]+'.png');assert.equal(entry.text,names[k].toLowerCase());
     assert(entry.center<1.5 && entry.gap>0 && entry.natural===192 && entry.size>(j?45:56),JSON.stringify({index,j,entry}));
    }
   }
   // Only the current selection is semantic. Old painted layers are inert.
   for(const mode of ['off','black']){
    await picker.selectOption(mode);let previous=6;
    for(const next of [0,1,2,3,4,5,6,6]){
     const r=await page.evaluate(async i=>{
      const priorCount=OuroborosMorph62.state.transitions;OuroborosUnified44.select(i);await new Promise(requestAnimationFrame);
      const effects=document.getAnimations().filter(a=>[180,360].includes(a.effect?.getTiming().duration));
      const owned=effects.filter(a=>!a.effect.target.closest('#unifiedNav44'));
      const stable=effects.some(a=>a.effect.target.matches('#viewport,#menuWindow48,#forgedHousing,#unifiedNav44,kbd,#worldStage65,[data-shared-window-art]'));
      return {active:OuroborosUnified44.activeIndex(),effects:effects.length,owned:owned.length,duration:owned.map(a=>a.effect.getTiming().duration),stable,ink:document.querySelectorAll('[data-tab-ink]').length,delta:OuroborosMorph62.state.transitions-priorCount};
     },next);
     assert.equal(r.active,next);assert.equal(r.stable,false);
     if(next===previous||[2,3].includes(next)||[2,3].includes(previous))assert.equal(r.effects+r.ink+r.delta,0,JSON.stringify({previous,next,r}));
     else {assert(r.owned>0&&r.delta===1);assert(r.duration.every(n=>n===(mode==='off'?180:360)));assert.equal(r.ink>0,mode==='black');}
     previous=next;
     await page.waitForFunction(()=>!document.querySelector('[data-tab-ink],[data-tab-ghost]')&&!document.getAnimations().some(a=>[180,360].includes(a.effect?.getTiming().duration)));
    }
   }
   await page.evaluate(()=>{for(const i of [0,1,6,0,5,2])OuroborosUnified44.select(i);});
   assert.deepEqual(await page.evaluate(()=>[OuroborosUnified44.activeIndex(),document.querySelectorAll('[data-tab-ghost],[data-tab-ink]').length]),[2,0]);
   await page.reload();await page.waitForFunction(()=>window.OuroborosUnified44?.activeIndex()===0);assert.equal(await picker.inputValue(),'black');
   await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>OuroborosUnified44.select(1));
   assert.equal(await page.evaluate(async()=>{await new Promise(requestAnimationFrame);return document.querySelectorAll('[data-tab-ghost],[data-tab-ink]').length;}),0);
   await page.evaluate(()=>OuroborosMorph62.setFog('white'));assert.equal(await picker.inputValue(),'off');
   assert.deepEqual(errors,[]);console.log(edition+' passed icon alignment, both effects, stable chrome, instant world routes, rapid navigation and reduced motion.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
