/* Actual shipping UI: five distinct authored rarity frames, readable long
   records, independent scrolling, native scale, and controller focus. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const chrome=process.argv[2],entry=path.resolve(process.argv[3]||path.join(root,'PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html'));
const output=path.resolve(process.argv[4]||path.join(root,'test-output/rarity-tooltips'));
const proof=process.env.OUROBOROS_BOOK_PROOF;
const tiers=['common','uncommon','rare','exquisite','gold'];
const frames=p=>p.evaluate(()=>new Promise(async resolve=>{for(let i=0;i<12;i++)await new Promise(requestAnimationFrame);resolve();}));
(async()=>{
 fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch({executablePath:path.resolve(chrome),args:['--no-sandbox','--disable-gpu','--allow-file-access-from-files','--disable-dev-shm-usage']});
 const report={entry,errors:[],cases:[],overflow:{},controller:{}};
 try{
  const p=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1,reducedMotion:'reduce',offline:true});
  p.on('pageerror',e=>report.errors.push(e.message));
  await p.goto(pathToFileURL(entry).href+'?scene=inventory');
  await p.waitForFunction(()=>window.__previewDelivery?.ready);
  await p.evaluate(()=>Promise.all([OuroborosBookCovers.ready,OuroborosStatsOverlay.ready,OuroborosTooltipArt.ready,document.fonts.ready]));
  if(proof){
   const contract=JSON.parse(fs.readFileSync(proof,'utf8'));
   await p.evaluate(async record=>{Object.assign(OuroborosBookCovers.contracts['carved-walnut'],record);await OuroborosBookCovers.set('carved-walnut');document.querySelectorAll('.book-cover-canvas').forEach(n=>n.remove());OuroborosBookCovers.refresh();},contract);
  }
  await p.locator('#fullscreen').click();await p.waitForFunction(()=>!!document.fullscreenElement&&!OuroborosMorph62.state.active);await frames(p);
  const models=await p.evaluate(()=>[...document.querySelectorAll('#boardInner .bag-item,.side-cells65 .bag-item,#equipment .slot42')].map(n=>({model:OuroborosInventoryInspect.model(n),selector:n.matches('.slot42')?'#equipment .slot42[data-kind="'+n.dataset.kind+'"]':'#'+n.parentElement.id+' .bag-item[data-item-index="'+n.dataset.itemIndex+'"]'})).filter(r=>r.model));
  const targets=Object.fromEntries(tiers.map(id=>[id,models.find(r=>r.model.rarity===id)]));
  for(const id of tiers)assert(targets[id],id+' exists as an actual player item or equipped instance');
  const tip=p.locator('#inventoryInspect57');
  async function inspect(selector){
   await p.locator(selector).hover();
   await p.waitForFunction(()=>OuroborosInventoryInspect.state().visible&&OuroborosInventoryInspect.state().artReady);
   await frames(p);
  }
  async function check(name,capture=true){
   const state=await p.evaluate(()=>{
    const tip=document.getElementById('inventoryInspect57'),body=tip.querySelector('.inspect-body'),head=tip.querySelector('.inspect-name'),canvas=tip.querySelector('canvas');
    const box=n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
    return{...OuroborosInventoryInspect.state(),box:box(tip),viewport:box(document.getElementById('viewport')),header:box(head),body:box(body),titleFont:parseFloat(getComputedStyle(head).fontSize),bodyFont:parseFloat(getComputedStyle(body).fontSize),rarityFont:parseFloat(getComputedStyle(tip.querySelector('.inspect-rarity')).fontSize),bodyFits:body.scrollWidth<=body.clientWidth,titleFits:head.scrollWidth<=head.clientWidth,sourceScale:Number(tip.dataset.referenceScale),pieces:Number(canvas.dataset.framePieces),backing:[canvas.width,canvas.height],pixels:[canvas.clientWidth,canvas.clientHeight],parent:tip.parentElement.id};
   });
   assert(state.visible&&state.artReady,name+' is visible with authored art');
   assert.equal(state.pieces,2,name+' has one complete header and one complete footer');
   assert.equal(state.parent,'viewport','the tooltip cannot be painted under the upper menu');
   assert.equal(state.titleFont,22);assert.equal(state.bodyFont,17,'long content never reduces the font');assert.equal(state.rarityFont,17);
   assert(state.bodyFits&&state.titleFits,name+' has no horizontal text clipping');
   const {box:b,viewport:v}=state;
   assert(b.x>=v.x-1&&b.y>=v.y-1&&b.right<=v.right+1&&b.bottom<=v.bottom+1,name+' is wholly contained in the viewport');
   assert(Math.abs(b.w-360*.78*Math.min(v.w/1536,v.h/864))<1,name+' uses native base-menu scale');
   assert(state.backing[0]>=state.pixels[0]*2&&state.backing[1]>=state.pixels[1]*2,'artwork backing remains sharp after resize');
   if(capture){
    const file=path.join(output,name+'.png');
    await p.screenshot({path:file,clip:{x:Math.max(0,Math.floor(b.x-5)),y:Math.max(0,Math.floor(b.y-5)),width:Math.ceil(b.w+10),height:Math.ceil(b.h+10)}});
    state.image=file;
    if(['gold-full','long-name-compact','controller-focus-compact'].includes(name)){
     state.scene=path.join(output,name+'-scene.png');await p.screenshot({path:state.scene});
    }
   }
   report.cases.push({name,...state});return state;
  }
  for(const id of tiers){await inspect(targets[id].selector);const state=await check(id+'-full');assert.equal(state.record.rarity,id);assert.equal(state.record.id,targets[id].model.id);}
  const common=targets.common.selector;
  await p.evaluate(selector=>{
   const node=document.querySelector(selector),m=OuroborosInventoryInspect.model(node),old=itemData[m.id][0],facts=OuroborosConcept43.sampleItemFacts[old]||{};
   window.__rarityTestOriginal={id:m.id,name:old,facts:{...facts}};
   const name='Legendary Weathered Cuirass of the Far Northern Watch and the Last Unbroken Oath';
   itemData[m.id][0]=name;
   OuroborosConcept43.sampleItemFacts[name]={...facts,tempering:'Legendary',effects:Array.from({length:4},(_,i)=>'Recorded property '+(i+1)+': '+('Protection against bitter cold and lingering frost, with the full measured effect retained for careful reading. ').repeat(5)),description:('The cuirass bears repairs from many northern journeys; its exact inscription is preserved without abbreviations or a smaller font. ').repeat(8)};
   OuroborosInventoryInspect.show(node);
  },common);
  await inspect(common);const long=await check('long-name-full');
  assert.equal(long.record.rarity,'common','name and tempering never determine enchantment rarity');
  assert.equal(long.record.tempering,'Legendary');assert(long.overflow,'long details scroll inside the complete frame');
  const headerBefore=long.header,topBefore=long.scrollTop;
  await p.keyboard.down('Alt');await p.mouse.wheel(0,480);await p.keyboard.up('Alt');await frames(p);
  const afterWheel=await check('long-scroll-full');assert(afterWheel.scrollTop>topBefore,'Alt+wheel scrolls details');assert.deepEqual(afterWheel.header,headerBefore,'title and rarity stay fixed');
  await p.keyboard.press('Alt+PageDown');await frames(p);
  const afterPage=await p.evaluate(()=>OuroborosInventoryInspect.state());assert(afterPage.scrollTop>afterWheel.scrollTop,'Alt+PageDown reaches later details');
  await p.keyboard.press('Alt+PageUp');await frames(p);
  const beforeNormal=await p.evaluate(()=>OuroborosInventoryInspect.state());
  await p.mouse.wheel(0,120);await frames(p);
  const normal=await p.evaluate(()=>OuroborosInventoryInspect.state());assert.equal(normal.scrollTop,beforeNormal.scrollTop,'ordinary wheel input is not stolen by the tooltip');
  report.overflow={initial:topBefore,afterWheel:afterWheel.scrollTop,afterPage:afterPage.scrollTop,afterPageUp:beforeNormal.scrollTop,afterNormalWheel:normal.scrollTop};
  await p.evaluate(()=>document.exitFullscreen());await p.waitForFunction(()=>!document.fullscreenElement);
  await p.setViewportSize({width:1139,height:663});await p.locator('#fullscreen').click();await p.waitForFunction(()=>!!document.fullscreenElement);await frames(p);
  await inspect(common);await check('long-name-compact');
  for(const id of tiers){await inspect(targets[id].selector);await check(id+'-compact');}
  // Existing directional focus owns item selection. The tooltip only observes it.
  await p.locator('#promptMode').selectOption('gamepad');await p.locator(common).focus();await frames(p);
  assert((await p.evaluate(()=>OuroborosInventoryInspect.state())).visible,'controller-focused item is inspected');
  await check('controller-focus-compact');
  await p.evaluate(()=>{for(let i=0;i<8;i++)OuroborosReference34.moveFocus(0,1);});await frames(p);
  const controller=await p.evaluate(()=>({focus:{...OuroborosReference34.state.focus},tooltip:OuroborosInventoryInspect.state()}));
  assert(!controller.tooltip.visible,'moving directional focus to empty grid space dismisses stale item details');report.controller=controller;
  await p.locator('#promptMode').selectOption('keyboard');
  await p.evaluate(selector=>{
   const node=document.querySelector(selector),model=OuroborosInventoryInspect.model(node),old=itemData[model.id][0],name=Array(180).fill('The Unbroken Ancestor').join(' ');
   itemData[model.id][0]=name;OuroborosConcept43.sampleItemFacts[name]=OuroborosConcept43.sampleItemFacts[old];OuroborosInventoryInspect.show(node);
  },common);await frames(p);
  report.extremeTitle=await p.evaluate(()=>{
   const tip=document.getElementById('inventoryInspect57'),body=tip.querySelector('.inspect-body'),title=tip.querySelector('.inspect-header');
   const before=body.scrollTop;OuroborosInventoryInspect.scrollDetails(1000000);
   return{scrollTitle:tip.dataset.scrollTitle,titleInBody:title.parentElement===body,titleFont:parseFloat(getComputedStyle(title.querySelector('h2')).fontSize),bodyFont:parseFloat(getComputedStyle(body).fontSize),before,after:body.scrollTop,max:body.scrollHeight-body.clientHeight};
  });
  assert.equal(report.extremeTitle.scrollTitle,'true');assert(report.extremeTitle.titleInBody,'an exceptional overlong name remains reachable in the reading surface');
  assert.equal(report.extremeTitle.titleFont,22);assert.equal(report.extremeTitle.bodyFont,17);assert.equal(report.extremeTitle.after,report.extremeTitle.max);
  assert.deepEqual(report.errors,[]);
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({cases:report.cases.length,rarities:tiers,overflow:report.overflow,errors:report.errors,report:path.join(output,'report.json')}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
