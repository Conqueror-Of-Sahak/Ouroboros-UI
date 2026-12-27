/* Real animated top-level paths, no devtools CPU profiler or virtual clock. */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{const [chrome,proof]=process.argv.slice(2);const b=await chromium.launch({executablePath:path.resolve(chrome),args:['--no-sandbox','--disable-gpu','--allow-file-access-from-files','--disable-dev-shm-usage']});try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve(__dirname,'../PC-Preview/Ouroboros_Ultra_Silver_Fix62_PC_Preview.html')).href+'?scene=inventory');
 await p.waitForFunction(()=>document.querySelector('.r52-host')?.shadowRoot?.querySelector('.sheet')?.naturalWidth&&window.OuroborosUnified44);
 await p.evaluate(()=>{window.r52measure={reads:0,ghost:0,fast:0,shared:0};
  const f=CanvasRenderingContext2D.prototype.getImageData;CanvasRenderingContext2D.prototype.getImageData=function(...args){if(OuroborosMorph62.state.last==='unified-tab'&&OuroborosMorph62.state.active)r52measure.reads++;return f.apply(this,args);};
  const start=document.startViewTransition.bind(document);
  document.startViewTransition=(...args)=>{const result=start(...args);result.ready.then(()=>{
   if(document.documentElement.classList.contains('journal-pass55'))r52measure.fast++;
  },()=>{});return result;};
  new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes){
   if(n.nodeType!==1)continue;if(n.matches('[data-morph-ghost]'))r52measure.ghost++;

  }if(document.querySelector('#menuFrame48[data-morph-component],#unifiedNav44[data-morph-component],#menuCover49[data-morph-component]'))r52measure.shared++;
  }).observe(document.getElementById('menuWindow48'),{subtree:true,childList:true});
 });
 const itemFrames=p.locator('#boardInner>.bag-item>.selection48-border');
 await p.waitForFunction(()=>document.querySelector('#boardInner>.bag-item .selection48-border svg'));
 const frameCounts=await itemFrames.evaluateAll(nodes=>nodes.map(n=>n.querySelectorAll('*').length));
 assert(frameCounts.length>0&&frameCounts.every(count=>count===4),JSON.stringify(frameCounts));
 const host=await p.locator('#menuFrame48').elementHandle();const records=[];
 const move=async i=>{const start=Date.now();await p.evaluate(index=>OuroborosUnified44.select(index),i);await p.waitForFunction(index=>OuroborosUnified44.activeIndex()===index&&!OuroborosMorph62.state.active,i,{timeout:9000});records.push([i,Date.now()-start]);};
 // A startup-only replay may still be active. A real navigation input must win.
 await move(1);await p.waitForFunction(()=>document.querySelector('.magic61-category')?.getClientRects().length);
 const control=p.locator('.magic61-category[data-magic-category="1"]');await control.click();await p.waitForFunction(()=>!OuroborosMorph62.state.active);
 await move(0);const item=await p.locator('#boardInner .bag-item').first().elementHandle();
 await move(1);await move(0);assert(await item.evaluate(n=>n===document.querySelector('#boardInner .bag-item')));
 // Retarget an active exit and cancel back to the actual source view.
 await p.evaluate(()=>{OuroborosUnified44.select(1);OuroborosUnified44.select(2);OuroborosUnified44.select(0);});
 await p.waitForFunction(()=>!OuroborosMorph62.state.active&&OuroborosUnified44.activeIndex()===0);
 await p.evaluate(()=>{OuroborosUnified44.select(1);OuroborosUnified44.select(4);});
 await p.waitForFunction(()=>!OuroborosMorph62.state.active&&OuroborosUnified44.activeIndex()===4);await move(0);
 const totals=await p.evaluate(()=>({...r52measure,leftovers:document.querySelectorAll('[data-morph-renderer="panel-mask"],.r52-vapor,[data-morph-ghost]').length}));
 assert.equal(totals.ghost,0);assert.equal(totals.reads,0);assert.equal(totals.shared,0);assert.equal(totals.leftovers,0);assert(totals.fast>=4);assert(await host.evaluate(n=>n===document.querySelector('#menuFrame48')));
 assert.deepEqual(errors,[]);console.log('Live tab navigation, rapid retargeting and cleanup',JSON.stringify(records),JSON.stringify(totals));
 if(proof){const c=p.locator('#unifiedNav44 .prev');await c.focus();await p.locator('#unifiedNav44').screenshot({path:path.join(proof,'header-final.png')});}
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
