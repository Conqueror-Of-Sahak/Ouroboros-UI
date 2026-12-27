const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {compileClass,types:{MovieClip}}=require('./as2-title-harness-r17.cjs');
function fixture(colour=0xEEF7FF,kind="main",currentMetal=false){let now=0;MovieClip.prototype.stop=function(){this.stopped=true};MovieClip.prototype.loadMovie=function(url){this.loadedURL=url};const root=new MovieClip(null,'root',0),host=root.createEmptyMovieClip('caustics',1);root.__OuroborosCurrentMetal70=currentMetal;root._url=kind==='loading'?'loading_backdrop.swf':'startmenu.swf';if(kind==='intro')root._name='RealFog';host.__OuroborosCausticColour37=colour;host.createEmptyMovieClip('LayerA',1);host.createEmptyMovieClip('LayerB',2);const book=host.createEmptyMovieClip('BookLight51',3);
for(const [i,n] of ['A','B','Weight'].entries())book.createEmptyMovieClip(n,i+2);
host.createEmptyMovieClip('MaterialMain',4);host.createEmptyMovieClip('MaterialIntro',5);host.createEmptyMovieClip('MaterialLoading',6);for(let i=0;i<96;i++)host['__LightFrame'+i]=Array.from({length:9216},(_,k)=>Math.round(25+100*(1+Math.sin(i*.25+k*.08))*.5).toString(16).padStart(2,'0')).join('');class Color{constructor(clip){this.clip=clip}setTransform(t){this.clip.colour={...t}}setRGB(v){this.clip.colour=v}}class GlowFilter{constructor(...args){this.args=args}}
const s={MovieClip,Color,GlowFilter,Number,String,Math,isNaN,parseInt,getTimer:()=>now,_global:{}};vm.createContext(s);
for(const name of ['OuroborosWaterClock39','OuroborosCausticsMovie37','OuroborosFrameLight39']){let code=fs.readFileSync(path.join(__dirname,'../authoring/theme/'+name+'.as'),'utf8').replace(new RegExp(':'+name+'\\b','g'),'').replace(/import [^;]+;/g,'').replace('typeof(tile)=="movieclip"','tile instanceof MovieClip');if(name==='OuroborosWaterClock39')code=code.replace('class '+name+' {','class '+name+' {\n    function '+name+'() {}');vm.runInContext(compileClass(code,name),s);}
const controller=new s.OuroborosCausticsMovie37(host);const advance=ms=>{for(let left=ms;left>0;){const step=Math.min(left,50);now+=step;left-=step;controller.tick()}};return{root,host,controller,advance,s};}
test('native irradiance advances and crossfades the same 20-second loop without moving its coordinates',()=>{const f=fixture();f.advance(500);assert.equal(f.host.LayerA.stoppedFrame,3);assert.equal(f.host.LayerB.stoppedFrame,4);assert(Math.abs(f.host.LayerA._alpha+f.host.LayerB._alpha-95)<1e-8);f.advance(19450);assert.equal(f.host.LayerA.stoppedFrame,96);assert.equal(f.host.LayerB.stoppedFrame,1);f.advance(50);assert.equal(f.host.LayerA.stoppedFrame,1);assert.equal(f.host.blendMode,'screen');assert.equal(f.host.MaterialMain.blendMode,'multiply');assert.equal(f.host.MaterialMain._visible,true);assert.equal(f.host.MaterialIntro._visible,false);assert.equal(f.host.MaterialLoading._visible,false);assert.equal(f.host.LayerA._x,0);assert.equal(f.host.LayerA._y,0);assert.equal(f.host.MetalResponse39.loadedURL,'Ouroboros/light_main_r39.swf');});
test('hidden lighting stops; resume is bounded and crimson is preserved',()=>{const f=fixture(0xF53A4C);f.advance(1500);const before=f.controller.elapsed;f.root._visible=false;f.advance(6000);assert.equal(f.controller.elapsed,before);f.root._visible=true;f.advance(50);assert.equal(f.controller.elapsed,before+50);assert(f.host.LayerA.colour.ra>f.host.LayerA.colour.ga*4);assert.equal(f.host.hitTestDisable,true);});
test('metal receives the same field at its actual position, with no independent sparkle clock',()=>{const f=fixture(),h=f.root.createEmptyMovieClip('metal',4),a=h.createEmptyMovieClip('Tile0',1),b=h.createEmptyMovieClip('Tile1',2);a._x=100;b._x=600;const c=new f.s.OuroborosFrameLight39(h);f.advance(500);c.tick();const values=[a._alpha,b._alpha];assert.notEqual(...values);f.advance(750);c.tick();assert.notDeepEqual([a._alpha,b._alpha],values);assert(a.filters.length===1);assert.equal(h.hitTestDisable,true);assert.equal(a.hitTestDisable,true);const before=a._alpha;h._visible=false;f.advance(500);c.tick();assert.equal(a._alpha,before);});

test('each native screen chooses its aligned material and matching metal receiver',()=>{for(const kind of ['main','intro','loading']){const f=fixture(0xEEF7FF,kind);for(const key of ['Main','Intro','Loading'])assert.equal(f.host['Material'+key]._visible,key.toLowerCase()===kind);assert.equal(f.host.MetalResponse39.loadedURL,'Ouroboros/light_'+kind+'_r39.swf');}});

test('upper book reflection tracks both original interpolation frames and is dormant on Loading',()=>{
 for(const kind of ['main','intro','loading']){
  const f=fixture(0xEEF7FF,kind),book=f.host.BookLight51;
  assert.equal(book.Weight.blendMode,'multiply');assert.equal(book._visible,kind!=='loading');
  assert.equal(book.hitTestDisable,true);
  for(const dt of [510,6200,9710,4890]){
   f.advance(dt);
   if(kind==='loading'){assert.equal(book.A.stoppedFrame,undefined);continue;}
   assert.equal(book.A.stoppedFrame,f.host.LayerA.stoppedFrame);assert.equal(book.B.stoppedFrame,f.host.LayerB.stoppedFrame);
   assert.equal(book.A._alpha,f.host.LayerA._alpha);assert.equal(book.B._alpha,f.host.LayerB._alpha);
  }
 }
});

// R70 keeps the original clock and field; only receiver ownership changes.
test('current artwork uses fitted receivers without lighting the retired loading rim',()=>{
 for(const kind of ['main','intro','loading']){
  const current=fixture(0xF53A4C,kind,true),original=fixture(0xF53A4C,kind);
  if(kind==='loading'){assert.equal(current.host.MetalResponse39._visible,false);assert.equal(current.host.MetalResponse39.loadedURL,undefined);}
  else assert.equal(current.host.MetalResponse39.loadedURL,'Ouroboros/light_'+kind+'_r70.swf');
  for(const dt of [50,1250,18700,700]){current.advance(dt);original.advance(dt);assert.equal(current.host.LayerA.stoppedFrame,original.host.LayerA.stoppedFrame);assert.equal(current.host.LayerB.stoppedFrame,original.host.LayerB.stoppedFrame);assert.equal(current.host.LayerA._alpha,original.host.LayerA._alpha);assert.equal(current.host.LayerB._alpha,original.host.LayerB._alpha);}
 }
});
