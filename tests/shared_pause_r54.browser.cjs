/* Open the actual local releases. Compare paper and foreground independently. */
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [chrome,baseline,directory]=process.argv.slice(2);
if (!directory) throw new Error('Supply Chromium, an R53 source folder and a screenshot directory.');
const dest=path.resolve(directory);
fs.mkdirSync(dest,{recursive:true});
const routes=[[4,'JOURNAL'],[5,'GENERAL_STATS'],[6,'SYSTEM'],[4,'JOURNAL_return']];
const skins=[['Ultra_Silver',2560,1440],['Silver',1920,1080],['Crimson',1280,720]];

async function visit(browser,root,release,skin,width,height){
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',req=>{if(/pause-cover|journal\.jpg|ledger\.jpg/.test(req.url()))errors.push(req.url());});
    const file=path.join(root,'PC-Preview','Ouroboros_'+skin+'_Fix62_PC_Preview.html');
    await p.goto(pathToFileURL(file).href+'?scene=inventory');
    await p.waitForFunction(()=>document.querySelector('.r52-host')?.shadowRoot?.querySelector('.sheet')?.naturalWidth);
    await p.evaluate(()=>document.fonts.ready);
    const shell=p.locator('#scene-pause .pause-shell'),frames=[];
    let initial;
    for(const [index,tag] of routes){
        await p.evaluate(i=>document.querySelectorAll('#unifiedNav44 [role=tab]')[i].click(),index);
        await p.waitForFunction(i=>OuroborosUnified44.activeIndex()===i && !OuroborosMorph62.state.active,index,{timeout:12000});
        await p.waitForFunction(()=>!document.querySelector('#scene-pause').hidden);
        const art=await shell.evaluate(async n=>{
            const s=getComputedStyle(n),url=s.backgroundImage.match(/url\("([^"]+)"\)/)[1];
            const image=new Image();image.src=url;await image.decode();
            return {url,repeat:s.backgroundRepeat,size:s.backgroundSize,position:s.backgroundPosition,
                opacity:s.opacity,filter:s.filter,photo:[image.naturalWidth,image.naturalHeight],
                box:[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight]};
        });
        assert.equal(art.size,'cover');assert.equal(art.repeat,'no-repeat');assert.equal(art.opacity,'1');assert.equal(art.filter,'none');
        assert.deepEqual(art.photo,[2464,1304]);
        if(release==='after'){
            assert(art.url.endsWith('/art-r54/pause-cover.png'),art.url);
            if(!initial){
                initial=art;
                await p.evaluate(()=>{
                    const paper=document.querySelector('#scene-pause .pause-shell'),frame=document.querySelector('#menuFrame48');
                    window.pause54samples={active:0,changed:0};
                    const url=getComputedStyle(paper).backgroundImage;const sample=()=>{
                        if(OuroborosMorph62.state.active){
                            const s=getComputedStyle(paper);pause54samples.active++;
                            if(s.backgroundImage!==url || s.opacity!=='1' || s.filter!=='none' ||
                               paper.hasAttribute('data-morph-renderer') || frame.hasAttribute('data-morph-renderer') ||
                               paper!==document.querySelector('#scene-pause .pause-shell') || frame!==document.querySelector('#menuFrame48'))pause54samples.changed++;
                        }
                        requestAnimationFrame(sample);
                    };requestAnimationFrame(sample);
                });
            }else assert.deepEqual(art,initial);
        }
        const filename=(kind)=>path.join(dest,[skin,release,tag,kind].join('-')+'.png');
        if(skin==='Ultra_Silver' && (tag==='JOURNAL'||tag==='GENERAL_STATS'))await shell.screenshot({path:filename('full'),animations:'disabled'});
        if(tag!=='JOURNAL_return'){
            await shell.evaluate(n=>n.style.setProperty('background','#181819','important'));
            await shell.screenshot({path:filename('foreground'),animations:'disabled'});
            await shell.evaluate(n=>n.style.removeProperty('background'));
        }
        const isolate=await p.addStyleTag({content:'#screen #scene-pause .pause-shell > *, #screen #menuFrame48, #screen #unifiedNav44 {visibility:hidden!important}'});
        await shell.screenshot({path:filename('cover'),animations:'disabled'});
        await isolate.evaluate(n=>n.remove());frames.push(tag);
    }
    if(release==='after'){
        const samples=await p.evaluate(()=>pause54samples);
        assert(samples.active>0&&samples.changed===0,JSON.stringify(samples));
        console.log(skin,frames.join(' -> '),samples.active,'transition frames checked');
    }
    assert.deepEqual(errors,[]);await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:path.resolve(chrome),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{for(const [skin,w,h] of skins){
    await visit(b,path.resolve(baseline),'before',skin,w,h);
    await visit(b,path.resolve(__dirname,'..'),'after',skin,w,h);
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
