/* Usage: node tests/materials_r53.browser.cjs CHROMIUM PROOF_DIR [R52_PROJECT] */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const [chrome,folder,baseline]=process.argv.slice(2);
if(!chrome||!folder)throw new Error('Supply Chromium and a scratch directory for the screenshots.');
const dest=path.resolve(folder);fs.mkdirSync(dest,{recursive:true});
const current=path.resolve(__dirname,'..');
function address(root,skin){return pathToFileURL(path.join(root,'PC-Preview','Ouroboros_'+skin+'_Fix62_PC_Preview.html')).href;}
async function opened(browser,root,skin,viewport) {
    const p=await browser.newPage({viewport,reducedMotion:'no-preference'});
    await p.goto(address(root,skin)+'?scene=inventory');
    await p.waitForFunction(()=>document.querySelector('.r52-host')?.shadowRoot?.querySelector('.sheet')?.naturalWidth===640);
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1300);
    return p;
}
async function grid(p,tag) {
    const board=p.locator('#board');
    await p.evaluate(()=>{OuroborosMorph62.stop();});
    const matte=await p.addStyleTag({content:'#screen #menuWindow48#menuWindow48 #menuCover49,#screen #scene-inventory #invCanvas.concept43 .stats42>.r52-host{background:#181819!important} #gridPlate55{visibility:hidden!important} #screen #menuWindow48 #scene-inventory #invCanvas.concept43 .stats42:is(.stats42):before,#screen #menuWindow48 #scene-inventory #invCanvas.concept43 .stats42:is(.stats42):after{visibility:hidden!important}'});
    await board.screenshot({path:path.join(dest,tag+'-grid.png'),animations:'disabled'});
    const sheet=p.locator('.r52-host');await sheet.screenshot({path:path.join(dest,tag+'-sheet.png'),animations:'disabled'});
    await matte.evaluate(n=>n.remove());
    return board.evaluate(n=>({cells:n.querySelectorAll('.locked-cell').length,slots:n.dataset.totalSlots,
        box:[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight],children:n.querySelectorAll('*').length}));
}
async function move(p,index){
    await p.evaluate(i=>OuroborosUnified44.select(i),index);
    await p.waitForFunction(i=>OuroborosUnified44.activeIndex()===i&&!OuroborosMorph62.state.active,index,{timeout:12000});
}
async function pigment(p,index,colour,skin) {
    await p.evaluate(([i,c])=>{OuroborosMorph62.setFog(c);OuroborosUnified44.select(i);},[index,colour]);
    await p.waitForFunction(()=>OuroborosMorph62.state.phase==='entering'&&OuroborosMorph62.rendererInfo().snapshots);
    const state=await p.evaluate(()=>{
        OuroborosMorph62.seek(.50);
        const named=document.querySelector('[style*="view-transition-name: oui55-in"]');
        return {paint:!!named&&getComputedStyle(document.documentElement,'::view-transition-new('+named.style.viewTransitionName+')').filter.includes('menu-morph62-in'),
            pigment:document.querySelector('#menu-morph62-in [result="fog-colour"]').getAttribute('flood-color'),
            immutable:!!document.querySelector('#menuFrame48[style*="oui55"],#menuCover49[style*="oui55"],#unifiedNav44[style*="oui55"]')};
    });
    assert(state.paint&&state.pigment&&!state.immutable,JSON.stringify(state));
    await p.screenshot({path:path.join(dest,skin+'-'+colour+'-mist.png')});
    // Remove only the plume for the second proof, leaving both clips and rims in place.
    await p.evaluate(()=>document.querySelectorAll('#menu-morph62-in [result="fog-colour"],#menu-morph62-out [result="fog-colour"]').forEach(n=>n.setAttribute('flood-opacity','0')));
    await p.screenshot({path:path.join(dest,skin+'-'+colour+'-no-mist.png')});
    await p.evaluate(()=>{
        document.querySelectorAll('#menu-morph62-in [result="fog-colour"],#menu-morph62-out [result="fog-colour"]').forEach(n=>n.setAttribute('flood-opacity','.85'));
        OuroborosMorph62.finishEntry();
    });
    await p.waitForFunction(i=>OuroborosUnified44.activeIndex()===i&&!OuroborosMorph62.state.active,index);
    assert.equal(await p.locator('[style*="view-transition-name: oui55"]').count(),0);
}
(async()=>{const b=await chromium.launch({executablePath:path.resolve(chrome),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 for(const [skin,width,height] of [['Ultra_Silver',1440,900],['Crimson',1280,720],['Silver',1920,1080]]){
    const p=await opened(b,current,skin,{width,height}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>{
        // The title player cancels pending media reads when showScene enters
        // Loading. Missing files, blocked textures and other failures must fail.
        if(r.failure().errorText==='net::ERR_ABORTED'&&/\/(main_menu|title_screen)\.wav$/.test(r.url()))return;
        errors.push(r.url()+':'+r.failure().errorText);
    });
    const host=await p.locator('#menuFrame48').elementHandle();
    const key=await grid(p,skin+'-r53');
    if(baseline){const old=await opened(b,path.resolve(baseline),skin,{width,height});assert.deepEqual(key,await grid(old,skin+'-r52'));await old.close();}
    await pigment(p,1,'black',skin);await p.waitForFunction(()=>document.querySelector('.magic61-category')?.getClientRects().length);
    assert(await p.locator('.school-atlas46').count()>0);
    if(skin==='Ultra_Silver')await p.locator('#screen').screenshot({path:path.join(dest,'magic.png')});
    await pigment(p,0,'white',skin);
    for(const [idx,name] of [[4,'JOURNAL'],[5,'GENERAL STATS'],[6,'SYSTEM']]){
        await move(p,idx);assert.equal(await p.locator('#scene-pause').getAttribute('data-page46'),name);
        const paper=await p.locator('.pause-shell').evaluate(n=>getComputedStyle(n).backgroundImage);
        assert(paper.includes('art-r54/pause-cover.png'),paper);
        assert(await host.evaluate(n=>n===document.querySelector('#menuFrame48')));
        assert.equal(await p.locator('#scene-pause .water-caustics37').count(),0);
        if(skin==='Ultra_Silver')await p.locator('#screen').screenshot({path:path.join(dest,'tab-'+idx+'.png')});
    }
    await p.evaluate(()=>showScene('loading'));
    await p.waitForFunction(()=>!document.getElementById('scene-loading').hidden&&OuroborosCaustics37.state().textureReady);
    await p.waitForTimeout(1450);await p.evaluate(()=>OuroborosCaustics37.pause());
    for(const time of [2100,9300]){
        await p.evaluate(ms=>OuroborosCaustics37.seek(ms),time);
        await p.locator('#scene-loading>.water-caustics37').screenshot({path:path.join(dest,skin+'-water-'+time+'.png')});
    }
    assert.deepEqual(errors,[]);console.log(skin,'passed',JSON.stringify(key));await p.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
