// Offline browser regression checks. This does not execute Skyrim or SKSE.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const [folder,executablePath,reportPath]=process.argv.slice(2);
if(!reportPath)throw Error('Usage: node preview-party.browser.cjs PREVIEW_FOLDER CHROMIUM REPORT_JSON');
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-gpu']});
 const report={browser:await browser.version(),skyrim_executed:false,hardware_gamepad_tested:false,materials:{}};
 for(const material of ['Crimson','Silver']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[],failed=[];
  // CI has no HID access. Manual prompt selection is still exercised below.
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push(r.url()));
  await page.goto(pathToFileURL(path.join(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`)).href);
  await page.waitForFunction(()=>window.__previewStartup?.ready);await page.evaluate(()=>document.fonts.ready);
  await page.locator('[data-screen="inventory"]').click();
  assert.equal(await page.locator('.party43-tab').count(),5);
  const colors=await page.locator('.stats42 .t').evaluateAll(es=>[40,76,112].map(y=>getComputedStyle(es.find(e=>parseFloat(e.style.left)===167&&parseFloat(e.style.top)===y)).color));
  assert.deepEqual(colors,['rgb(232, 106, 118)','rgb(109, 185, 239)','rgb(121, 205, 143)']);
  await page.locator('[data-actor="inigo"][role="tab"]').click();
  assert.equal(await page.locator('#invLevel').textContent(),'LEVEL 20');
  assert.equal(await page.locator('.locked-cell').count(),0);
  assert.equal(await page.locator('#boardInner .bag-item').count(),7);
  assert.equal(await page.locator('#sortButton').isVisible(),false);
  assert.match(await page.locator('#equipment [data-kind="weapon"]').getAttribute('title'),/Iron Sword/);
  assert.equal(await page.evaluate(()=>OuroborosParty43.book.images.has('inigo')),false);
  await page.waitForFunction(()=>OuroborosParty43.book.images.get('inigo')?.level===20);
  await page.getByRole('button',{name:'Follower: +6 levels',exact:true}).click();
  await page.waitForTimeout(3100);
  assert.equal(await page.evaluate(()=>OuroborosParty43.book.images.get('inigo').level),20);
  await page.getByRole('button',{name:'Follower: +1 level',exact:true}).click();
  await page.waitForFunction(()=>OuroborosParty43.book.images.get('inigo')?.level===27);
  await page.locator('[data-actor="lucien"][role="tab"]').click();
  await page.locator('[data-actor="auri"][role="tab"]').click();
  await page.waitForFunction(()=>OuroborosParty43.book.images.has('auri'));
  assert.equal(await page.evaluate(()=>OuroborosParty43.book.images.has('lucien')),false);
  const geometry=await page.locator('#boardInner .bag-item').evaluateAll(es=>es.map(e=>({x:+e.dataset.col,y:+e.dataset.row,w:+e.dataset.w,h:+e.dataset.h})));
  const occupied=new Set();for(const r of geometry){assert(r.x>=0&&r.y>=0&&r.x+r.w<=12&&r.y+r.h<=22);for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){const k=y*12+x;assert(!occupied.has(k));occupied.add(k);}}
  await page.getByRole('button',{name:'Next party',exact:true}).click();
  assert.equal(await page.locator('.party43-tab').count(),1);
  assert.equal(await page.evaluate(()=>OuroborosParty43.active().id),'taliesin');
  await page.evaluate(()=>{const a=OuroborosParty43.active();a.originalItems=a.items;a.items=Array(100).fill(0);OuroborosParty43.draw();});
  assert.equal(await page.locator('#followerItems43').isVisible(),true);
  await page.getByRole('button',{name:'Next items',exact:true}).click();
  assert.match(await page.locator('#followerItems43').textContent(),/2 \/ /);
  await page.evaluate(()=>{const a=OuroborosParty43.active();a.items=a.originalItems;OuroborosParty43.draw();});
  await page.getByRole('button',{name:'Previous party',exact:true}).click();
  await page.locator('[data-actor="inigo"][role="tab"]').click();
  await page.locator('#screen').screenshot({path:path.join(path.dirname(reportPath),material.toLowerCase()+'-follower.png')});
  for(const width of [1280,1920]){
   await page.setViewportSize({width,height:1080});
   const boxes=await page.locator('#equipment .square42').evaluateAll(es=>es.map(e=>{const b=e.getBoundingClientRect();return {w:b.width,h:b.height};}));
   assert(boxes.every(b=>Math.abs(b.w-b.h)<.1));
   const fit=await page.locator('.party43-tab .name').evaluateAll(es=>es.every(e=>e.scrollWidth<=e.clientWidth));assert(fit,'Follower names must fit their tabs');
  }
  await page.locator('[data-actor="player"][role="tab"]').click();
  assert.equal(await page.locator('.locked-cell').count(),132);
  assert.equal(await page.locator('#sortButton').isVisible(),true);
  await page.locator('#sortButton').click();await page.locator('#sortButton').click();
  await page.locator('#promptMode').selectOption('gamepad');await page.mouse.move(10,10);await page.keyboard.press('z');
  assert.equal(await page.locator('#promptMode').inputValue(),'gamepad');
  await page.locator('#inventoryTabs').getByRole('button',{name:'MAGIC',exact:true}).click();
  assert.equal(await page.locator('.party43-tabs').isVisible(),false);
  await page.locator('#inventoryTabs').getByRole('button',{name:'INVENTORY',exact:true}).click();
  assert.equal(await page.locator('.party43-tabs').isVisible(),true);
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  report.materials[material]={passed:true,checks:['resource colours','follower data and equipment','3-second capture delay','7-level refresh','selection cancels stale capture','roster pagination','inventory pagination','no overlapping items','square slots','fitted names at 1280 and 1920','return to player and sorting','manual prompt mode','magic page isolation'],page_errors:errors,failed_requests:failed};
  await page.close();
 }
 await browser.close();fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
