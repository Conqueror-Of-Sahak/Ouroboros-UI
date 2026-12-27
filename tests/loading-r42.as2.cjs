// Execute actual AS2 methods through the project's existing display-list harness.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=process.argv[2]||require('node:path').resolve(__dirname,'..');
const staged=process.argv[3]||source+'/authoring/theme';
const {compileClass,types:{MovieClip,TextField,TextFormat}}=require(source+'/tests/as2-title-harness-r17.cjs');
const passed=[];const test=(name,fn)=>{fn();passed.push(name)};
function fixture(hidden=false){
 let now=0,layouts=0,nativeCalls=0;
 const host=new MovieClip(null,'root',0);host._url='loadingmenu.swf';host._visible=!hidden;
 const menu=host.createEmptyMovieClip('Menu_mc',1);
 for(const name of ['LevelMeterRect','LocationFader','LoadingTextFader','CrimsonRelicSpinner'])menu.createEmptyMovieClip(name,menu.getNextHighestDepth());
 const lore=menu.LoadingTextFader;Object.assign(lore,{_x:857,_y:299,bounds:{xMin:0,yMin:0,xMax:326,yMax:113}});
 const water=host.createEmptyMovieClip('WaterCaustics37',900);water.__OuroborosAmbient=true;water.clock=12345;water._alpha=100;
 const owner={host,kind:'loadingmenu',driver:host.createEmptyMovieClip('driver',32000),live:{passive(){}},layout:{loading(){layouts++;Object.assign(lore,{_x:822,_y:270,bounds:{xMin:0,yMin:0,xMax:387,yMax:106}})}}};
 const sandbox={MovieClip,TextField,TextFormat,Math,Number,String,Array,isNaN,_root:host,_global:{},getTimer:()=>now,OuroborosTheme:{clip:v=>v instanceof MovieClip,text:v=>v instanceof TextField}};
 vm.createContext(sandbox);
 for(const name of ['OuroborosFogReveal','OuroborosLoadingFrameR42','OuroborosLoadingRevealR42']){
  const raw=fs.readFileSync(staged+'/'+name+'.as','utf8').replace(/:OuroborosLoading(?:Reveal|Frame)R42\b/g,'');
  vm.runInContext(compileClass(raw,name),sandbox);
 }
 const frames=[];
 for(const parent of [menu.LevelMeterRect,menu.LocationFader,menu]){
  const clip=parent.createEmptyMovieClip('frame',parent.getNextHighestDepth());
  clip.createEmptyMovieClip('__LoadingFrameArtR42',1);clip.createEmptyMovieClip('__WaterMetal39',901);
  clip.onEnterFrame=function(){nativeCalls++;clip.__LoadingFrameArtR42._alpha=100;clip.__WaterMetal39._alpha=100};
  clip.__LoadingFrameGateR42=new sandbox.OuroborosLoadingFrameR42(clip);frames.push(clip);
 }
 const controller=new sandbox.OuroborosLoadingRevealR42(owner);
 return {host,menu,water,owner,controller,frames,layouts:()=>layouts,nativeCalls:()=>nativeCalls,setNow:n=>now=n,advance:n=>{now=n;controller.tick();for(const frame of frames)frame.onEnterFrame()}};
}
test('initial lore layout precedes mask bounds; only Level/Location/lore are masked',()=>{
 const f=fixture();assert.equal(f.layouts(),1);assert.equal(f.controller.headers.nodes.length,2);assert.equal(f.controller.lore.nodes.length,1);
 const b=f.controller.lore.nodes[0].b;assert.deepEqual({...b},{xMin:822,yMin:270,xMax:1209,yMax:376});
 assert(f.menu.LevelMeterRect.mask);assert(f.menu.LocationFader.mask);assert(f.menu.LoadingTextFader.mask);
 assert.equal(f.water.mask,undefined);assert.equal(f.menu.CrimsonRelicSpinner.mask,undefined);assert.equal(f.water.clock,12345);assert.equal(f.water._alpha,100);
});
test('literal two 1075ms content phases followed by 220ms frames',()=>{
 const f=fixture();const samples=[[0,'headers',0,0,0],[537.5,'headers',.5,0,0],[1075,'lore',1,0,0],[1612.5,'lore',1,.5,0],[2150,'frames',1,1,0],[2260,'frames',1,1,50],[2370,'steady',1,1,100]];
 for(const [ms,phase,h,l,a]of samples){f.host.__OuroborosLoadingSeekR42(ms);assert.equal(f.host.__OuroborosLoadingPhaseR42,phase);assert.equal(f.host.__OuroborosLoadingHeaderProgressR42,h);assert.equal(f.host.__OuroborosLoadingLoreProgressR42,l);assert.equal(f.host.__OuroborosLoadingFrameAlphaR42,a)}
});
test('source-pixel fog uses full-duration quintic progress without double cubic easing',()=>{
 const f=fixture();const seen=[];f.controller.headers.draw=(entry,p)=>seen.push(p);f.host.__OuroborosLoadingSeekR42(1075*.25);
 assert.equal(seen.length,2);assert(seen.every(p=>p===0.103515625));
});
test('native frame callbacks still run before every passive frame/glint gate',()=>{
 const f=fixture();f.advance(500);assert.equal(f.nativeCalls(),3);
 for(const x of f.frames){assert.equal(x.__LoadingFrameArtR42._alpha,0);assert.equal(x.__WaterMetal39._alpha,0)}
 f.advance(2260);for(const x of f.frames){assert.equal(x.__LoadingFrameArtR42._alpha,50);assert.equal(x.__WaterMetal39._alpha,50)}
});
test('reused entry synchronously clears all foreground frames and glints',()=>{
 const f=fixture();f.advance(2370);for(const x of f.frames)assert.equal(x.__LoadingFrameArtR42._alpha,100);
 f.host.__OuroborosLoadingResetR42();for(const x of f.frames){assert.equal(x.__LoadingFrameArtR42._alpha,0);assert.equal(x.__WaterMetal39._alpha,0)}
 assert.equal(f.host.__OuroborosLoadingPhaseR42,'headers');assert.equal(f.layouts(),2);
});
test('hidden opening remains pending and starts when the reused movie becomes visible',()=>{
 const f=fixture(true);f.advance(3000);assert.equal(f.host.__OuroborosLoadingPhaseR42,'pending');assert.equal(f.controller.running,true);
 f.host._visible=true;f.advance(4000);assert.equal(f.host.__OuroborosLoadingElapsedR42,0);assert.equal(f.host.__OuroborosLoadingPhaseR42,'headers');
 f.advance(5075);assert.equal(f.host.__OuroborosLoadingPhaseR42,'lore');
});
test('external engine completion is immediate and does not restart on later ticks',()=>{
 const f=fixture();f.advance(1200);f.host.__OuroborosBeginExternalExit();assert.equal(f.host.__OuroborosExitFinished,true);assert.equal(f.controller.running,false);
 assert.equal(f.menu.LevelMeterRect.mask,null);assert.equal(f.menu.LocationFader.mask,null);assert.equal(f.menu.LoadingTextFader.mask,null);
 f.advance(5000);assert.equal(f.host.__OuroborosLoadingPhaseR42,'closed');assert.equal(f.host.__OuroborosLoadingFrameAlphaR42,0);
 for(const x of f.frames)assert.equal(x.__LoadingFrameArtR42._alpha,0);
 f.host.__OuroborosLoadingEntryTokenR42=1;f.advance(5100);assert.equal(f.host.__OuroborosLoadingSeenTokenR42,1);assert.equal(f.host.__OuroborosLoadingElapsedR42,0);
});
const report={revision:'R42',execution:'Actual shipped AS2 method bodies via existing project transpile/display-list doubles',passed:passed.length,failed:0,checks:passed,limitations:['Not an AVM1 renderer or Skyrim engine run.','Windows native plugin compilation is not available in this environment.']};
if(process.env.R42_QA_OUTPUT)fs.writeFileSync(process.env.R42_QA_OUTPUT,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
