const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const [root,chrome,out]=process.argv.slice(2);
(async()=>{fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--disable-gpu']});let reports=[];
try{for(const edition of (process.env.EDITIONS||'Ultra_Silver,Silver,Crimson').split(',')){
const p=await browser.newPage({viewport:{width:1600,height:1040}}),errors=[],missing=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))missing.push(r.url())});
await p.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
await p.goto(pathToFileURL(path.join(root,'PC-Preview',`Ouroboros_${edition}_Fix62_PC_Preview.html`)).href+'?scene=inventory');
await p.waitForFunction(()=>window.__previewDelivery?.ready&&window.OuroborosReference34);
const settle=async()=>{await p.evaluate(async()=>{for(let i=0;i<40&&OuroborosMorph62.state.active;i++){OuroborosMorph62.finishExit();OuroborosMorph62.finishEntry();await new Promise(requestAnimationFrame)}});await p.waitForFunction(()=>!OuroborosMorph62.state.active);await p.waitForTimeout(120)};
await settle();assert.equal(await p.evaluate(()=>__previewDelivery.revision),'R37');
const box=sel=>p.locator(sel).evaluate(n=>{const c=getComputedStyle(n);return {x:parseFloat(c.left),y:parseFloat(c.top),w:parseFloat(c.width),h:parseFloat(c.height)}});
assert.deepEqual(await box('#inventoryTabs'),{x:247,y:48,w:1032,h:54});assert.deepEqual(await box('#board'),{x:138,y:162,w:432,h:518.391});assert.deepEqual(await box('.side-stats'),{x:1030,y:208,w:384,h:592});
assert.equal(await p.locator('.stat-card34').count(),6);assert.equal(await p.locator('.resist34').count(),4);
assert.equal(await p.locator('#inventoryTabs>button>.frame34').count(),4);
assert.equal(await p.locator('#inventoryTabs>button.active>.frame34').evaluate(n=>parseFloat(getComputedStyle(n).scale)),1.08);assert((await p.locator('#inventoryTabs>button.active>.frame34').evaluate(n=>getComputedStyle(n).filter)).includes('brightness(1.65)'));
await p.selectOption('#promptMode','gamepad');await settle();
assert((await p.locator('.brand b').innerText()).includes('R37'));
const controls=await p.locator('#referenceControls34').innerText();assert(controls.includes('Undress')&&controls.includes('Pose'));assert(!controls.includes('LB')&&!controls.includes('RT')&&!controls.includes('Move cursor'));
assert.equal(await p.locator('#tabLeft').innerText(),'LB');assert.equal(await p.locator('#tabRight').innerText(),'RB');assert.equal(await p.locator('.party-trigger34.previous').innerText(),'LT');assert.equal(await p.locator('.party-trigger34.next').innerText(),'RT');
assert.equal(await p.locator('#board').evaluate(n=>getComputedStyle(n).cursor),'auto');
await p.locator('#screen').screenshot({path:path.join(out,edition+'-inventory.png')});
const boardProof=await p.locator('#board').evaluate(n=>{
 const r=n.getBoundingClientRect(),slots=[...n.querySelectorAll('.locked-cell')];
 return {locked:slots.length,visible:slots.filter(s=>{const b=s.getBoundingClientRect();return b.top>=r.top-.1&&b.left>=r.left-.1&&b.right<=r.right+.1&&b.bottom<=r.bottom+.1}).length,scroll:n.scrollTop,height:n.clientHeight,content:n.scrollHeight};
});assert.equal(boardProof.locked,132);assert.equal(boardProof.visible,132);assert.equal(boardProof.scroll,0);assert(boardProof.content<=boardProof.height+1);
await p.locator('#board').hover();await p.mouse.wheel(0,1600);assert.equal(await p.locator('#board').evaluate(n=>n.scrollTop),0);
assert.equal(await p.locator('#referenceControls34> .frame34').count(),1);
assert.equal(await p.locator('#referenceControls34 button>.frame34').count(),0);
assert(!/null|undefined/.test(await p.locator('#equipment').innerText()));

const input=await p.evaluate(()=>{
 const ref=OuroborosReference34,buttons=Array.from({length:17},()=>({pressed:false})),pad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],buttons};let t=1;
 const send=()=>ref.dispatchPad(pad,t+=.05),press=i=>{buttons[i].pressed=true;send()},release=i=>{buttons[i].pressed=false;send()};send();
 const before={count:itemData.length,weapon:ref.state.equipped.get('player').weapon,focus:{...ref.state.focus}};
 // Left-stick AXES never move an Inventory cursor or its selected cell.
 pad.axes=[1,1,0,0];for(let i=0;i<15;i++)send();const axisStable=ref.state.focus.column===before.focus.column&&ref.state.focus.row===before.focus.row;pad.axes=[0,0,0,0];
 press(11);for(let i=0;i<8;i++)send();release(11);const poseCount=ref.state.poseCount;
 press(10);for(let i=0;i<8;i++)send();release(10);
 const after={count:itemData.length,worn:{...ref.state.equipped.get('player')},undress:ref.state.undressCount,pose:ref.state.poseCount};
 for(let i=0;i<21;i++){press(13);release(13)}
 return {before,after,axisStable,poseCount,row:ref.state.focus.row,scroll:document.getElementById('board').scrollTop};
});
assert(input.axisStable);assert.equal(input.poseCount,1);assert.equal(input.after.undress,1);assert.equal(input.after.pose,1);assert.equal(input.after.count,input.before.count);assert.deepEqual(input.after.worn,{weapon:input.before.weapon});assert.equal(input.row,17);assert.equal(input.scroll,0);
await p.evaluate(()=>{OuroborosParty43.select('inigo');OuroborosReference34.refresh();OuroborosReference34.undress()});
assert(await p.locator('#referenceControls34 [data-action=pose]').isDisabled());
assert.deepEqual(await p.evaluate(()=>OuroborosReference34.state.equipped.get('inigo')),{weapon:4});
await p.evaluate(()=>{OuroborosParty43.select('player');OuroborosReference34.refresh()});
await p.evaluate(()=>{invTab='MAGIC';renderInvTabs();OuroborosMorph62.seek(.5)});
const swap=await p.evaluate(()=>({outer:!!document.querySelector('#inventoryShell34').closest('[data-morph-component]'),board:document.getElementById('board').dataset.morphComponent,footer:document.getElementById('referenceControls34').dataset.morphComponent,duration:OuroborosMorph62.state.phaseDuration}));assert(!swap.outer);assert.equal(swap.board,'out');assert.equal(swap.footer,'out');assert.equal(swap.duration,1075);await p.locator('#screen').screenshot({path:path.join(out,edition+'-tab-exit.png')});await settle();
assert.equal(await p.locator('.magic42-row').count(),6);assert.equal(await p.locator('.magic61-category').count(),8);assert.equal(await p.locator('.spell34-facts>div').count(),3);assert.deepEqual(await box('.magic42-names'),{x:417,y:136,w:519,h:656});
await p.locator('#screen').screenshot({path:path.join(out,edition+'-magic.png')});
const oak=await p.locator('.magic42-live-preview').getAttribute('data-spell');assert.equal(oak,'Oakflesh');
await p.evaluate(()=>OuroborosMagic61.moveSelection(3));await settle();assert.equal(await p.locator('.magic42-live-preview').getAttribute('data-spell'),'Magelight');assert.equal(await p.locator('.magic42-live-preview.alteration34').count(),0);
await p.locator('#screen').screenshot({path:path.join(out,edition+'-magelight.png')});
await p.evaluate(()=>OuroborosMagic61.moveSelection(-3));await settle();

const spell=await p.evaluate(()=>{OuroborosReference34.dispatchPad({connected:true,mapping:'standard',index:0,axes:[0,1,0,0],buttons:Array.from({length:17},()=>({pressed:false}))},100);return document.querySelector('.magic42-info .magic42-title').textContent});assert.equal(spell,'Candlelight');
await p.evaluate(()=>{OuroborosMagic61.selectCategory(0);OuroborosMorph62.seek(.5)});
assert(await p.evaluate(()=>[...document.querySelectorAll('.magic42-frame,.magic61-category,#inventoryShell34')].every(n=>!n.closest('[data-morph-component]'))));assert(await p.evaluate(()=>[...document.querySelectorAll('.magic28-content')].every(n=>n.dataset.morphComponent==='out')));await settle();
await p.locator('#referenceControls34 [data-action=actions]').click();await settle();assert(await p.locator('#popup.actions34').isVisible());await p.locator('#popupNo').click();await settle();assert(await p.locator('#popup').isHidden());
await p.locator('#magic62-archive').click();await settle();assert(await p.locator('#popup.spell-archive62').isVisible());await p.keyboard.press('Escape');await settle();
await p.selectOption('#promptMode','keyboard');await settle();assert.equal(await p.locator('#referenceControls34 .key34').evaluateAll(ns=>ns.every(n=>getComputedStyle(n).color==='rgb(255, 255, 255)')),true);
for(const tab of ['PERK TREE','MAP']){
 await p.evaluate(t=>{invTab=t;renderInvTabs()},tab);await settle();
 assert.deepEqual(await box('#inventoryTabs'),{x:247,y:48,w:1032,h:54});
 const clip=await p.locator('.native44-handoff').evaluate(n=>{const b=n.getBoundingClientRect(),s=document.getElementById('screen').getBoundingClientRect();return b.left>=s.left&&b.right<=s.right&&b.bottom<=s.bottom&&n.scrollWidth<=n.clientWidth+1});assert(clip);
 await p.locator('#screen').screenshot({path:path.join(out,edition+'-'+tab.replace(' ','-')+'.png')});
}
await p.evaluate(()=>showScene('hud'));await settle();
for(const status of ['Started','Completed','Failed','Updated','Ended']){
 await p.evaluate(s=>{OuroborosQuestNotifications46.announce(s);OuroborosQuestNotifications46.seek(.5)},status);
 assert(await p.locator('#questNotice46').evaluate(n=>n.style.filter.includes('quest-notice-morph-r24')&&!!n.querySelector('.component-book64')));
 await p.evaluate(()=>{OuroborosQuestNotifications46.seek(1);OuroborosQuestNotifications46.dismiss();OuroborosQuestNotifications46.seek(.5)});
 assert.equal(await p.locator('#questNotice46').getAttribute('data-notice-morph'),'out');await p.evaluate(()=>OuroborosQuestNotifications46.seek(1));
}
await p.evaluate(()=>showScene('main'));await settle();await p.waitForFunction(()=>OuroborosTitle17.state.phase==='ready');await p.keyboard.press('Enter');await settle();
await p.locator('[data-main="new"]').hover();await p.waitForFunction(()=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.querySelector('[data-main="new"] canvas')).transform).a-1.2)<.0001);
assert.equal(await p.locator('[data-main="new"]>.selection48-border').count(),0);
await p.locator('[data-main="load"]').click();await p.waitForFunction(()=>OuroborosMorph62.state.phase==='entering');await p.evaluate(()=>OuroborosMorph62.seek(.5));
assert.equal(await p.evaluate(()=>OuroborosMorph62.state.phaseDuration),1075/1.08);assert(await p.locator('#mainLoad>.component-book64').evaluate(n=>!!n.closest('[data-morph-component=in]')));await settle();
await p.locator('#loadBack').click();await p.evaluate(()=>OuroborosMorph62.seek(.5));assert.equal(await p.evaluate(()=>OuroborosMorph62.state.phaseDuration),1075);assert(await p.locator('#mainLoad>.component-book64').evaluate(n=>!!n.closest('[data-morph-component=out]')));await settle();
await p.evaluate(()=>showScene('pause'));await settle();await p.evaluate(()=>{window.reference34Nav=[...document.querySelectorAll('#pauseTabs>button')];document.querySelectorAll('#pauseTabs>button')[2].click();OuroborosMorph62.seek(.5)});
assert(await p.evaluate(()=>reference34Nav.every(n=>n.isConnected&&!n.closest('[data-morph-component]'))));assert(await p.evaluate(()=>[...document.querySelectorAll('#pauseSide .selection48-border')].filter(n=>getComputedStyle(n).display!=='none').every(n=>!!n.closest('[data-morph-component=out]'))));await settle();

assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);reports.push({edition,boardProof,input,swap,errors,missing});await p.close();
}fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(reports,null,2));console.log('PASS R37: requested materials, reference geometry, discrete input, preview armor/weapon separation, frame ownership, modal controls, journal, main Load and all quest statuses');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
