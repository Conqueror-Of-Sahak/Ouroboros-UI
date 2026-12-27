/* Real desktop events on the shipping preview, including the gamepad poll. Run with CHROME [HTML]. */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const entry=process.argv[3]||path.join(__dirname,'../PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html');
(async()=>{
 const browser=await chromium.launch({executablePath:path.resolve(process.argv[2]),args:['--no-sandbox','--disable-gpu','--allow-file-access-from-files','--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({viewport:{width:1203,height:655},reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const gp={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[gp]});window.testInventoryPad=gp;
  });
  await p.goto(pathToFileURL(path.resolve(entry)).href+'?scene=inventory');
  await p.waitForFunction(()=>window.OuroborosReference34&&window.OuroborosUnified44&&document.getElementById('inventoryInspect57')&&!OuroborosMorph62.state.active);
  await p.waitForFunction(()=>window.__previewDelivery?.ready);
  await p.evaluate(()=>Promise.all([OuroborosStatsOverlay.ready,OuroborosTooltipArt.ready,document.fonts.ready]));
  const tip=p.locator('#inventoryInspect57'),tile=p.locator('#board .bag-item[data-item-index="5"]');
  const pressPad=async i=>{for(const down of [true,false]){await p.evaluate(([i,down])=>{const b=testInventoryPad.buttons[i];b.pressed=down;b.value=down?1:0;},[i,down]);await p.evaluate(()=>new Promise(resolve=>{const until=performance.now()+85;function next(t){if(t>=until)requestAnimationFrame(resolve);else requestAnimationFrame(next);}requestAnimationFrame(next);}));}};
  await tile.hover();assert.match(await tip.innerText(),/Steel Greatsword[\s\S]*Slots\s+\d+[\s\S]*Value\s+200/);assert(await tip.isVisible());
  assert.match(await tile.getAttribute('aria-describedby'),/inventoryInspect57/);
  assert(await tip.evaluate(n=>{const t=n.getBoundingClientRect(),s=document.getElementById('screen').getBoundingClientRect();
   return t.left>=s.left&&t.right<=s.right&&t.top>=s.top&&t.bottom<=s.bottom&&getComputedStyle(n).pointerEvents==='none';}));
  await tile.click();assert(await tile.evaluate(n=>n.classList.contains('active')));await p.keyboard.press('Escape');assert(!await tip.isVisible());
  assert.equal(await p.evaluate(()=>OuroborosUnified44.activeIndex()),0);
  assert.equal(await p.evaluate(()=>OuroborosReference34.state.focus.holding),null);
  await tile.focus();await p.keyboard.press('v');const popup=p.locator('#popup');
  await p.waitForFunction(()=>!document.getElementById('popup').hidden&&!OuroborosMorph62.state.active);
  assert(!await tip.isVisible());assert.equal(await popup.locator('h2').innerText(),'ITEM ACTIONS');
  await p.keyboard.press('Shift+Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'popupNo');await p.keyboard.press('Tab');assert.match(await p.evaluate(()=>document.activeElement.textContent),/Equipment & loadouts/i);
  await p.keyboard.press('Escape');await p.waitForFunction(()=>document.getElementById('popup').hidden&&!OuroborosMorph62.state.active);
  assert.equal(await p.evaluate(()=>OuroborosUnified44.activeIndex()),0);assert(await tile.evaluate(n=>n===document.activeElement));
  await p.keyboard.press('v');await p.waitForFunction(()=>!document.getElementById('popup').hidden&&!OuroborosMorph62.state.active);
  await popup.getByRole('button',{name:'Inspect selected item'}).focus();await p.keyboard.press('Enter');
  await p.waitForFunction(()=>document.getElementById('popup').hidden&&!OuroborosMorph62.state.active&&!document.getElementById('inventoryInspect57').hidden);
  assert.match(await tip.innerText(),/Steel Greatsword[\s\S]*Slots\s+\d+/);
  await p.locator('.party43-tab[data-actor="inigo"]').click();const follower=p.locator('#board .bag-item[data-school="Restoration"]');
  await follower.focus();await p.keyboard.press('Enter');assert(await tip.isVisible());assert.match(await tip.innerText(),/Spell Tome · Healing[\s\S]*Restoration/);
  await p.locator('.party43-tab[data-actor="player"]').click();await p.locator('#promptMode').selectOption('gamepad');
  await pressPad(7);assert.equal(await p.evaluate(()=>OuroborosParty43.active().id),'inigo');
  await pressPad(6);assert.equal(await p.evaluate(()=>OuroborosParty43.active().id),'player');
  for(let i=0;i<5;++i)await pressPad(7);
  assert.equal(await p.locator('.party43-tab[aria-selected="true"]').innerText(),'Taliesin');
  await pressPad(7);assert.equal(await p.evaluate(()=>OuroborosParty43.active().id),'player');
  const helm=p.locator('#equipment .slot42[data-kind="head"]');await helm.hover();assert.match(await tip.innerText(),/Iron Helmet[\s\S]*Armor\s+15/);
  await tile.focus();await pressPad(8);await p.waitForFunction(()=>!document.getElementById('popup').hidden&&!OuroborosMorph62.state.active);
  for(let steps=0;steps<8&&!/Inspect selected item/.test(await p.evaluate(()=>document.activeElement.textContent));steps++)await pressPad(13);
  assert.match(await p.evaluate(()=>document.activeElement.textContent),/Inspect selected item/);
  await pressPad(0);await p.waitForFunction(()=>document.getElementById('popup').hidden&&!OuroborosMorph62.state.active);
  assert.equal(await p.evaluate(()=>OuroborosUnified44.activeIndex()),0);assert(await tip.isVisible(),'Explicit inspection should remain visible after close transition.');
  await tile.focus();await pressPad(8);await p.waitForFunction(()=>!document.getElementById('popup').hidden&&!OuroborosMorph62.state.active);
  await pressPad(1);await p.waitForFunction(()=>document.getElementById('popup').hidden&&!OuroborosMorph62.state.active);
  assert(await tile.evaluate(n=>n===document.activeElement));
  // Input display stays under the manual selector, including after keyboard/mouse input.
  await tile.click();await p.keyboard.press('f');assert.equal(await p.locator('#promptMode').inputValue(),'gamepad');
  await p.locator('#promptMode').selectOption('keyboard');await pressPad(7);assert.equal(await p.evaluate(()=>OuroborosParty43.active().id),'player');
  assert.equal(await p.locator('#promptMode').inputValue(),'keyboard');assert.deepEqual(errors,[]);
  console.log('At 1203x655: contextual player/follower/socket inspection, tooltip dismissal, Escape and gamepad modal return, D-pad menu selection, LT/RT party paging/wrap and manual prompt isolation passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
