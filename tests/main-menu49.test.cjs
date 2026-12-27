const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const code=fs.readFileSync(path.join(__dirname,'../PC-Preview/fix49-main-menu.js'),'utf8');
test('main-menu mist is passive, loops without stretching and pauses offscreen',()=>{
 let observer,visibility,frames,settings,state='running';
 const animation={pause(){state='paused'},play(){state='running'}};
 const art={setAttribute(){}};const scene={prepend(node){assert.equal(node.className,'main49-mist')}};
 const ctx={window:{},current:'main',DATA:{previewBuild:{main_inscription_english:'full sentence',main_inscription_translation:'translated sentence'}},asset:()=> 'local-mist.png',MutationObserver:class{constructor(fn){observer=fn}observe(){}},document:{hidden:false,head:{append(){}},getElementById:id=>id==='mainArt'?art:scene,createElement(){return {setAttribute(){},animate(k,s){frames=k;settings=s;return animation}}},addEventListener(event,fn){visibility=fn}}};
 vm.runInNewContext(code,ctx);
 assert.equal(settings.duration,24000);assert.equal(settings.iterations,Infinity);assert.equal(frames.length,721);
 assert.equal(frames[0].transform,'translate(0px,0px)');assert.match(frames[180].transform,/translate\(18px,/);
 assert(frames.every(f=>!/(rotate|scale)/.test(f.transform)));
 ctx.current='inventory';observer();assert.equal(state,'paused');ctx.current='main';observer();assert.equal(state,'running');ctx.document.hidden=true;visibility();assert.equal(state,'paused');
 ctx.window.OuroborosMain49.setTime(6000);assert.equal(animation.currentTime,6000);assert.equal(state,'paused');
});
