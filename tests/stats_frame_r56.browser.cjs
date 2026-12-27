/* Compare live R57 inventory with R56. Run with CHROMIUM R56_ROOT PROOF_DIR. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [chrome,base,proof]=process.argv.slice(2),current=path.resolve(__dirname,'..');
fs.mkdirSync(proof,{recursive:true});
const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
async function open(b,root,skin,viewport){
 const p=await b.newPage({viewport,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.join(root,'PC-Preview','Ouroboros_'+skin+'_Fix62_PC_Preview.html')).href+'?scene=inventory');
 await p.waitForFunction(()=>document.querySelector('.r52-host')?.shadowRoot?.querySelector('.sheet')?.naturalWidth&&OuroborosUnified44.activeIndex()===0&&!OuroborosMorph62.state.active);
 await p.evaluate(()=>document.fonts.ready);await p.evaluate(frame);await p.locator('#screen').scrollIntoViewIfNeeded();
 return {p,errors};
}
const geometry=()=>{
 const rect=n=>[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight];
 return {grid:rect(document.querySelector('#board')),locks:document.querySelectorAll('.locked-cell').length,
  slots:[...document.querySelectorAll('#equipment .slot42')].map(rect),items:[...document.querySelectorAll('#board .bag-item')].map(rect),
  character:rect(document.querySelector('#characterPanel46')),sheet:rect(document.querySelector('.r52-host'))};
};
const metrics=()=>{
 const rel=document.querySelector('.r57-base'),r=rel.getBoundingClientRect(),panel=rel.parentElement.getBoundingClientRect(),g=document.querySelector('.r52-ledger').getBoundingClientRect(),sheet=document.querySelector('.r52-host'),sr=sheet.shadowRoot;
 const legends=[...sr.querySelectorAll('.legend')],rate=sr.querySelector('[data-field=regen_health]');
 return {ratios:[(r.left-panel.left)/panel.width,r.width/panel.width,r.width/r.height],join:[r.top-g.bottom,r.bottom-panel.bottom,g.left-r.left,g.right-r.right],
  pointer:getComputedStyle(rel).pointerEvents,hidden:rel.getAttribute('aria-hidden'),source:getComputedStyle(rel).backgroundImage,
  actors:[...document.querySelectorAll('.party43-tab .name')].map(n=>[n.textContent,n.clientWidth,n.scrollWidth]),
  legible:sr.querySelector('.page').hasAttribute('data-legible57'),w:sheet.getBoundingClientRect().width,
  shown:legends.filter(n=>n.offsetHeight>0).length,captions:legends.map(n=>[n.textContent,n.clientWidth,n.scrollWidth]),
  rateClear:legends[9].getBoundingClientRect().right<=rate.getBoundingClientRect().left,
  old:document.querySelector('.r55-inspect,.r56-binding,.r56-carving')!==null};
};
function compareImage(file,reference){
 // A one-pixel antialiased edge depends on subpixel placement. Compare the carved
 // interior with the actual approved image at the measured on-screen size.
 const code=`from PIL import Image,ImageFilter
import numpy as np,sys
shot=Image.open(sys.argv[1]).convert('RGB');src=Image.open(sys.argv[2]).convert('RGB')
import hashlib
assert hashlib.sha256(open(sys.argv[2],'rb').read()).hexdigest()=='72bc92e27b937258ba098c69e116bda939254517e0b2599ad47bb7f649ff5b63'
# The UI passes through two transformed boxes. Compare at a common scale so a
# compositor's subpixel offset does not discard a matching carved ridge.
a,b=[np.asarray(im.resize((128,32),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.65)),dtype=float) for im in (shot,src)]
a,b=a[2:-2,2:-2],b[2:-2,2:-2]
d=np.abs(a-b);corr=np.corrcoef(a.ravel(),b.ravel())[0,1]
assert d.mean()<5.5 and corr>.89,(shot.size,d.mean(),corr)
print('approved carving vs render, mean absolute RGB error %.2f/255'%d.mean())`;
 return execFileSync('python',['-c',code,file,reference],{encoding:'utf8'}).trim();
}
(async()=>{const b=await chromium.launch({executablePath:path.resolve(chrome),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 for(const [skin,w,h] of [['Ultra_Silver',2560,1440],['Silver',3840,2160],['Crimson',1280,720],['Ultra_Silver',1203,655]]){
  const viewport={width:w,height:h};const {p:before}=await open(b,path.resolve(base),skin,viewport),layout=await before.evaluate(geometry);
  assert.equal(await before.locator('.r56-carving').count(),1);await before.close();
  const {p,errors}=await open(b,current,skin,viewport);assert.deepEqual(await p.evaluate(geometry),layout);
  await p.evaluate(async()=>{const im=new Image();im.src='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r57/stats-base.png';await im.decode();});
  const m=await p.evaluate(metrics);
  assert.equal(m.pointer,'none');assert.equal(m.hidden,'true');assert(!m.old);assert.match(m.source,/r57\/stats-base\.png/);
  assert(Math.abs(m.ratios[0]-4/498)<.002&&Math.abs(m.ratios[1]-490/498)<.002&&Math.abs(m.ratios[2]-490/124)<.02,JSON.stringify(m.ratios));
  assert(m.join.every(v=>Math.abs(v)<1.1),JSON.stringify(m.join));assert.equal(m.legible,16*m.w/640<11);assert.equal(m.shown,m.legible?12:0);
  assert(m.actors.every(([,cw,sw])=>sw<=cw+1),JSON.stringify(m.actors));if(m.legible){assert(m.rateClear);assert(m.captions.every(([,cw,sw])=>sw<=cw+1),JSON.stringify(m.captions));}
  const tag=skin+'-'+w;const file=path.join(proof,tag+'-r57-carving.png');await p.locator('.r57-base').screenshot({path:file,animations:'disabled'});
  console.log(skin,w+'x'+h,compareImage(file,path.join(current,'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r57/stats-base.png')),'captions live:',m.legible);
  await p.locator('.side-stats').screenshot({path:path.join(proof,tag+'-r57-right.png'),animations:'disabled'});
  await p.locator('#screen').screenshot({path:path.join(proof,tag+'-r57-inventory.png'),animations:'disabled'});
  if(m.legible){
   const check=await p.evaluate(()=>{
    const sr=document.querySelector('.r52-host').shadowRoot,labels=sr.querySelectorAll('.legend');
    const ink=n=>{const r=document.createRange();r.selectNodeContents(n);return r.getBoundingClientRect();};
    return [24,999,1000,65535].every(value=>{
     OuroborosStats52.sheet.paint({...OuroborosSheet52.sample,level:value});
     const level=sr.querySelector('[data-field=level]'),exp=ink(labels[4]);
     return level.textContent===String(value)&&ink(labels[3]).right<ink(level).left&&ink(level).right<exp.left&&exp.right<sr.querySelector('[data-bar=xp]').getBoundingClientRect().left;
    });
   });assert(check,'Level / value / EXP wells must stay distinct through 65535');
  }
  const footer=await p.locator('.r57-base').elementHandle();
  await p.locator('.party43-tab[data-actor=inigo]').click();await p.waitForFunction(()=>OuroborosParty43.active().id==='inigo'&&document.querySelector('.r52-ledger').innerText.includes('105'));
  await p.locator('.party43-tab[data-actor=inigo]').focus();await p.keyboard.press('End');await p.waitForFunction(()=>OuroborosParty43.active().id==='taliesin'&&document.activeElement?.dataset.actor==='taliesin');
  await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>OuroborosParty43.active().id==='player'&&document.activeElement?.dataset.actor==='player');
  assert(await footer.evaluate(n=>n===document.querySelector('.r57-base')&&n.innerText===''));
  await p.evaluate(()=>OuroborosUnified44.select(1));await p.waitForFunction(()=>OuroborosUnified44.activeIndex()===1&&!OuroborosMorph62.state.active);assert(!await p.locator('.r57-base').isVisible());
  await p.evaluate(()=>OuroborosUnified44.select(0));await p.waitForFunction(()=>OuroborosUnified44.activeIndex()===0&&!OuroborosMorph62.state.active);assert(await p.locator('.r57-base').isVisible());
  assert.deepEqual(errors,[]);await p.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
