/* node tests/compact_r59.browser.cjs CHROME [proof directory] */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const [exe,proof]=process.argv.slice(2);if(proof)fs.mkdirSync(proof,{recursive:true});
function entry(skin){return pathToFileURL(path.resolve(__dirname,'../PC-Preview/Ouroboros_'+skin+'_Fix62_PC_Preview.html')).href;}
function geometry(){
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height};};
 const arch=document.getElementById('characterPanel46'),panel=document.getElementById('menuFrame48');
 const a=rect(arch),f=rect(panel),s=rect(document.getElementById('screen')),board=rect(document.getElementById('board')),buttons=[...document.querySelectorAll('#equipment>.slot42[data-forged-slot]')];
 return {width:f.w/s.w,height:f.h/s.h,center:(f.x+f.w/2-s.x)/s.w,marginTop:(f.y-s.y)/s.h,
  count:buttons.length,cols:document.getElementById('boardInner').offsetWidth/33,stems:new Set(buttons.map(b=>b.dataset.slotLabel)).size,slots:buttons.map(b=>{
   const r=rect(b.querySelector('.square42')),hit=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2);
   return {label:b.dataset.slotLabel,w:r.w,h:r.h,gap:Math.max(a.x-r.right,r.x-a.right),hit:hit?.closest('.slot42')===b,inside:r.x>f.x&&r.right<f.right&&r.y>f.y&&r.bottom<f.bottom};}),
  active:OuroborosMorph62.state.active,alive:!document.getElementById('menuWindow48').hidden};
}
(async()=>{
 const browser=await chromium.launch({executablePath:path.resolve(exe),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  for(const [skin,width,height] of [['Ultra_Silver',1203,655],['Silver',1920,1080],['Crimson',1280,720],['Ultra_Silver',3840,2160]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORT'))errors.push(r.url().split('/').pop()+': '+r.failure()?.errorText);});
   await p.goto(entry(skin)+'?scene=inventory');await p.waitForFunction(()=>window.OuroborosUnified44&&document.querySelectorAll('#equipment>[data-slot-label]').length===10);
   await p.evaluate(()=>document.fonts.ready);await p.waitForFunction(()=>!document.querySelector('#menuWindow48').hidden);
   const g=await p.evaluate(geometry);assert(g.alive&&!g.active);assert.equal(g.count,10);assert.equal(g.stems,10);assert(Math.abs(g.cols-12)<.01);
   assert(g.width>.765&&g.width<.779&&g.height>.71&&g.height<.74&&Math.abs(g.center-.5)<.002&&g.marginTop>.11);
   for(const slot of g.slots){assert(Math.abs(slot.w-slot.h)<.1&&slot.gap>=3&&slot.hit&&slot.inside,JSON.stringify(slot));}
   if(proof&&skin==='Ultra_Silver'){await p.locator('#screen').screenshot({path:path.join(proof,'inventory-'+width+'.png')});}
   await p.evaluate(()=>{window.testFrame59=document.getElementById('menuFrame48');window.startTransitions59=OuroborosMorph62.state.transitions;});
   const active=async index=>{const result=await p.evaluate(index=>{OuroborosUnified44.select(index);return [OuroborosUnified44.activeIndex(),OuroborosMorph62.state.active,window.testFrame59===document.getElementById('menuFrame48')];},index);assert.deepEqual(result,[index,false,true]);};
   await active(1);
   const art=async()=>{const n=p.locator('.study59');await n.locator('img').evaluate(im=>im.decode());return n.getAttribute('data-study');};
   assert.equal(await art(),'fire');
   const symbols=await p.locator('.magic61-category>.school-atlas46').evaluateAll(els=>els.map(e=>getComputedStyle(e).backgroundPosition));
   assert.equal(new Set(symbols).size,9,JSON.stringify(symbols));
   await p.locator('.magic42-row').filter({hasText:'Frostbite'}).hover();assert.equal(await art(),'frost');
   await p.locator('.magic42-row').filter({hasText:'Sparks'}).hover();assert.equal(await art(),'shock');
   for(const [category,study] of [[1,'alteration'],[2,'conjuration'],[3,'illusion'],[4,'restoration'],[5,'voice'],[6,'power']]){
    await p.locator('[data-magic-category="'+category+'"]').click();assert.equal(await art(),study);
   }
   await p.locator('[data-magic-category="7"]').click();assert(await p.locator('.magic42-effect-stat').count()>0);
   await p.locator('[data-magic-category="0"]').click();assert.equal(await art(),'fire');
   if(proof&&width===3840)await p.locator('#screen').screenshot({path:path.join(proof,'magic-3840.png')});
   for(const [index,folio] of [[4,'journal'],[5,'stats'],[6,'system']]){
    await active(index);await p.waitForFunction(name=>document.querySelector('.folio59').dataset.folio===name,folio);
    const bands=await p.evaluate(()=>{const r=e=>document.querySelector(e).getBoundingClientRect();return [r('.folio59').bottom,r('.pause-content').top,r('.pause-content').bottom,r('.pause-foot').top];});
    assert(bands[0]<bands[1]&&bands[2]<=bands[3],JSON.stringify(bands));
    assert.equal(await p.locator('.folio59').evaluate(e=>getComputedStyle(e,'::before').backgroundImage.includes(e.dataset.folio+'.png')),true);
    if(proof&&width===3840)await p.locator('#screen').screenshot({path:path.join(proof,folio+'-3840.png')});
   }
   await active(0);assert.equal(await p.evaluate(()=>OuroborosMorph62.state.transitions-window.startTransitions59),0);
   assert.deepEqual(errors,[]);await p.close();console.log(skin,width+'x'+height, '10 square targets, distinct art, shared frame, immediate page changes');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
