/* Run with the exported desktop HTML and a local Chromium executable. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');const [chromePath,proof]=process.argv.slice(2);
const root=path.resolve(__dirname,'..'),dir=proof&&path.resolve(proof);
(async()=>{const b=await chromium.launch({executablePath:chromePath,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--allow-file-access-from-files']});try{
 if(dir)fs.mkdirSync(dir,{recursive:true});
 for(const [skin,w,h] of [['Ultra_Silver',1280,720],['Silver',2560,1440],['Crimson',1920,1080]]){
  const page=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));const url=pathToFileURL(path.join(root,'PC-Preview','Ouroboros_'+skin+'_Fix62_PC_Preview.html')).href;
  await page.goto(url+'?scene=inventory');
  await page.waitForFunction(()=>window.__previewDelivery?.ready&&current==='inventory'&&window.OuroborosConcept43?.state()?.archReady&&!OuroborosMorph62.state.active);
  await page.evaluate(()=>document.fonts.ready);
  const sizes=await page.evaluate(()=>{
   const $=s=>document.querySelector(s),rect=n=>n.getBoundingClientRect();
   const nav=$('#unifiedNav44'),title=rect($('.menu-title45')),emblem=rect($('.active-emblem47')),dots=rect($('.unified-tabs44'));
   const sheet=$('.r52-host'),sr=sheet.shadowRoot,b=rect(sheet),photo=rect(sr.querySelector('.portrait')),name=rect(sr.querySelector('[data-field=name]')),xp=rect(sr.querySelector('[data-bar=xp]'));
   const cap=rect(sr.querySelector('[data-field=carry]')),frame=rect(sr.querySelector('button[data-place="carry.frame"]'));
   const rows=['regen_health','regen_magicka','regen_stamina'].map(k=>{
    const symbol=rect(sr.querySelector('[data-place="'+k+'.icon"]')),val=rect(sr.querySelector('[data-field="'+k+'"]'));return [b.left+(186-68)*b.width/640-symbol.right,val.left-symbol.right];});
   return {tabFont:parseFloat(getComputedStyle($('.menu-title45')).fontSize),profileClear:[photo.top-name.bottom,xp.top-photo.bottom],
    navScroll:nav.scrollHeight-nav.clientHeight,titleGap:title.left-emblem.right,dotGap:dots.top-Math.max(emblem.bottom,title.bottom),rows,carry:[cap.left-frame.left,frame.right-cap.right],
    cover:getComputedStyle($('#menuCover49')).backgroundImage,player:getComputedStyle($('.party43-tab[data-actor="player"] .photo')).backgroundImage,portrait:getComputedStyle(sr.querySelector('.portrait')).backgroundImage};
  });assert(sizes.navScroll<=1&&sizes.titleGap>=1&&sizes.dotGap>=1,JSON.stringify(sizes));assert.equal(sizes.tabFont,20);
  assert(sizes.profileClear.every(v=>v>1));assert(sizes.rows.every(r=>r.every(x=>x>=2)));assert(sizes.carry.every(x=>x>1));
  assert(sizes.cover.includes('norse_book_cover_r49'));assert(sizes.player.includes('ouroboros_r47'));assert(sizes.portrait.includes('sample-portrait'));
  for(const dest of [1,2,3,4,5,6,0]){await page.evaluate(i=>OuroborosUnified44.select(i),dest);await page.waitForFunction(i=>OuroborosUnified44.activeIndex()===i&&!OuroborosMorph62.state.active,dest);assert(await page.locator('#menuCover49').isVisible());}
  if(dir&&skin==='Ultra_Silver')await page.locator('#screen').screenshot({path:path.join(dir,'inventory.png')});
  await page.goto(url+'?scene=main');await page.waitForFunction(()=>window.__previewDelivery?.ready&&window.OuroborosTitle17?.state.loaded&&current==='main');await page.evaluate(()=>OuroborosTitle17.seek(6050));
  await page.waitForFunction(()=>OuroborosTitle17.state.phase==='ready');assert((await page.locator('#titleLetters17 img').getAttribute('src')).includes('portal_word'));assert((await page.locator('#titleBrand36 img').getAttribute('src')).includes('portal_kicker'));
  assert.equal(await page.locator('#titlePrompt17').isVisible(),true);
  assert.equal(await page.locator('#titlePrompt17').textContent(),'Press a key to start');
  assert((await page.locator('#titleReference35 img').getAttribute('src')).includes('intro-book'));
  if(dir&&skin==='Ultra_Silver')await page.locator('#screen').screenshot({path:path.join(dir,'intro.png')});
  await page.keyboard.press('Enter');await page.waitForFunction(()=>OuroborosTitle17.state.phase==='menu'&&!OuroborosMorph62.state.active);
  const cols=await page.locator('#scene-main .main-actions button').evaluateAll(els=>els.map(n=>n.querySelector('.portal-label49')?.textContent));assert.deepEqual(cols,['Continue','New Game','Load','Settings','Quit']);
  assert.equal(await page.locator('#titleMainLogo20 img').isVisible(),true);
  assert.equal(await page.locator('#mainArt').evaluate(n=>getComputedStyle(n).visibility),'visible');
  assert.equal(await page.locator('#scene-main>.review-background-r7').isVisible(),false);
  assert(await page.locator('#mainArt').evaluate(n=>getComputedStyle(n).backgroundImage.includes('r51/portal-book')));
  await page.locator('[data-main="continue"]').focus();
  assert.equal(await page.locator('[data-main="continue"] .portal-gem49').evaluate(n=>getComputedStyle(n).visibility),'visible');
  assert(await page.locator('[data-main="settings"]').evaluate(n=>[...n.childNodes].every(c=>c.nodeType!==Node.TEXT_NODE||!c.textContent.trim())));

  await page.locator('[data-main="settings"]').click();assert(await page.locator('#portalSettings49').isVisible());await page.locator('#portalSettings49 button').first().click();assert(await page.locator('#scene-main').evaluate(n=>n.hasAttribute('data-portal-captions-off')));await page.keyboard.press('Escape');assert(!(await page.locator('#portalSettings49').isVisible()));
  await page.locator('[data-main="load"]').click();await page.waitForFunction(()=>!document.getElementById('mainLoad').hidden&&!OuroborosMorph62.state.active);assert(await page.locator('#titleMainLogo20').isVisible());
  await page.locator('#loadBack').click();await page.waitForFunction(()=>document.getElementById('mainLoad').hidden&&!OuroborosMorph62.state.active);
  await page.locator('[data-main="continue"]').focus();if(dir&&skin==='Ultra_Silver')await page.locator('#screen').screenshot({path:path.join(dir,'main.png')});
  assert.deepEqual(errors,[]);console.log(skin,w+'×'+h,'PASS',JSON.stringify(sizes));await page.close();
 }
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
