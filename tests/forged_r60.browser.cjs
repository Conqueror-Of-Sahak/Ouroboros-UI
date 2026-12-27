/* Run from any working directory with Playwright and a local Chromium binary. */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const errors=[];
  for(const [width,height,edition] of [[1203,702,'Ultra_Silver'],[1920,1080,'Silver'],[3840,2160,'Ultra_Silver'],[1440,900,'Crimson']]){
   const page=await browser.newPage({viewport:{width,height}});
   page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url().split('/').at(-1)+': '+r.failure()?.errorText));
   await page.goto(pathToFileURL(path.resolve(__dirname,'../PC-Preview/Ouroboros_'+edition+'_Fix62_PC_Preview.html')).href+'?scene=inventory');
   await page.waitForFunction(()=>window.OuroborosForged?.state.entries===36&&!document.querySelector('#menuWindow48').hidden);
   assert.equal(await page.locator('#forgedTools').textContent(),'');
   const geometry=await page.evaluate(()=>{
    const box=n=>{const {x,y,width:w,height:h}=n.getBoundingClientRect();return {x,y,w,h};};
    const slots=[...document.querySelectorAll('#equipment>.slot42')].map(box).filter(s=>s.w&&s.h);
    const at=(x,y)=>document.elementFromPoint(x,y);
    return {slots,screen:box(document.querySelector('#screen')),frame:box(document.querySelector('#menuFrame48')),hero:box(document.querySelector('#character45')),targets:slots.map(s=>at(s.x+s.w/2,s.y+s.h/2)?.closest('.slot42')?.dataset.kind),values:[...document.querySelectorAll('.forged-fact>b')].map(n=>n.textContent),locks:document.querySelectorAll('#boardInner>.locked-cell').length,visible:document.querySelectorAll('#boardInner>.bag-item:not(.forged-muted)').length};
   });
   assert.equal(geometry.slots.length,10);assert.equal(new Set(geometry.targets.filter(Boolean)).size,10);
   assert.equal(geometry.locks,132);assert.equal(geometry.visible,34);assert.match(geometry.values[2],/\d+\s*\/\s*132/);
   const disjoint=(a,b)=>a.x+a.w<=b.x+.5||b.x+b.w<=a.x+.5||a.y+a.h<=b.y+.5||b.y+b.h<=a.y+.5;
   geometry.slots.forEach((s,i)=>{assert(s.w>0&&s.h>0);assert(disjoint(s,geometry.hero));for(const t of geometry.slots.slice(i+1))assert(disjoint(s,t));});
   assert(Math.abs(geometry.frame.w/geometry.screen.w-.8853)<.002);
   const clarity=await page.evaluate(async()=>{
    const rect=n=>n.getBoundingClientRect();
    const rows=[...document.querySelectorAll('.side-stats .party43-tab')];
    const art=[...document.querySelectorAll('#forgedFilters img,.forged-resource>img,.forged-fact img')];
    await Promise.all(art.map(img=>img.decode()));
    return {
     labels:rows.map(row=>{const name=row.querySelector('.name'),photo=row.querySelector('.photo');return [parseFloat(getComputedStyle(name).fontSize),rect(photo).bottom,rect(name).top];}),
     crisp:art.every(img=>img.naturalWidth>=rect(img).width*devicePixelRatio&&img.naturalHeight>=rect(img).height*devicePixelRatio),
     gridSize:document.getElementById('boardInner').offsetHeight
    };
   });
   assert.equal(clarity.gridSize,726);assert(clarity.crisp);
   for(const [font,photoEnd,textStart] of clarity.labels){assert(font>=17);assert(photoEnd<=textStart+.8);}
   const physical=()=>page.locator('#boardInner>.bag-item').evaluateAll(nodes=>nodes.map(n=>[n.dataset.itemIndex,n.dataset.col,n.dataset.row,n.dataset.w,n.dataset.h]));
   const before=await physical();
   await page.getByRole('button',{name:'Keys',exact:true}).click();assert.equal(await page.locator('.bag-item:not(.forged-muted)').count(),1);
   assert.deepEqual(await physical(),before);assert.equal(await page.locator('#boardInner>.locked-cell').count(),132);
   await page.getByRole('button',{name:'All items',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:/item page|Arrange physical slots|Browse items/}).count(),0);
   const sword=page.locator('#boardInner>.bag-item[data-item-index="4"]');
   await sword.click({button:'right'});
   assert.equal(await page.locator('#equipment>.slot42[data-kind=weapon]').getAttribute('data-equipped'),'false');
   await sword.click({button:'right'});assert.equal(await page.locator('#equipment>.slot42[data-kind=weapon]').getAttribute('data-equipped'),'true');
   const slot=kind=>page.locator('#equipment>.slot42[data-kind="'+kind+'"]');
   const ring=slot('ringR'),cape=slot('cape');
   assert.equal(await slot('ringL').count(),0);
   const ringBox=await ring.boundingBox(),chestBox=await slot('body').boundingBox();
   assert(ringBox.width<chestBox.width&&ringBox.height<chestBox.height);
   const shortBox=await slot('weapon').boundingBox();
   await page.evaluate(()=>OuroborosReference34.equipSelected(5));
   const longBox=await slot('weapon').boundingBox();assert(longBox.height>shortBox.height);
   await page.evaluate(()=>OuroborosReference34.equipSelected(4));
   await page.evaluate(()=>OuroborosReference34.equipSelected(35));
   assert.equal(await page.evaluate(()=>OuroborosReference34.state.equipped.get('player').ringR),35);
   assert.equal(await page.locator('#boardInner>.bag-item[data-item-index="13"]').getAttribute('data-equipped'),'false');
   await ring.click();assert.equal(await ring.getAttribute('data-equipped'),'false');
   assert.equal(await cape.getAttribute('data-equipped'),'true');await cape.click();
   assert.equal(await cape.getAttribute('data-equipped'),'false');
   await page.evaluate(()=>OuroborosReference34.equipSelected(16));
   assert.equal(await cape.getAttribute('data-equipped'),'true');
   const potion=page.locator('#boardInner>.bag-item[data-item-index="10"]');await potion.click();assert.equal(await page.evaluate(()=>OuroborosReference34.state.focus.holding),10);
   const open=await page.evaluate(()=>{
    const id=10,tiles=[...document.querySelectorAll('#boardInner>.bag-item')],item=tiles.find(n=>+n.dataset.itemIndex===id);
    const r=document.getElementById('board').getBoundingClientRect();
    for(let k=0;k<132;k++){
     const x=k%12,y=Math.floor(k/12);
     if(x===+item.dataset.col&&y===+item.dataset.row)continue;
     if(tiles.some(n=>n!==item&&x>=+n.dataset.col&&x<+n.dataset.col+ +n.dataset.w&&y>=+n.dataset.row&&y<+n.dataset.row+ +n.dataset.h))continue;
     return {x,y,px:r.left+(x+.5)*r.width/12,py:r.top+(y+.5)*r.height/22};
    }
   });
   assert(open);await page.mouse.click(open.px,open.py);assert.deepEqual(await potion.evaluate(n=>[+n.dataset.col,+n.dataset.row]),[open.x,open.y]);
   assert.equal(await page.evaluate(()=>OuroborosReference34.state.focus.holding),null);
   await page.evaluate(()=>OuroborosInventoryArt50.set('health.icon','nordic'));
   assert.match(await page.locator('.forged-resource>img').first().getAttribute('src'),/nordic-health/);
   await page.evaluate(()=>OuroborosInventoryArt50.set('health.icon','reference'));
   const card=page.locator('#forgedCard');
   const xp=card.getByRole('progressbar',{name:'Level experience'});
   assert.equal(await card.getByRole('meter').count(),0);
   assert.equal(await xp.getAttribute('aria-valuenow'),'700');assert.equal(await xp.getAttribute('aria-valuemax'),'1000');
   assert.equal(await card.locator('.forged-xp-label').innerText(),'XP 700/1000');
   assert.equal(await xp.evaluate(e=>getComputedStyle(e).height),'2px');
   const stat=key=>card.locator('[data-stat="'+key+'"] b');
   const positions=await card.evaluate(el=>{
    const rect=n=>n.getBoundingClientRect();
    const shown=[...el.querySelectorAll('[data-stat]')],roster=rect(document.querySelector('.side-stats .party43-tabs'));
    return Object.fromEntries(shown.map(n=>{
     const r=rect(n),text=rect(n.querySelector('span')),value=rect(n.querySelector('b'));
     if(!r.width||!r.height||r.bottom>roster.top+1||text.right>r.right+1||value.right>r.right+1)
      throw Error('Stat clipping or overlap: '+n.dataset.stat);
     return [n.dataset.stat,[r.x,r.y]];
    }));
   });
   assert.deepEqual(Object.keys(positions),['health','magicka','stamina','armor','damage','carry','fire','frost','shock','poison','regen_health','regen_magicka','regen_stamina','gold']);
   assert.equal(positions.health[1],positions.stamina[1]);assert.equal(positions.armor[1],positions.carry[1]);
   assert.equal(positions.health[0],positions.armor[0]);assert(positions.health[0]<positions.magicka[0]&&positions.magicka[0]<positions.stamina[0]);
   assert.equal(positions.fire[1],positions.frost[1]);assert.equal(positions.fire[0],positions.shock[0]);
   assert.equal(positions.frost[0],positions.poison[0]);assert(positions.regen_health[1]<positions.gold[1]);
   assert.equal(await stat('health').innerText(),'320');assert.equal(await stat('gold').innerText(),'2,864');
   await card.getByRole('button',{name:/Carry Slots/}).click();
   await page.getByRole('heading',{name:'EQUIPMENT & LOADOUTS',exact:true}).waitFor();
   await page.locator('#popupNo').click();
   await page.getByRole('tab',{name:'Inigo inventory and stats',exact:true}).click();await page.waitForFunction(()=>OuroborosForged.state.owner==='inigo'&&document.querySelector('#forgedCard h2').textContent==='Inigo');
   assert.equal(await xp.count(),0);assert(await card.locator('.forged-xp').isHidden());
   assert.equal(await stat('health').innerText(),'250');assert.equal(await stat('frost').innerText(),'20%');
   assert.equal(await stat('regen_health').innerText(),'0.7%');assert.equal(await stat('gold').innerText(),'105');
   assert.equal(await page.locator('#boardInner>.locked-cell').count(),0);
   await page.evaluate(()=>OuroborosParty43.select('player'));await page.waitForFunction(()=>OuroborosForged.state.owner==='player');
   assert.equal(await xp.getAttribute('aria-valuenow'),'700');assert.equal(await xp.getAttribute('aria-valuemax'),'1000');
   assert.equal(await card.locator('.forged-xp-label').innerText(),'XP 700/1000');assert.equal(await stat('regen_health').innerText(),'1.2%');
   const mode=page.locator('#promptMode');
   const rightTrigger=()=>page.evaluate(()=>{
    const pad={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))};
    OuroborosReference34.dispatchPad(pad);pad.buttons[7].pressed=true;OuroborosReference34.dispatchPad(pad);
    pad.buttons[7].pressed=false;OuroborosReference34.dispatchPad(pad);
   });
   await rightTrigger();
   assert.equal(await mode.inputValue(),'keyboard');assert.equal(await page.evaluate(()=>OuroborosParty43.active().id),'player');
   await mode.selectOption('gamepad');await rightTrigger();
   assert.equal(await page.evaluate(()=>OuroborosParty43.active().id),'inigo');
   await page.locator('.party43-tab[data-actor="player"]').click();await page.keyboard.press('Shift');
   assert.equal(await mode.inputValue(),'gamepad');assert.equal(await page.locator('.party-trigger34.next').innerText(),'RT');
   await mode.selectOption('keyboard');
   assert.equal(await page.locator('#referenceControls34 [data-action=navigate]').count(),0);
   const shared=await page.locator('#menuFrame48').elementHandle();
   for(const ix of [1,2,3,4,5,6,0]){
    await page.evaluate(i=>OuroborosUnified44.select(i),ix);
    await page.waitForFunction(i=>OuroborosUnified44.activeIndex()===i,ix);
    assert(await shared.evaluate(n=>n===document.getElementById('menuFrame48')));
    assert.equal(await page.evaluate(()=>OuroborosMorph62.state.active),false);
   }
   await page.close();console.log(edition,width+'×'+height,'OK');
  }
  assert.deepEqual(errors,[]);console.log('Item identity, physical pickup, roster, shared frame and seven interior tabs passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
