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
 for(const name of ['OuroborosFogReveal','OuroborosLoadingFrameFogR43','OuroborosLoadingFrameR42','OuroborosLoadingBackdropR42','OuroborosLoadingRevealR42']){
  const raw=fs.readFileSync(staged+'/'+name+'.as','utf8').replace(/:OuroborosLoading(?:RevealR42|FrameR42|BackdropR42|FrameFogR43)\b/g,':Object')
   .replace(/typeof\(([^)]+)\)\s*==\s*"movieclip"/g,'($1 instanceof MovieClip)').replace(/typeof\(([^)]+)\)\s*!=\s*"movieclip"/g,'!($1 instanceof MovieClip)');
  vm.runInContext(compileClass(raw,name),sandbox);
 }
 const frames=[];
 for(const parent of [menu.LevelMeterRect,menu.LocationFader,menu]){
  const clip=parent.createEmptyMovieClip('frame',parent.getNextHighestDepth());
  const art=clip.createEmptyMovieClip('__LoadingFrameArtR42',1);art.bounds={xMin:0,yMin:0,xMax:443,yMax:190};clip.createEmptyMovieClip('__WaterMetal39',901);
  clip.onEnterFrame=function(){nativeCalls++;clip.__LoadingFrameArtR42._alpha=100;clip.__WaterMetal39._alpha=100};
  clip.__LoadingFrameGateR42=new sandbox.OuroborosLoadingFrameR42(clip);frames.push(clip);
 }
 const controller=new sandbox.OuroborosLoadingRevealR42(owner);
 return {host,menu,water,owner,controller,frames,sandbox,layouts:()=>layouts,nativeCalls:()=>nativeCalls,setNow:n=>now=n,advance:n=>{now=n;controller.tick();for(const frame of frames)frame.onEnterFrame()}};
}
function emptyMask(target){assert(target.mask);assert.equal(target.mask.commands.length,0)}
function fogged(target){assert.equal(target._alpha,100);assert(target.mask);assert(target.mask.commands.length>0)}
test('layout settles before content masks; water and native indicator stay outside',()=>{
 const f=fixture();assert.equal(f.layouts(),1);assert.equal(f.controller.headers.nodes.length,2);assert.equal(f.controller.lore.nodes.length,1);
 assert.deepEqual({...f.controller.lore.nodes[0].b},{xMin:822,yMin:270,xMax:1209,yMax:376});
 assert.equal(f.water.mask,undefined);assert.equal(f.menu.CrimsonRelicSpinner.mask,undefined);assert.equal(f.water.clock,12345);
});
test('literal 1075ms headers, 1075ms lore, and full1075ms frame fog',()=>{
 const f=fixture();const samples=[[0,'headers',0,0,0],[537.5,'headers',.5,0,0],[1075,'lore',1,0,0],[1612.5,'lore',1,.5,0],[2150,'frames',1,1,0],[2687.5,'frames',1,1,.5],[3225,'steady',1,1,1]];
 for(const [ms,phase,h,l,p] of samples){f.host.__OuroborosLoadingSeekR42(ms);assert.equal(f.host.__OuroborosLoadingPhaseR42,phase);assert.equal(f.host.__OuroborosLoadingHeaderProgressR42,h);assert.equal(f.host.__OuroborosLoadingLoreProgressR42,l);assert.equal(f.host.__OuroborosLoadingFrameProgressR43,p)}
});
test('frame phase is spatial fog with solid source pixels, never a whole-frame opacity fade',()=>{
 const f=fixture();f.advance(2100);for(const x of f.frames){emptyMask(x.__LoadingFrameArtR42);emptyMask(x.__WaterMetal39)}
 f.advance(2687.5);for(const x of f.frames){fogged(x.__LoadingFrameArtR42);fogged(x.__WaterMetal39);assert.deepEqual(x.__LoadingFrameArtR42.mask.commands,x.__WaterMetal39.mask.commands)}
});
test('completed notes and other frames stay fully visible outside caustic light',()=>{
 const f=fixture();f.advance(3225);f.water._alpha=0;
 for(const x of f.frames){assert.equal(x.__LoadingFrameArtR42._alpha,100);assert.equal(x.__LoadingFrameArtR42.mask,null);assert.equal(x.__WaterMetal39.mask,null)}
 f.advance(6000);assert.equal(f.frames[2].__LoadingFrameArtR42._alpha,100);assert.equal(f.frames[2].__LoadingFrameArtR42.mask,null);
});
test('quintic full-duration progress is shared by content and frame masks',()=>{
 const f=fixture();const content=[];f.controller.headers.draw=(entry,p)=>content.push(p);f.host.__OuroborosLoadingSeekR42(1075*.25);assert(content.every(p=>p===.103515625));
 const frame=f.frames[2].__LoadingFrameGateR42.artFog,seen=[];const original=frame.triangle;frame.triangle=function(...args){seen.push(args[6]);return original.apply(this,args)};
 f.host.__OuroborosLoadingSeekR42(2150+1075*.25);assert(seen.length>0);assert(seen.every(p=>p===.103515625));
});
test('original native frame callbacks run and asynchronous glints cannot bypass the masks',()=>{
 const f=fixture();f.advance(500);assert.equal(f.nativeCalls(),3);
 const x=f.frames[2];delete x.__WaterMetal39;x.__LoadingFrameGateR42.tick();x.createEmptyMovieClip('__WaterMetal39',901);x.onEnterFrame();emptyMask(x.__WaterMetal39);
 f.advance(2687.5);fogged(x.__WaterMetal39);assert.deepEqual(x.__WaterMetal39.mask.commands,x.__LoadingFrameArtR42.mask.commands);
});
test('reset immediately masks every reused frame and glint before another advance',()=>{
 const f=fixture();f.advance(3225);f.host.__OuroborosLoadingResetR42();
 for(const x of f.frames){emptyMask(x.__LoadingFrameArtR42);emptyMask(x.__WaterMetal39)}assert.equal(f.layouts(),2);
});
test('hidden entry remains pending and begins at zero when visible',()=>{
 const f=fixture(true);f.advance(4000);assert.equal(f.host.__OuroborosLoadingPhaseR42,'pending');assert.equal(f.controller.running,true);
 f.host._visible=true;f.advance(5000);assert.equal(f.host.__OuroborosLoadingElapsedR42,0);f.advance(6075);assert.equal(f.host.__OuroborosLoadingPhaseR42,'lore');
});
test('real loading completion remains immediate and removes frame/content masks',()=>{
 const f=fixture();f.advance(2700);f.host.__OuroborosBeginExternalExit();assert.equal(f.host.__OuroborosExitFinished,true);assert.equal(f.controller.running,false);
 for(const x of f.frames){assert.equal(x.__LoadingFrameArtR42._alpha,0);assert.equal(x.__LoadingFrameArtR42.mask,null);assert.equal(x.__WaterMetal39.mask,null)}
 for(const x of [f.menu.LevelMeterRect,f.menu.LocationFader,f.menu.LoadingTextFader])assert.equal(x.mask,null);
 f.advance(8000);assert.equal(f.host.__OuroborosLoadingPhaseR42,'closed');f.host.__OuroborosLoadingEntryTokenR42=2;f.advance(8100);assert.equal(f.host.__OuroborosLoadingElapsedR42,0);
});
test('separate backdrop masks outer frame and late glints with the same progress, then stays solid',()=>{
 const f=fixture();MovieClip.prototype.loadMovie=function(url){this.loadedURL=url};
 const root=new MovieClip(null,'backdrop',0);const outer=root.createEmptyMovieClip('LoadingOuterFrameR42',2);outer.bounds={xMin:0,yMin:0,xMax:1280,yMax:720};
 const controller=new f.sandbox.OuroborosLoadingBackdropR42(root);emptyMask(outer);
 const glint=root.WaterCaustics37.createEmptyMovieClip('MetalResponse39',8);controller.tick();emptyMask(glint);
 root.__OuroborosLoadingFrameProgressR43=.5;controller.tick();fogged(outer);fogged(glint);assert.deepEqual(outer.mask.commands,glint.mask.commands);
 root.__OuroborosLoadingFrameProgressR43=1;controller.tick();root.WaterCaustics37._alpha=0;assert.equal(outer._alpha,100);assert.equal(outer.mask,null);
 root.__OuroborosResetLoadingR42();assert.equal(outer._alpha,0);assert.equal(outer.mask,null);assert.equal(glint.mask,null);
});
const report={revision:'R43',execution:'Actual shipped AS2 methods through the existing project display-list harness',passed:passed.length,failed:0,checks:passed,limitations:['No AVM1 raster renderer or Skyrim engine was executed.','Windows plugin compilation is not available in this environment.']};
if(process.env.R43_QA_OUTPUT)fs.writeFileSync(process.env.R43_QA_OUTPUT,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
