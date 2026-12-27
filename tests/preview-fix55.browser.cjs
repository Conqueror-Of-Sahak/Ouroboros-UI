// Both complete previews, actual interaction and geometry; not a Skyrim test.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [folder,executablePath,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--allow-file-access-from-files']});
 fs.mkdirSync(out,{recursive:true});const report={skyrim_executed:false,materials:{}};
 try{for(const material of ['Silver','Crimson']){
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[],checks=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()));
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>[]}));
  await page.goto('file://'+path.resolve(folder,`Ouroboros_${material}_Fix42_PC_Preview.html`));
  await page.waitForFunction(()=>window.__previewStartup?.ready);await page.evaluate(()=>document.fonts.ready);
  for(const viewport of [{width:1600,height:1100},{width:1280,height:800},{width:2560,height:1440}]){
   await page.setViewportSize(viewport);await page.evaluate(()=>showScene('main'));
   for(const key of ['continue','new','load','quit']){
    const button=page.locator(`[data-main="${key}"]`);await button.hover();
    const v=await button.evaluate(b=>{
     const r=b.getBoundingClientRect(),n=b.__selection48Layer.getBoundingClientRect(),css=getComputedStyle(b),w=parseFloat(css.width),h=parseFloat(css.height),u=r.width/w,s=Math.min(w/800,h/200);
     return {left:(n.left-r.left)/u,top:(n.top-r.top)/u,w:n.width/u,h:n.height/u,
      expected:[(w-800*s)/2+50*s,(h-200*s)/2+16*s,700*s,168*s],outline:css.outlineStyle,passive:getComputedStyle(b.__selection48Layer).pointerEvents};
    });
    for(const [i,k] of ['left','top','w','h'].entries())assert(Math.abs(v[k]-v.expected[i])<.04,JSON.stringify(v));
    assert.equal(v.passive,'none');await page.keyboard.press('Tab');await button.focus();
    assert.equal(await button.evaluate(b=>getComputedStyle(b).outlineStyle),'none');
    assert(await button.locator('.selection48-border').isVisible());
   }
   const bg=await page.evaluate(()=>{const image=document.querySelector('#mainArt image');return {src:image.getAttribute('href'),frieze:DATA.previewBuild.main_frieze,mist:OuroborosMain50.animations.length,loadTop:parseFloat(getComputedStyle(document.getElementById('mainLoad')).top)};});
   assert(bg.src.endsWith('.png'));assert.equal(bg.frieze,false);assert.equal(bg.mist,2);assert.equal(bg.loadTop,310);
   await page.evaluate(()=>document.getElementById('mainLoad').hidden=true);
   await page.locator('[data-main="load"]').click();assert(await page.locator('#mainLoad').isVisible());
   await page.evaluate(()=>showScene('pause'));
   for(const name of ['JOURNAL','GENERAL STATS','SYSTEM']){
    await page.locator('#pauseTabs').getByRole('button',{name,exact:true}).click();
    const v=await page.evaluate(()=>{const bar=document.querySelector('.fix36-scrollbar'),shell=bar.parentNode,r=shell.getBoundingClientRect(),b=bar.getBoundingClientRect();return {hidden:bar.hidden,gutter:r.right-b.right,scale:r.width/shell.clientWidth,layer:getComputedStyle(bar).zIndex,rightBoxes:document.querySelectorAll('#pauseRight>.fit52-layer').length};});
    assert.equal(v.hidden,false);assert(v.gutter/v.scale>=29.9);assert(+v.layer>4);assert.equal(v.rightBoxes,0);
   }
   await page.locator('#pauseTabs').getByRole('button',{name:'JOURNAL',exact:true}).click();
   await page.locator('.fix36-scrollbar .scroll-thumb').press('End');assert(await page.locator('#pauseSide').evaluate(n=>n.scrollTop>0));
   await page.locator('.fix36-scrollbar .scroll-thumb').press('Home');assert.equal(await page.locator('#pauseSide').evaluate(n=>n.scrollTop),0);
   await page.evaluate(()=>showScene('dialogue'));
   for(const device of ['keyboard','gamepad']){
    await page.locator('#promptMode').selectOption(device);
    const v=await page.evaluate(()=>{
     const r=n=>{const b=n.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,cx:(b.left+b.right)/2,cy:(b.top+b.bottom)/2};};
     const buttons=[...document.querySelectorAll('.exitbox button')],frame=r(document.querySelector('.choices'));
     return {frame,buttons:buttons.map(b=>{const pieces=[...b.childNodes].filter(n=>n.nodeType===3||n.classList?.contains('key')).map(n=>{const range=document.createRange();range.selectNodeContents(n);return range.getBoundingClientRect();});const box=r(b);return {box,text:{top:Math.min(...pieces.map(p=>p.top)),bottom:Math.max(...pieces.map(p=>p.bottom)),left:Math.min(...pieces.map(p=>p.left)),right:Math.max(...pieces.map(p=>p.right))}};})};
    });
    for(const {box,text} of v.buttons){assert(box.top>v.frame.bottom+8);assert(text.top>=box.top-1&&text.bottom<=box.bottom+1);}
    assert(Math.abs((v.buttons[0].box.left+v.buttons[1].box.right)/2-v.frame.cx)<2);
   }
   const options=await page.locator('#surfaceTransparency47 option').evaluateAll(os=>os.map(o=>+o.value));assert.deepEqual(options,[10,15,20,25,30]);
   for(const value of options){await page.locator('#surfaceTransparency47').selectOption(String(value));assert.equal(await page.evaluate(()=>+getComputedStyle(document.documentElement).getPropertyValue('--book47-opacity')),1-value/100);}
   await page.locator('#surfaceTransparency47').selectOption('10');
   await page.evaluate(()=>showScene('hud'));await page.waitForFunction(()=>document.getElementById('hudRuntime').contentWindow.OuroborosHUD?.getOptions());
   for(const layout of ['orb','bars']){
    await page.locator('#hudLayout').selectOption(layout);await page.evaluate(()=>OuroborosQuestNotifications46.announce('Started'));
    const v=await page.evaluate(()=>{const notice=document.getElementById('questNotice46'),f=document.getElementById('hudRuntime'),d=f.contentDocument,screen=document.getElementById('screen').getBoundingClientRect(),s=screen.width/1280,n=notice.getBoundingClientRect();return {noticeLeft:(n.left-screen.left)/s,noticeWidth:n.width/s,hudRight:Math.max(...['flasks','corner'].map(id=>d.getElementById(id).getBoundingClientRect().right))};});
    assert(Math.abs(v.noticeWidth-440)<.01);assert(v.noticeLeft>v.hudRight+12,JSON.stringify(v));
   }
   checks.push({viewport,buttons:4,menus:3,prompt_devices:2,transparency:options,notice_layouts:2});
  }
  await page.setViewportSize({width:1600,height:1100});
  for(const scene of ['main','pause','dialogue','hud','loading']){await page.evaluate(s=>showScene(s),scene);if(scene==='hud')await page.evaluate(()=>OuroborosQuestNotifications46.announce('Started'));await page.locator('#screen').screenshot({path:path.join(out,`${material}-${scene}.png`)});}
  assert.deepEqual(errors,[]);report.materials[material]={checks,errors};await page.close();
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: both materials, three resolutions, internal outlines, restored scrolling, centred prompts, 10–30% settings and HUD clearance');
})().catch(e=>{console.error(e);process.exitCode=1});
