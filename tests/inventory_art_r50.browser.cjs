/* Run with a local Chromium executable and, optionally, the standalone chooser. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),[chromePath,standalone]=process.argv.slice(2);
const dir=path.join(__dirname,'..','PC-Preview'),offline=f=>pathToFileURL(f).href;
async function inventoryReady(p){
 await p.waitForFunction(()=>window.OuroborosInventoryRestoration50&&
  document.querySelector('.r52-host')?.shadowRoot?.querySelector('.sheet')?.naturalWidth>=640&&
  [...document.querySelector('.r52-host').shadowRoot.querySelectorAll('img[src]')].every(im=>im.complete&&im.naturalWidth));
 await p.evaluate(()=>document.fonts.ready);
}
async function checkChooser(browser){
 const p=await browser.newPage({acceptDownloads:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(offline(standalone?path.resolve(standalone):path.join(dir,'INVENTORY-ART.html')));
 const rows=await p.evaluate(()=>OuroborosInventoryArt50.rows);
 assert.equal(rows.length,53);
 for(const row of rows){
  await p.selectOption('#group',row.group);await p.selectOption('#slot',row.key);
  assert.equal(await p.locator('#slotName').textContent(),row.label);assert.equal(await p.locator('#choices .choice').count(),row.files.reference?4:3);
 }
 await p.selectOption('#group','Primary stats');await p.selectOption('#slot','health.frame');
 const before=await p.evaluate(()=>OuroborosInventoryArt50.values());await p.locator('#choices .choice').getByText('Nordic',{exact:true}).click();
 const changed=await p.evaluate(()=>OuroborosInventoryArt50.values());assert.deepEqual(changed,{...before,'health.frame':'nordic'});
 await p.selectOption('#light','deep');assert.equal(await p.evaluate(()=>OuroborosInventoryArt50.light()),'deep');
 const [download]=await Promise.all([p.waitForEvent('download'),p.click('#export')]);
 assert.equal(download.suggestedFilename(),'OuroborosInventoryArt.ini');const file=fs.readFileSync(await download.path());
 assert(file.toString().includes('health.frame=nordic\r\n'));assert(file.toString().includes('ContactShadows=deep'));
 await p.reload();assert.equal(await p.evaluate(()=>OuroborosInventoryArt50.get('health.frame')),'nordic');
 for(const [input,expected] of [[Buffer.from('[Artwork]\nhealth.icon=invalid'),'No valid'],[file,'Imported']]){
  await p.setInputFiles('#file',{name:'choices.ini',mimeType:'text/plain',buffer:input});
  await p.waitForFunction(text=>document.getElementById('notice').textContent.startsWith(text),expected);
 }
 for(const mode of ['off','soft','deep']){
  await p.selectOption('#light',mode);await p.waitForFunction(()=>[...document.querySelectorAll('#context img')].every(im=>im.complete&&im.naturalWidth));
 }
 assert.deepEqual(errors,[]);await p.close();console.log('53 selector positions, isolated choices, persistence, real download and reimport passed');
}
async function checkSkin(browser,skin,w,h){
 const p=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'no-preference'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const url=offline(path.join(dir,'Ouroboros_'+skin+'_Fix62_PC_Preview.html'));
 await p.goto(url+'?scene=inventory');await inventoryReady(p);
 const measurements=await p.evaluate(()=>{
  const root=document.querySelector('.r52-host'),sr=root.shadowRoot,rect=n=>n.getBoundingClientRect();
  const fields=[...sr.querySelectorAll('[data-field]')],rows=['regen_health','regen_magicka','regen_stamina'].map(k=>{
   const icon=rect(sr.querySelector('[data-place="'+k+'.icon"]')),v=rect(sr.querySelector('[data-field="'+k+'"]')),body=rect(root);
   const labelStart=body.left+(186-68)*body.width/640;return [labelStart-icon.right,v.left-labelStart,body.right-v.right];});
  const other=[...document.querySelector('.stats42').children].filter(n=>!n.matches('.r52-host,.r52-ledger,.r57-base,.r57-joint')&&n.getClientRects().length);
  return {rows,other:other.map(n=>n.className),name:sr.querySelector('[data-field=name]').textContent,
   statsRatio:root.clientWidth/root.clientHeight,text:fields.map(n=>n.textContent),header:getComputedStyle(document.querySelector('.menu-title45')).fontFamily,
   sheetFace:getComputedStyle(sr.querySelector('[data-field=health]')).fontFamily,cover:getComputedStyle(document.querySelector('#menuCover49')).backgroundImage};
 });
 assert.equal(measurements.name,'DOVAHKIIN');assert.equal(measurements.other.length,0,JSON.stringify(measurements.other));
 assert(Math.abs(measurements.statsRatio-640/(skin==='Ultra_Silver'?810:661))<.006);assert(measurements.header.includes('OuroborosInventoryIronbound'));assert(measurements.sheetFace.includes('OuroborosPanelType52'));
 assert(measurements.text.includes('74 / 132')&&measurements.text.includes('45%'));assert(skin==='Ultra_Silver'?/r58\/cover(?:-hd)?\.png/.test(measurements.cover):measurements.cover.includes('art-r54/pause-cover.png'));
 assert(measurements.rows.every(row=>row.every(x=>x>1)),JSON.stringify(measurements.rows));
 const original=await p.locator('#menuFrame48').elementHandle();
 for(const mode of ['deep','off','soft']){
  await p.evaluate(m=>OuroborosInventoryArt50.setLight(m),mode);
  const f=skin==='Ultra_Silver'?'r58/stats'+(mode==='off'?'':'-'+mode)+'.png':mode==='off'?'r52/reference-panel.png':'r52/'+mode+'/reference-panel.png';
  await p.waitForFunction(file=>document.querySelector('.r52-host').shadowRoot.querySelector('.sheet').src.endsWith(file),f);
 }
 await p.evaluate(()=>OuroborosInventoryArt50.set('health.frame','nordic'));
 await p.waitForFunction(()=>document.querySelector('.r52-host').shadowRoot.querySelector('[data-place="health.frame"]').style.borderImageSource.includes('nordic-rim'));
 for(const dest of [1,4,6,0]){
  await p.evaluate(i=>OuroborosUnified44.select(i),dest);
  await p.waitForFunction(i=>OuroborosUnified44.activeIndex()===i&&!OuroborosMorph62.state.active,dest,{timeout:16000});
  assert(await original.evaluate(n=>n===document.querySelector('#menuFrame48')));
 }
 await inventoryReady(p);for(const side of ['prev','next']){
  const control=p.locator('#unifiedNav44 .'+side);await control.hover();assert.equal(await control.locator('.selection48-border,.focus-halo-r27').count(),0);
  assert(await control.locator('span').evaluate(n=>getComputedStyle(n,'::after').height==='1px'));
 }
 await p.locator('.party43-tab[data-actor="inigo"]').click();
 await p.waitForFunction(()=>document.querySelector('.r52-host').shadowRoot.querySelector('[data-field=name]').textContent==='INIGO');
 assert.equal(await p.locator('.r52-host').locator('[data-field=health]').textContent(),'250');
 assert.equal(await p.locator('.r52-host').locator('[data-bar=xp]').getAttribute('aria-valuetext'),'Experience unavailable for companion');
 await p.locator('.party43-tab[data-actor="player"]').click();
 await p.waitForFunction(()=>document.querySelector('.r52-host').shadowRoot.querySelector('[data-field=name]').textContent==='DOVAHKIIN');
 await p.locator('.r52-host').locator('button[data-place="carry.frame"]').click();
 await p.waitForFunction(()=>!document.getElementById('popup').hidden&&!OuroborosMorph62.state.active);
 await p.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log(skin,w+'×'+h,'reference sheet, 3 contact modes, actor data, carry action, header focus and shared-window tab return passed');await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:path.resolve(chromePath),args:['--no-sandbox','--allow-file-access-from-files','--disable-gpu','--disable-dev-shm-usage']});
 try{await checkChooser(b);for(const args of [['Ultra_Silver',1280,720],['Silver',2560,1440],['Crimson',1920,1080]])await checkSkin(b,...args);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
