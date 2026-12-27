/* Exercise the actual offline inventory, including locked-cell input and the preview level-up control. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {PNG}=require('pngjs');

(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try {
  const page=await browser.newPage({viewport:{width:1600,height:1000}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const url=pathToFileURL(path.resolve(__dirname,'../PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html'));
  await page.goto(url.href+'?scene=inventory');
  await page.waitForFunction(()=>window.OuroborosForged?.state.entries===36&&!document.querySelector('#menuWindow48').hidden);
  const board=page.locator('#board'),inner=page.locator('#boardInner');
  const locks=inner.locator(':scope>.locked-cell');
  const pane=page.getByRole('slider',{name:'Stamina level-ups',includeHidden:true});
  if(!await pane.isVisible())await page.getByRole('button',{name:'Preview tools',exact:true}).click();
  const state=async (level,bonus=0)=>{
   const count=Math.min(264,132+4*level+bonus);
   await page.waitForFunction(({count,level})=>{
    const held=document.querySelectorAll('#boardInner>.locked-cell');
    return held.length===264-count && document.getElementById('forgedTools')?.textContent==='' &&
      document.querySelectorAll('.forged-fact>b')[2]?.textContent==='121 / '+count &&
      document.querySelector('#forgedCard [data-stat=stamina] b')?.textContent===String(100+level*10);
   },{count,level});
   const addresses=await locks.evaluateAll(nodes=>nodes.map(n=>+n.style.top.slice(0,-2)/33*12+ +n.style.left.slice(0,-2)/33));
   assert.deepEqual(addresses,Array.from({length:264-count},(_,i)=>i+count));
  };
  await state(0);
  assert.equal(await inner.evaluate(n=>n.offsetWidth/33),12);
  assert.equal(await inner.evaluate(n=>n.offsetHeight/33),22);
  const first=await locks.first().boundingBox(),last=await locks.last().boundingBox(),frame=await board.boundingBox();
  assert(last.x+last.width<=frame.x+frame.width+1&&last.y+last.height<=frame.y+frame.height+1);
  assert(first.x>=frame.x&&first.y>=frame.y);
  assert.equal(await locks.first().evaluate(n=>getComputedStyle(n,'::before').content),'"×"');
  // Read the rendered pixels. Both diagonal arms of the X must be visible in each sealed cell.
  const image=PNG.sync.read(await inner.screenshot());
  for(let id=132;id<264;id++){
   const col=id%12,row=Math.floor(id/12),red=new Set();
   for(let y=Math.ceil(row*image.height/22);y<(row+1)*image.height/22;y++)for(let x=Math.ceil(col*image.width/12);x<(col+1)*image.width/12;x++){
    const u=x*12/image.width-col-.5,v=y*22/image.height-row-.5;
    if(Math.abs(u)<.035||Math.abs(v)<.035||Math.max(Math.abs(u),Math.abs(v))>.36)continue;
    const p=(y*image.width+x)*4;
    if(image.data[p]>75&&image.data[p]>1.45*image.data[p+1]&&image.data[p]>1.32*image.data[p+2])red.add((u>0?1:0)+(v>0?2:0));
   }
   assert.equal(red.size,4,'drawn X at physical slot '+(id+1));
  }
  const tile=id=>inner.locator('.bag-item[data-item-index="'+id+'"]');
  const position=id=>tile(id).evaluate(n=>[+n.dataset.col,+n.dataset.row]);
  const held=()=>page.evaluate(()=>OuroborosReference34.state.focus.holding);
  async function clickCell(x,y){const r=await inner.boundingBox();await page.mouse.click(r.x+(x+.5)*r.width/12,r.y+(y+.5)*r.height/22);}
  const original=await position(10);
  await tile(10).click();assert.equal(await held(),10);
  await clickCell(0,11);assert.equal(await held(),10);assert.deepEqual(await position(10),original);
  await pane.fill('1');await state(1);
  await clickCell(0,11);assert.equal(await held(),null);assert.deepEqual(await position(10),[0,11]);
  await tile(1).click();await clickCell(3,10);assert.equal(await held(),1);
  await page.keyboard.press('Escape');assert.equal(await held(),null);
  await page.getByRole('button',{name:'Sample carry potion: +5 slots',exact:true}).click();await state(1,5);
  await page.getByRole('button',{name:'Expire carry bonus',exact:true}).click();await state(1);
  assert.deepEqual(await position(10),[0,11]);
  for(let n=2;n<=33;n++){await pane.fill(String(n));await state(n);}
  await page.getByRole('button',{name:'Sample carry potion: +5 slots',exact:true}).click();await state(33,5);
  await page.getByRole('button',{name:'Expire carry bonus',exact:true}).click();await state(33);
  await pane.fill('1');await state(1);
  await page.getByRole('button',{name:'Keys',exact:true}).click();
  assert.equal(await inner.locator('.bag-item:not(.forged-muted)').count(),0);assert.equal(await page.locator('#keysBoard65>.bag-item:not(.forged-muted)').count(),1);
  assert.deepEqual(await position(10),[0,11]);assert.equal(await locks.count(),128);
  await page.getByRole('button',{name:'All items',exact:true}).click();
  await tile(10).focus();await page.keyboard.press('PageDown');await page.keyboard.press('PageUp');
  await board.hover();await page.mouse.wheel(0,1200);
  const scroll=await board.evaluate(n=>[n.scrollLeft,n.scrollTop,getComputedStyle(n).overflowY]);
  assert.deepEqual(scroll,[0,0,'clip']);assert.deepEqual(await position(10),[0,11]);
  assert.equal(await page.getByRole('button',{name:/item page|Arrange physical slots|Browse items/}).count(),0);
  await page.getByRole('tab',{name:'Inigo inventory and stats',exact:true}).click();
  await page.waitForFunction(()=>OuroborosForged.state.owner==='inigo'&&document.querySelector('.forged-status').textContent===OuroborosForged.state.entries+' items'&&document.querySelector('.forged-hint').textContent==='Companion inventory');
  assert.equal(await locks.count(),0);
  // Large companion fixture: keep every packed item on the same non-scrolling surface.
  await page.evaluate(()=>{const actor=OuroborosParty43.active();actor.items.push(...Array(48).fill(0));renderGrid();});
  await page.waitForFunction(()=>OuroborosForged.state.entries===55);
  const overflow=await inner.evaluate(n=>{
   const r=document.getElementById('board').getBoundingClientRect();
   return {scroll:document.getElementById('board').scrollTop,rows:+document.getElementById('board').dataset.rows,
    visible:[...n.querySelectorAll('.bag-item')].every(e=>{const a=e.getBoundingClientRect();return a.top>=r.top-.5&&a.bottom<=r.bottom+.5&&a.left>=r.left-.5&&a.right<=r.right+.5;})};
  });
  assert(overflow.rows>22&&overflow.visible&&overflow.scroll===0,JSON.stringify(overflow));
  await page.getByRole('tab',{name:'Player inventory and stats',exact:true}).click();await state(1);
  assert.deepEqual(await position(10),[0,11]);
  await page.evaluate(()=>OuroborosUnified44.select(1));await page.evaluate(()=>OuroborosUnified44.select(0));await state(1);
  await pane.fill('0');await state(0);assert.notDeepEqual(await position(10),[0,11]);
  assert.deepEqual(errors,[]);console.log('All 34 Stamina settings, all 132 painted Xs, item placement, partial footprints, bonus expiry, filters, fixed viewport and actor changes passed.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
