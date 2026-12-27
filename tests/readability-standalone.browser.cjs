const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.OUROBOROS_BROWSER||'/tmp/ouroboros-qa-browser/headless-chromium-fast',args:['--no-sandbox','--allow-file-access-from-files','--disable-dev-shm-usage']});
try{for(const theme of ['Silver','Crimson']){
 const p=await browser.newPage({viewport:{width:2560,height:1440},offline:true,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ABORTED'))errors.push(r.url())});
 await p.addInitScript(()=>{window.testPad={buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0],connected:true,index:0,id:'QA controller',mapping:'standard'};navigator.getGamepads=()=>[testPad];});
 await p.goto('file://'+path.join(root,'PC-Preview','Ouroboros_'+theme+'_Fix62_PC_Preview.html')+'?scene=inventory');
 await p.waitForFunction(()=>window.__previewDelivery?.ready,{timeout:45000});await p.locator('#fullscreen').click();await p.evaluate(()=>document.fonts.ready);await p.waitForFunction(()=>{const r=document.getElementById('board').getBoundingClientRect(),key=[r.x,r.y,r.width,r.height].map(n=>n.toFixed(2)).join();window.__stableFrames=window.__lastBox===key?(window.__stableFrames||0)+1:0;window.__lastBox=key;return window.__stableFrames>8&&!document.getElementById('screen').hasAttribute('aria-busy')});
 const measure=()=>p.evaluate(()=>{
  const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
  const board=document.querySelector('#board'),inner=document.querySelector('#boardInner');
  return{board:rect(board),inner:rect(inner),backpack:rect(document.querySelector('#forgedBackpack')||document.querySelector('#backpack')),cols:board.dataset.columns,voids:inner.querySelectorAll('.void-cell').length,
    slots:[...document.querySelectorAll('#equipment>.slot42')].map(e=>({kind:e.dataset.kind,...rect(e)})),
    items:[...document.querySelectorAll('#backpack .bag-item')].map(e=>({storage:e.parentNode.id,rarity:e.dataset.rarity,...rect(e)}))};
 });
 const sizing=await p.evaluate(()=>{
  const box=id=>document.getElementById(id).getBoundingClientRect();
  const canvas=box('invCanvas'),scale=canvas.width/1536;
  const main=box('boardInner'),q=box('questBoard65'),k=box('keysBoard65');
  return {scale,main:[main.width/16/scale,main.height/16/scale],
   quest:[q.width/10/scale,q.height/5/scale],keys:[k.width/10/scale,k.height/5/scale],
   gaps:[q.y-main.bottom,k.x-q.right],bottom:Math.max(q.bottom,k.bottom),
   frameBottom:box('forgedHousing').bottom,
   mainInk:getComputedStyle(document.getElementById('boardInner')).backgroundImage,
   sideInk:getComputedStyle(document.getElementById('questBoard65')).backgroundImage};
 });
 for(const n of sizing.main)assert(Math.abs(n-539/16)<.01,'main cells must use the full available panel width');
 for(const n of [...sizing.quest,...sizing.keys])assert(Math.abs(n-21*1.25)<.01,'Quest/Key cells must grow exactly 25%');
 assert(sizing.gaps.every(n=>n>10)&&sizing.bottom<sizing.frameBottom-6,'trays must clear each other and the frame');
 assert.match(sizing.mainInk,/98, 102, 107, 0\.314/,'main grid contrast must remain unchanged');
 assert.match(sizing.sideInk,/148, 155, 163, 0\.7[0-9]*/,'special trays need visible lines');
 const before=await measure();assert.equal(before.cols,'16');assert.equal(before.voids,0);assert.equal(before.items.length,36);
 const starting=await p.evaluate(()=>{
  const locked=Array(16).fill(0);
  for(const e of document.querySelectorAll('#boardInner .locked-cell'))locked[parseFloat(e.style.top)/33]++;
  return {locked,owned:unlockedBackpackSlots(),total:document.getElementById('board').dataset.totalSlots,carry:document.getElementById('carrySlots42').textContent};
 });
 assert.equal(starting.owned,144);assert.equal(starting.total,'256');assert.match(starting.carry,/\/ 144$/);
 assert.deepEqual(starting.locked,[...Array(9).fill(0),...Array(7).fill(16)],'starting rows must be completely open or completely locked');
 // Exercise old and new capacity boundaries and temporary bonus expiry. Item
 // packing must still use actual available cells, not an invisible extra tail.
 for(const level of [0,1,31,32,33])for(const carry of [0,50,500])for(const sort of [false,true]){
  const result=await p.evaluate(({level,carry,sort})=>{
   investments=level;window.ouroborosCarry42Points=carry;sorted=sort;renderGrid();
   return {owned:unlockedBackpackSlots(),locked:document.querySelectorAll('#boardInner .locked-cell').length,
    items:[...document.querySelectorAll('#boardInner .bag-item')].map(e=>({x:+e.dataset.col,y:+e.dataset.row,w:+e.dataset.w,h:+e.dataset.h}))};
  },{level,carry,sort});
  assert.equal(result.owned,Math.min(256,144+level*4+Math.min(50,carry/10)));
  assert.equal(result.owned+result.locked,256);
  for(const i of result.items){assert(i.x+i.w<=16);assert((i.y+i.h-1)*16+i.x+i.w<=result.owned)}
 }
 await p.evaluate(()=>{investments=0;window.ouroborosCarry42Points=0;sorted=false;renderGrid()});
 assert.equal(await p.locator('#boardInner .locked-cell').count(),112);
 if(process.env.OUROBOROS_CAPTURE_DIR){
  fs.mkdirSync(process.env.OUROBOROS_CAPTURE_DIR,{recursive:true});await p.mouse.move(1,1);
  // Sorting/progression refreshes start the deliberately slow fog transition.
  // Capture the settled menu, never a partially hidden stats column.
  await p.waitForFunction(()=>!document.getElementById('screen').hasAttribute('aria-busy'));
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await p.waitForFunction(()=>{
   const card=document.getElementById('forgedCard'),style=getComputedStyle(card);
   return +style.opacity>.99 && style.visibility==='visible' && style.filter==='none' &&
    !card.closest('[data-tab-ink],[data-morph-component]') &&
    !card.getAnimations({subtree:true}).some(a=>a.playState==='running' && Number.isFinite(a.effect.getComputedTiming().endTime));
  });
  // Wait for committed pixels as well as DOM state. The fog compositor can
  // finish one frame after its style cleanup, especially after the stress loop.
  const {PNG}=require('pngjs'),header=await p.locator('#forgedCard h2').boundingBox();
  let capture,ink=0;
  for(let attempt=0;attempt<20;attempt++){
   capture=await p.screenshot();const pixels=PNG.sync.read(capture);ink=0;
   for(let y=Math.ceil(header.y);y<Math.floor(header.y+header.height);y++)
    for(let x=Math.ceil(header.x);x<Math.floor(header.x+header.width);x++){
     const at=(y*pixels.width+x)*4;if(Math.min(...pixels.data.subarray(at,at+3))>100)ink++;
    }
   if(ink>200)break;
   await p.waitForTimeout(100);
  }
  assert(ink>200,'stats text must actually be painted before capturing the preview');
  fs.writeFileSync(path.join(process.env.OUROBOROS_CAPTURE_DIR,'Ouroboros_R60_2K_'+theme+'_Full_Width_Cells.png'),capture);
 }
 assert(before.inner.right<before.slots.find(e=>e.kind==='head').x,'bag must clear equipment');
 assert.equal(new Set(before.items.map(i=>i.rarity)).size,5);
 for(const item of before.items.filter(i=>i.storage==='boardInner')){assert(item.x>=before.board.x&&item.right<=before.board.right+1);assert(item.y>=before.board.y&&item.bottom<=before.board.bottom+1)}
 const joins=await p.evaluate(()=>{
  const tiles=[...document.querySelectorAll('#boardInner>.bag-item')],out=[];
  for(const a of tiles)for(const b of tiles){
   if(+a.dataset.col+ +a.dataset.w!==+b.dataset.col ||
      +a.dataset.row>=+b.dataset.row+ +b.dataset.h || +b.dataset.row>=+a.dataset.row+ +a.dataset.h)continue;
   out.push(Math.abs(a.getBoundingClientRect().right-b.getBoundingClientRect().left));
  }
  return {gaps:out,tiles:tiles.map(e=>{
   const s=getComputedStyle(e),svg=e.querySelector('.loot-frame'),r=e.getBoundingClientRect(),f=svg.getBoundingClientRect();
   return {border:parseFloat(s.borderLeftWidth),padding:parseFloat(s.paddingLeft),radius:parseFloat(s.borderRadius),
    inset:Math.abs(r.left-f.left),width:Math.abs(r.width-f.width),rim:svg.querySelector('.edge').getAttribute('d')};
  })};
 });
 assert(joins.gaps.length>20 && joins.gaps.every(n=>n<.05),'adjoining item tiles must meet without gutters');
 for(const t of joins.tiles){
  assert(t.border===0 && t.padding===0 && t.radius===0 && t.inset<.05 && t.width<.05,'no extra black tile border or inset SVG');
  assert.match(t.rim,/^M0\.57 0\.57H/,'only the half-stroke is inset');
 }
 const target=p.locator('#boardInner .bag-item[data-rarity=Gold]');await target.hover();await p.waitForFunction(()=>!document.getElementById('inventoryInspect57').hidden);
 assert.match(await p.locator('#inventoryInspect57').innerText(),/Gold · 11 enchantment points/);
 const tip=await p.locator('#inventoryInspect57').boundingBox();assert(tip.x>=before.board.right,'tooltip must leave bag visible');
 await target.click();assert.equal(await target.locator('.focus-cut').evaluate(e=>getComputedStyle(e).opacity),'1');
 const hovered=await measure();assert.deepEqual(hovered.items,before.items,'hover and selection must not expand tiles into neighbours');
 assert.equal(await p.locator('#boardInner .bag-item[data-rarity=Uncommon] .edge').first().evaluate(e=>getComputedStyle(e).opacity),'1');
 for(const [id,school] of Object.entries({inigo:'Restoration',lucien:'Alteration',auri:'Illusion',serana:'Conjuration',player:'Destruction'})){
  await p.locator('.party43-tab[data-actor='+id+']').click();await p.waitForFunction(s=>document.querySelector('.bag-item[data-school="'+s+'"] .binding'),school);
  const now=await measure();assert.deepEqual(now.slots,before.slots,'equipment geometry must stay fixed for '+id);
 }
 // Each enlarged special item remains a separate mouse hit target.
 for(const storage of ['quest','keys']){
  await p.evaluate(()=>OuroborosReference34.cancelMove());
  const tile=p.locator('#'+storage+'Board65 .bag-item');await tile.click();
  assert.equal(await tile.evaluate(e=>e.classList.contains('active')),true);
  const contained=await tile.evaluate(e=>{const r=e.getBoundingClientRect(),b=e.parentNode.getBoundingClientRect(),a=e.querySelector('.grid-item-model').getBoundingClientRect();return r.left>=b.left&&r.right<=b.right&&r.top>=b.top&&r.bottom<=b.bottom&&a.left>r.left&&a.right<r.right&&a.top>r.top&&a.bottom<r.bottom});
  assert(contained,'special item/model must stay inside its own cells');
 }
 await p.evaluate(()=>OuroborosReference34.cancelMove());
 await p.locator('#boardInner .bag-item[data-item-index="0"]').hover();assert.match(await p.locator('#inventoryInspect57').innerText(),/^Steel Plate Armor/);
 const navigation=await p.evaluate(()=>{
  const api=OuroborosReference34,f=api.state.focus;
  Object.assign(f,{board:'main',column:0,row:15});api.moveFocus(0,1);const quest=f.board;
  f.column=9;api.moveFocus(1,0);const keys=f.board;
  f.row=0;api.moveFocus(0,-1);return [quest,keys,f.board];
 });
 assert.deepEqual(navigation,['quest','keys','main'],'D-pad must cross the relocated tray boundaries');
 await p.evaluate(()=>showScene('messages'));await p.waitForFunction(()=>!document.getElementById('scene-messages').hidden);
 const message=p.locator('.sample-message');assert((await message.boundingBox()).height<500);
 assert.equal(await message.locator('.key:visible,.key34:visible,[data-key]:visible').count(),0);
 await p.evaluate(()=>{window.testChoices=[];document.getElementById('messageYes').onclick=()=>testChoices.push('yes');document.getElementById('messageNo').onclick=()=>testChoices.push('no');});
 await p.locator('#messageYes').click();assert.deepEqual(await p.evaluate(()=>testChoices),['yes']);
 await p.locator('#promptMode').selectOption('gamepad');
 const key=async index=>{await p.evaluate(i=>{testPad.buttons[i]={pressed:true,value:1}},index);await p.waitForTimeout(80);await p.evaluate(i=>{testPad.buttons[i]={pressed:false,value:0}},index);await p.waitForTimeout(80)};
 await p.evaluate(()=>{document.getElementById('messageYes').dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));});
 await key(15);assert.equal(await p.locator('#messageNo').evaluate(e=>e.classList.contains('choice-current')),true);
 await key(0);assert.deepEqual(await p.evaluate(()=>testChoices),['yes','no'],'A must activate once');
 await key(14);await key(0);assert.deepEqual(await p.evaluate(()=>testChoices),['yes','no','yes']);
 // A live inventory confirmation shares the controller with the bag. It must
 // not be dispatched once by each listener.
 await p.evaluate(()=>{showScene('inventory');popup('Confirm','Use this item?',()=>testChoices.push('confirmed'));});
 await p.waitForFunction(()=>!document.getElementById('popup').hidden&&!document.getElementById('screen').hasAttribute('aria-busy'));
 await key(14);await key(0);
 assert.equal(await p.evaluate(()=>testChoices.filter(x=>x==='confirmed').length),1);
 assert.equal(await p.locator('#popup').evaluate(e=>e.hidden),true);
 assert.deepEqual(errors,[]);console.log(theme+': full-width larger main cells, Quest/Keys +25%, special grid visibility and mouse targets; 9 open + 7 locked complete rows; 256 usable cells; progression/expiry/sorting, bag containment, rarity, names, fixed equipment, five spell schools, compact messages, mouse and D-pad passed');
 await p.close();
}}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
