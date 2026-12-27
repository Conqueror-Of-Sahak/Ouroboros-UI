const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const [root,chrome,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--disable-gpu']});
 try {
  const p=await browser.newPage({viewport:{width:1800,height:1150}}),errors=[],missing=[];
  await p.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))missing.push(r.url())});
  await p.goto(pathToFileURL(path.join(root,`PC-Preview/Ouroboros_${process.env.EDITION||'Ultra_Silver'}_Fix62_PC_Preview.html`)).href+'?scene=main');
  await p.waitForFunction(()=>window.__previewDelivery?.ready);
  await p.evaluate(()=>OuroborosTitle17.seek(6500));await p.waitForTimeout(150);
  assert.equal(await p.evaluate(()=>OuroborosTitle17.state.phase),'ready');
  const fog=await p.locator('#titleRealFog35 img').evaluateAll(ns=>ns.map(n=>({complete:n.complete,width:n.naturalWidth,duration:getComputedStyle(n).animationDuration})));
  assert.equal(fog.length,3);assert(fog.every(n=>n.complete&&n.width>0));
  await p.locator('#screen').screenshot({path:path.join(out,'R35-Press-Start.png')});
  await p.keyboard.press('Enter');await p.waitForFunction(()=>OuroborosTitle17.state.phase==='menu');
  assert(await p.locator('#titleReference35').isHidden());assert(await p.locator('#titleRealFog35').isHidden());
  const settle=async()=>{await p.evaluate(async()=>{for(let i=0;i<40&&OuroborosMorph62.state.active;i++){OuroborosMorph62.finishExit();OuroborosMorph62.finishEntry();await new Promise(requestAnimationFrame)}});await p.waitForFunction(()=>!OuroborosMorph62.state.active);await p.waitForTimeout(150)};
  await p.evaluate(()=>showScene('inventory'));await settle();await p.selectOption('#promptMode','gamepad');await settle();
  const board=await p.locator('#board').evaluate(n=>{const r=n.getBoundingClientRect();return {locked:n.querySelectorAll('.locked-cell').length,visible:[...n.querySelectorAll('.locked-cell')].filter(x=>{const b=x.getBoundingClientRect();return b.left>=r.left-.1&&b.right<=r.right+.1&&b.top>=r.top-.1&&b.bottom<=r.bottom+.1}).length,scroll:n.scrollTop,height:n.clientHeight,content:n.scrollHeight}});
  assert.equal(board.locked,132);assert.equal(board.visible,132);assert(board.content<=board.height+1);assert.equal(board.scroll,0);
  await p.locator('#board').hover();await p.mouse.wheel(0,1600);assert.equal(await p.locator('#board').evaluate(n=>n.scrollTop),0);
  await p.locator('#screen').screenshot({path:path.join(out,'R35-Inventory.png')});
  assert(!/null|undefined/.test(await p.locator('#equipment').textContent()),'Hidden startup scene must not replace an accessory frame with null text');
  await p.evaluate(()=>{invTab='MAGIC';renderInvTabs()});await settle();await p.evaluate(()=>OuroborosMagic61.moveSelection(3));await settle();
  assert.equal(await p.locator('.magic42-live-preview').getAttribute('data-spell'),'Magelight');
  await p.locator('#screen').screenshot({path:path.join(out,'R35-Magic.png')});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  fs.writeFileSync(path.join(out,'final-preview-check.json'),JSON.stringify({revision:'R35',source:path.resolve(root),fog,board,selected_spell:'Magelight',title_handoff:true,errors,missing},null,2));
  console.log('PASS R35 final title, inventory, spell frame and asset delivery');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
