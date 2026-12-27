/* Exercise shipped file:// pages. Usage: node tests/inventory_journal_r55.browser.cjs CHROME R54_SOURCE PROOF_DIR */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [chrome,base,out]=process.argv.slice(2),root=path.resolve(__dirname,'..');
const dest=path.resolve(out);fs.mkdirSync(dest,{recursive:true});
const idle=(p,index)=>p.waitForFunction(i=>OuroborosUnified44.activeIndex()===i&&!OuroborosMorph62.state.active,index,{timeout:18000});
const go=async(p,index)=>{await p.evaluate(i=>OuroborosUnified44.select(i),index);await idle(p,index);};
async function open(b,dir,skin,options={}){
    const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:options.reduce?'reduce':'no-preference'});
    if(options.fallback)await p.addInitScript(()=>Object.defineProperty(document,'startViewTransition',{value:undefined}));
    await p.goto(pathToFileURL(path.join(dir,'PC-Preview','Ouroboros_'+skin+'_Fix62_PC_Preview.html')).href+'?scene=inventory');
    await p.waitForFunction(()=>document.querySelector('.r52-host')?.shadowRoot?.querySelector('.sheet')?.naturalWidth>=640);
    await p.evaluate(()=>document.fonts.ready);await idle(p,0);return p;
}
const inventoryData=()=>{const board=document.querySelector('#board');const box=n=>[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight];
 return {board:box(board),locked:board.querySelectorAll('.locked-cell').length,gridItems:[...board.querySelectorAll('.bag-item')].map(n=>[n.dataset.itemIndex,...box(n)]),
 slots:[...document.querySelectorAll('#equipment .slot42')].map(n=>[n.dataset.slot,...box(n)])};};
async function plateProof(p,skin){
 const r=await p.evaluate(()=>{const b=document.querySelector('#board'),plate=document.querySelector('#gridPlate55'),c=n=>getComputedStyle(n).backgroundImage;
  return {board:[b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight],plate:[plate.offsetLeft,plate.offsetTop,plate.offsetWidth,plate.offsetHeight],
   grounds:[c(plate),...[...document.querySelectorAll('#equipment .slot42 .square42')].map(n=>getComputedStyle(n,'::before').backgroundImage)],members:OuroborosParty43.roster.length,headings:[...document.querySelectorAll('.r55-heading')].map(n=>n.innerText.trim()),
   relief:document.querySelector('.r57-base')?.getAttribute('aria-hidden'),removed:document.querySelector('.r55-inspect')===null};});
 assert.deepEqual(r.board,r.plate);assert.equal(r.grounds.length,11);if(skin==='Ultra_Silver'){assert.equal(new Set(r.grounds).size,11);assert.match(r.grounds[0],/r58\/backpack(?:-hd)?\.png/);}else{assert.equal(new Set(r.grounds).size,1);assert.match(r.grounds[0],/r55\/grid-silver\.png/);}
 assert.match(r.headings.join(' '),/Backpack[\s\S]*74\s*\/\s*132[\s\S]*Party[\s\S]*1\s*\//i);assert.equal(r.headings[1].split('/').pop().trim(),String(r.members));
 assert(r.relief==='true'&&r.removed);await p.locator('#board .bag-item').last().dispatchEvent('pointerover');
 assert.equal(await p.locator('.r57-base').innerText(),'');
 await p.locator('#screen').screenshot({path:path.join(dest,skin+'-inventory55.png')});return r;
}
async function sample(p,index,mode){
 await p.evaluate(i=>OuroborosUnified44.select(i),index);
 // Freeze on the first animation frame, before browser/driver round trips.
 await p.waitForFunction(()=>{if(OuroborosMorph62.state.phase!=='entering')return false;OuroborosMorph62.seek(.25);return true;});
 const values=[];
 for(const position of [.25,.5,.75]){
  const snap=await p.evaluate(t=>{
   OuroborosMorph62.seek(t);
   const dig=id=>{const f=document.getElementById(id);return [+f.querySelector('feFuncA').getAttribute('intercept'),+f.querySelector('[result="rising"]').getAttribute('dy')];};
   const fixed=['#menuWindow48','#menuFrame48','#menuCover49','#unifiedNav44','#gridPlate55'].map(n=>document.querySelector(n)).filter(Boolean);
   return {time:OuroborosMorph62.state.phaseDuration,hud:OuroborosMorph62.state.hudTiming,inc:dig('menu-morph62-in'),out:dig('menu-morph62-out'),
    capture:!!document.documentElement.classList.contains('journal-pass55'),fixed:fixed.every(n=>!n.hasAttribute('data-morph-component')&&!n.style.viewTransitionName&&!n.style.filter.includes('menu-morph62'))};
  },position);
  assert(snap.hud&&snap.fixed,JSON.stringify(snap));assert.equal(snap.capture,mode==='compositor');values.push([snap.time,...snap.inc,...snap.out].map(v=>Math.round(v*100000)/100000));
 }
 await p.evaluate(()=>OuroborosMorph62.finishEntry());await idle(p,index);
 assert.equal(await p.locator('[data-morph-ghost],[style*="view-transition-name: oui55"]').count(),0);return values;
}
async function saveList(p){
 await go(p,6);const list=p.locator('#pauseRight .save-list'),rows=list.locator('button');
 await p.waitForFunction(()=>document.querySelector('.r55-save-rail')?.offsetHeight>0);
 const layout=await list.evaluate(n=>({x:getComputedStyle(n).overflowX,client:n.clientWidth,scroll:n.scrollWidth,vert:n.scrollHeight>n.clientHeight,
  ornament:getComputedStyle(n.querySelector('.selectable.active .selection48-border')).display}));
 assert.equal(layout.scroll,layout.client);assert.equal(layout.x,'hidden');assert(layout.vert&&layout.ornament==='none');
 const rail=p.locator('.r55-save-rail>i');await rows.first().focus();await p.keyboard.press('End');
 await p.waitForFunction(()=>document.querySelector('#pauseRight .save-list').scrollTop>0&&parseFloat(document.querySelector('.r55-save-rail>i').style.top)>0);
 assert(await rows.last().evaluate(n=>n===document.activeElement));await p.keyboard.press('Home');await p.waitForFunction(()=>document.querySelector('#pauseRight .save-list').scrollTop===0);
 await list.hover();await p.mouse.wheel(0,180);await p.waitForFunction(()=>document.querySelector('#pauseRight .save-list').scrollTop>0);
 assert(await rail.isVisible());await p.locator('#pauseRight').screenshot({path:path.join(dest,'save-controls-r55.png')});
}
(async()=>{
 const b=await chromium.launch({executablePath:path.resolve(chrome),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  const old=await open(b,path.resolve(base),'Ultra_Silver');const oldGrid=await old.evaluate(inventoryData);
  assert(oldGrid.locked>0&&oldGrid.gridItems.length>0&&oldGrid.slots.length===10);
  await go(old,4);const original=await sample(old,5,'journal');await old.close();
  for(const skin of ['Ultra_Silver','Silver','Crimson']){
   const p=await open(b,root,skin),errors=[];p.on('pageerror',e=>errors.push(e.message));
   assert.deepEqual(await p.evaluate(inventoryData),oldGrid);const info=await plateProof(p,skin);
   const cover=()=>p.locator('#menuCover49').evaluate(n=>getComputedStyle(n).backgroundImage);
   const paper=await cover();assert.match(paper,skin==='Ultra_Silver'?/r58\/cover(?:-hd)?\.png/:/art-r54\/pause-cover\.png/);
   assert.deepEqual(await sample(p,1,'compositor'),original);assert.equal(await cover(),paper);
   assert.deepEqual(await sample(p,0,'compositor'),original);
   await go(p,4);assert.equal(await p.locator('.pause-shell').evaluate(n=>getComputedStyle(n).backgroundImage),skin==='Ultra_Silver'?'none':paper);assert.equal(await cover(),paper);
   assert.deepEqual(await sample(p,5,'journal'),original);await saveList(p);
   assert.deepEqual(errors,[]);await p.close();console.log(skin,'Journal samples match, ten equipment plates, preserved layout, fitted base and keyboard/wheel OK',JSON.stringify(info.board));
  }
  const fallback=await open(b,root,'Silver',{fallback:true});
  assert.deepEqual(await sample(fallback,1,'fallback'),original);await fallback.close();
  const reduced=await open(b,root,'Crimson',{reduce:true});const n=await reduced.evaluate(()=>OuroborosMorph62.state.dispatches);
  await go(reduced,1);assert.equal(await reduced.evaluate(()=>OuroborosMorph62.state.dispatches),n+1);assert.equal(await reduced.locator('[data-morph-ghost]').count(),0);await reduced.close();
  console.log('Journal filter samples',JSON.stringify(original),'fallback and reduced motion passed');
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
