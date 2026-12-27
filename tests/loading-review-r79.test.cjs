const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {compileClass,types:{MovieClip,TextField,TextFormat}}=require('./as2-title-harness-r17.cjs');
function method(src,name){const a=src.indexOf('function '+name+'(');assert(a>=0,name);let i=src.indexOf('{',a)+1,d=1;while(d){d+=(src[i]==='{')-(src[i]==='}');i++;}return src.slice(a,i).replace(/:\s*(Number|String|Boolean|MovieClip|TextField|TextFormat|Array|Object|Void)\b/g,'');}
test('loading background fits uniformly and leaves the native model and water clock untouched',()=>{
 const host=new MovieClip(null,'root',0),back=host.createEmptyMovieClip('BlackR42',1),water=host.createEmptyMovieClip('WaterCaustics37',900);water.clock=12345;
 let source,listener,image;
 const ctx={MovieClip,Math,OuroborosConceptArt62:{passive(){}},MovieClipLoader:function(){this.addListener=l=>listener=l;this.loadClip=(url,node)=>{source=url;image=node;};}};vm.createContext(ctx);
 vm.runInContext(compileClass(read('authoring/theme/OuroborosBookCoverLoading.as'),'OuroborosBookCoverLoading'),ctx);new ctx.OuroborosBookCoverLoading(back);
 assert.equal(source,'Ouroboros/concepts-v2/loading-world-r79.png');assert.equal(water.clock,12345);assert.equal(water._visible,true);
 image.getBounds=()=>({xMin:0,yMin:0,xMax:1672,yMax:941});listener.onLoadInit(image);
 assert.equal(image._xscale,image._yscale);assert(image._x>=0&&image._y>=0);
 assert(image._x+1672*image._xscale/100<=1280.001&&image._y+941*image._yscale/100<=720.001);
 const native=read('native/GridInventory/src/ui/OuroborosLoadingBackdrop.cpp');assert(native.indexOf('wallpaper->Paint')<native.indexOf('original(menu)',native.indexOf('wallpaper->Paint')));
});
test('all modal sizes use the approved Message frame and cache stationary chrome',()=>{
 const parent=new MovieClip(null,'root',0),calls=[];const c={host:parent,S:720/941,adaptivePlate:undefined,OuroborosTheme:{clip:n=>n instanceof MovieClip},OuroborosConceptArt62:{passive(){},material:()=>({__ready:true})},OuroborosNordicFrame71:{draw:(...a)=>calls.push(a)},layer:(h,n)=>h.createEmptyMovieClip(n,1),R:r=>({x:r[0]*720/941,y:r[1]*720/941,w:r[2]*720/941,h:r[3]*720/941})};
 vm.createContext(c);vm.runInContext(method(read('authoring/theme/OuroborosConceptSystem62.as'),'adaptiveFrame'),c);
 for(const r of [[489,284,691,308],[250,200,1100,500]]){
  const first=c.adaptiveFrame(r);assert.equal(first.__OuroborosStationaryFrame79,true);assert.equal(calls.at(-1).at(-1),'Message');assert.equal(calls.at(-1).at(-2),64*720/941);assert.strictEqual(c.adaptiveFrame(r),first);
 }
 assert.equal(calls.length,2);
 const modal=method(read('authoring/theme/OuroborosConceptSystem62.as'),'modal');assert(modal.includes('modalPlate=adaptiveFrame([489,284,691,308])'));
});
test('quest titles retain readable fixed type when long content wraps',()=>{
 const c={OuroborosTheme:{text:n=>!!n},TextFormat:function(font,size,colour){Object.assign(this,{font,size,colour})},Math};vm.createContext(c);vm.runInContext(method(read('authoring/theme/OuroborosQuestTracking.as'),'cnoFont'),c);
 const f={text:'The extraordinarily long quest title returned by a quest mod',_width:330,_height:31,textHeight:67,setNewTextFormat(s){this.format=s},setTextFormat(s){this.format=s}};
 c.cnoFont(f,true);assert.equal(f.format.size,26);assert.equal(f._height,72);assert.equal(f.wordWrap,true);assert.equal(f.textAutoSize,'none');
 const stable=f.format;c.cnoFont(f,true);assert.strictEqual(f.format,stable);
 f.text='Talk to the Jarl';f.textHeight=25;c.cnoFont(f,false);assert.equal(f.format.size,21);assert.equal(f._height,30);
});
test('main crescent is uniformly inset and save title rows wrap instead of sliding',()=>{
 const main=read('PC-Preview/concept-system-r62.js'),native=read('authoring/theme/OuroborosMainLayout61.as'),css=read('PC-Preview/concept-system-r62.css');
 assert(main.includes('box(back,[12,12,521*917/941,917])'));assert(main.includes("set(back,'clip-path','none')"));
 assert(native.includes('plaque._xscale=plaque._yscale=100*917/941'));assert(native.includes('text.wordWrap=true;text.multiline=true;text.hscroll=0'));
 assert(css.includes('white-space:normal!important;min-width:0!important;width:100%!important;transform:none!important;animation:none!important'));
});
test('main-panel differential transitions exclude frames, water and ground',()=>{
 const fog=read('PC-Preview/fix62-fog-morph.js');for(const selector of ['.nordic-frame71','.concept-load-frame69','.concept-live-wells63','.water-caustics37'])assert(fog.slice(fog.indexOf('const excluded='),fog.indexOf('// Frame, book')).includes(selector));
 assert(fog.includes("'magic-content','main-panel','modal'].includes(plan.scope)"));assert(fog.includes('snapshotDetails(true)'));assert(fog.includes('!plan.before.get(place)?.has(look)'));
});
