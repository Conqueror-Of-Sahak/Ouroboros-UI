/* Exercise the three physical boards and the full-viewport navigation in the shipped offline pages.
   NODE_PATH must expose playwright. CHROMIUM_PATH may point at an installed Chromium. */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const preview=path.resolve(__dirname,'../PC-Preview');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [edition,width,height,dpr] of [['Silver',2560,1440,1],['Silver',1720,720,2],['Crimson',1280,720,1]]){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.join(preview,'Ouroboros_'+edition+'_Fix62_PC_Preview.html')).href+'?scene=inventory');
   await page.waitForFunction(()=>window.OuroborosForged?.state.entries===36);await page.evaluate(()=>document.fonts.ready);
   const layout=await page.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect(),q=rect('questBoard65'),k=rect('keysBoard65'),m=rect('board');
    const tiles=[...document.querySelectorAll('#boardInner>.bag-item,.side-cells65>.bag-item')];
    return {order:q.bottom<k.top&&q.left===k.left&&q.right<m.left&&k.bottom<=m.bottom+1,
     unique:new Set(tiles.map(n=>n.dataset.itemIndex)).size,sections:[q,k].map(n=>n.width>0&&Math.abs(n.height/n.width-2)<.01),
     stored:tiles.filter(n=>n.dataset.storage!=='main').map(n=>[n.dataset.storage,n.title.split(' ·')[0]]),
     occupied:[...document.querySelectorAll('#boardInner>.bag-item')].reduce((sum,n)=>sum+(+n.dataset.w)*(+n.dataset.h),0)};
   });
   assert(layout.order&&layout.sections.every(Boolean));assert.equal(layout.unique,36);
   assert.deepEqual(layout.stored,[['quest','Field Journal'],['keys','Dwemer Key']]);assert.equal(layout.occupied,121);
   const key=page.locator('#keysBoard65>.bag-item'),quest=page.locator('#questBoard65>.bag-item');
   await key.click();assert.equal(await page.evaluate(()=>OuroborosReference34.state.focus.holding),23);
   await page.locator('#boardInner').click({position:{x:3,y:3}});
   assert.equal(await page.evaluate(()=>OuroborosReference34.state.focus.holding),23);
   const kr=await page.locator('#keysBoard65').boundingBox();
   await page.mouse.click(kr.x+kr.width*.7,kr.y+kr.height*.35);
   assert.deepEqual(await key.evaluate(n=>[+n.dataset.col,+n.dataset.row]),[3,3]);
   await quest.focus();await page.keyboard.press('KeyV');
   assert.equal(await page.getByRole('button',{name:'Drop selected item',exact:true}).count(),0);
   await page.getByRole('button',{name:'BACK',exact:true}).click();
   await page.evaluate(()=>{const f=OuroborosReference34.state.focus;Object.assign(f,{board:'main',column:0,row:0,holding:null});OuroborosReference34.moveFocus(-1,0);});
   assert.equal(await page.evaluate(()=>OuroborosReference34.state.focus.board),'quest');
   await page.evaluate(()=>{const f=OuroborosReference34.state.focus;f.row=9;OuroborosReference34.moveFocus(0,1);});
   assert.equal(await page.evaluate(()=>OuroborosReference34.state.focus.board),'keys');
   await page.evaluate(()=>{const f=OuroborosReference34.state.focus;f.column=4;OuroborosReference34.moveFocus(1,0);});
   assert.equal(await page.evaluate(()=>OuroborosReference34.state.focus.board),'main');
   await page.selectOption('#promptMode','gamepad');
   const pathByPad=await page.evaluate(()=>{
    const ref=OuroborosReference34,pad={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))};
    Object.assign(ref.state.focus,{board:'main',column:0,row:0,holding:null});
    let t=10;const press=i=>{pad.buttons[i].pressed=true;ref.dispatchPad(pad,t+=.1);pad.buttons[i].pressed=false;ref.dispatchPad(pad,t+=.1);};
    ref.dispatchPad(pad,t);press(14);const first=ref.state.focus.board;
    ref.state.focus.row=9;press(13);const second=ref.state.focus.board;
    ref.state.focus.column=4;press(15);return [first,second,ref.state.focus.board];
   });
   assert.deepEqual(pathByPad,['quest','keys','main']);
   await page.selectOption('#promptMode','keyboard');
   const checks=[];
   for(const dst of [0,1,2,3,4,5,6,0]){
    const tab=page.locator('#unifiedNav44 [role=tab]').nth(dst);await tab.click();
    await page.waitForFunction(i=>window.OuroborosUnified44.activeIndex()===i,dst);
    checks.push(await page.evaluate(()=>{
     const nav=document.querySelector('#unifiedNav44'),vp=document.querySelector('#viewport').getBoundingClientRect(),world=document.querySelector('#worldStage65'),box=world.getBoundingClientRect();
     const n=nav.getBoundingClientRect(),i=OuroborosUnified44.activeIndex(),full=i===2||i===3,em=nav.querySelector('.active-emblem47');
     const hit=document.elementFromPoint(vp.x+vp.width*.06,vp.y+vp.height*.5);
     return {i,edge:Math.abs(n.y-vp.y)<1,full:world.hidden!==full&&(!full||[box.x-vp.x,box.y-vp.y,box.width-vp.width,box.height-vp.height].every(d=>Math.abs(d)<1)),
       old:document.querySelectorAll('#nativeGameView,.native44-handoff').length,
       clear:!full||hit.closest('#worldStage65')!==null,
       image:em.complete&&em.naturalWidth>0,selected:nav.querySelectorAll('[role=tab][aria-selected=true]').length,
       hiddenFrame:!full||getComputedStyle(document.querySelector('#menuFrame48')).visibility==='hidden',
       paint:getComputedStyle(nav,'::before').backgroundImage};
    }));
   }
   for(const c of checks){assert(c.edge&&c.full&&c.hiddenFrame&&c.clear&&c.image,JSON.stringify(c));assert.equal(c.old,0);assert.equal(c.selected,1);assert.match(c.paint,/tab-backdrop\.png/);}
   await page.getByRole('tab',{name:'Inigo inventory and stats',exact:true}).click();
   await page.waitForFunction(()=>OuroborosForged.state.owner==='inigo');assert(await page.locator('#sideStorage65').isHidden());
   await page.getByRole('tab',{name:'Player inventory and stats',exact:true}).click();
   await page.waitForFunction(()=>OuroborosForged.state.owner==='player');assert.deepEqual(await key.evaluate(n=>[+n.dataset.col,+n.dataset.row]),[3,3]);
   await page.keyboard.press('Numpad8');await page.waitForFunction(()=>OuroborosUnified44.activeIndex()===1);
   await page.keyboard.press('Numpad5');await page.waitForFunction(()=>OuroborosUnified44.activeIndex()===0);
   // Actual transparent margins and native artwork shape are identical for both finishes.
   const art=await page.evaluate(async()=>{
    const u=getComputedStyle(document.querySelector('#unifiedNav44'),'::before').backgroundImage.slice(5,-2),im=new Image();im.src=u;await im.decode();return [im.naturalWidth,im.naturalHeight];
   });assert(art[0]>=2048&&art[1]>80);assert.deepEqual(errors,[]);
   console.log(edition,width+'×'+height,'DPR '+dpr,'storage actions, geometry, fullscreen routes, navigation and backing passed');await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
