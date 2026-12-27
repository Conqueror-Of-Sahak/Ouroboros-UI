const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,chrome,out]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--allow-file-access-from-files']});const results=[];
 try{for(const material of ['Silver','Crimson']){
  const p=await browser.newPage({viewport:{width:1600,height:1200},deviceScaleFactor:2,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix62_PC_Preview.html`));await p.waitForFunction(()=>window.__previewDelivery?.ready);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>showScene('inventory'));
  await p.locator('#inventoryTabs>button').nth(1).click();await p.emulateMedia({reducedMotion:'no-preference'});
  const poses=[];
  for(const time of [0,1200,4800,5999,6000]){
   poses.push(await p.evaluate(time=>{
    const icons=[...document.querySelectorAll('.motion62.active .mist62')];
    for(const n of icons){const a=n.getAnimations()[0];a.pause();a.currentTime=time;}
    return [...document.querySelectorAll('.motion62.active .mist62.left')].map(n=>{const s=getComputedStyle(n),m=new DOMMatrixReadOnly(s.transform);return {x:m.m41,y:m.m42,alpha:+s.opacity,sx:m.a,sy:m.d,patches:n.querySelectorAll('image').length}});
   },time));
   if(time===1200||time===4800)await p.locator('#inventoryTabs').screenshot({path:path.join(out,`${material}-tabs-${time}.png`)});
  }
  assert.equal(poses[0].length,2);
  for(let i=0;i<2;i++){
   for(const pose of poses){assert.equal(pose[i].x,0);assert.equal(pose[i].sx,1);assert.equal(pose[i].sy,1);assert.equal(pose[i].patches,20);}
   assert(poses[1][i].y<0&&poses[2][i].y<poses[1][i].y&&poses[1][i].alpha>.6&&poses[2][i].alpha<.08);
   // CSS interpolates the final 100 ms sample; this is still far below one
   // 8-bit alpha step, so the return to the source cannot flash visibly.
   assert(poses[3][i].alpha<.0001&&poses[4][i].alpha===0&&poses[4][i].y===0);
  }
  assert(await p.locator('.motion62:not(.active) .mist62').evaluateAll(es=>es.every(n=>n.getAnimations().length===0)));
  await p.evaluate(()=>showScene('loading'));const loading=[];
  const hand=await p.locator('.lake48-hand').boundingBox(),water=await p.locator('.lake48-water').boundingBox();
  for(const time of [0,1200,4800,5999,6000]){
   await p.evaluate(t=>OuroborosLoading48.setTime(t),time);
   loading.push(await p.locator('.lake57-mist').evaluateAll(es=>es.map(n=>{const s=getComputedStyle(n),m=new DOMMatrixReadOnly(s.transform);return {x:m.m41,y:m.m42,alpha:+s.opacity,sx:m.a,sy:m.d}})));
   assert.deepEqual(await p.locator('.lake48-hand').boundingBox(),hand);assert.deepEqual(await p.locator('.lake48-water').boundingBox(),water);
   if(time===1200||time===4800)await p.locator('.lake48').screenshot({path:path.join(out,`${material}-loading-${time}.png`)});
  }
  for(const pose of loading)for(const plume of pose){assert.equal(plume.x,0);assert.equal(plume.sx,1);assert.equal(plume.sy,1);}
  assert(loading[1][0].y<0&&loading[2][0].y<loading[1][0].y&&loading[1][0].alpha>.6&&loading[2][0].alpha<.08);
  assert(loading[3][0].alpha<.00001&&loading[4][0].alpha===0&&loading[4][0].y===0);
  assert.deepEqual(errors,[]);results.push({material,tab_poses:poses,loading_poses:loading,both_rows:true,no_lateral_motion:true,rises_then_fades:true,transparent_loop_reset:true,painted_plumes:true,stationary_hand_and_pool:true,unselected_static:true,errors});await p.close();
 }}finally{await browser.close()}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(results,null,2));console.log('PASS: both skins, both tab rows and loading indicator rise/fade with no sideways motion or visible loop reset.');
})().catch(e=>{console.error(e);process.exitCode=1});
