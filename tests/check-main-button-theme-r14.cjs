// Runs the shipped AS2 controller's logic against display-list/loader doubles.
// Rendering and Skyrim's Scaleform runtime still need an in-game check.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosTheme.as'),'utf8').replace(/^import .*;$/mg,'');
class TextFormat {constructor(font,size,color){if(font!==undefined)this.font=font;if(size!==undefined)this.size=size;if(color!==undefined)this.color=color;}}
class TextField {
 constructor(parent,name,font,size){this._parent=parent;this._name=name;this.format={font,size,bold:false,color:0x888888};this._alpha=100;this._visible=true;this._xscale=100;this._yscale=100;this._x=0;this._y=0;this._width=300;this._height=24;this.text='A topic';}
 getTextFormat(){return {...this.format}} setTextFormat(f){Object.assign(this.format,f)} setNewTextFormat(f){this.next={...f}}
}
class MovieClip {
 constructor(parent,name,depth){Object.assign(this,{commands:[],_parent:parent,_name:name,depth,_x:0,_y:0,_xscale:100,_yscale:100,_rotation:0,_alpha:100,_visible:true,_url:parent?parent._url:'quest_journal.swf',bounds:{xMin:0,yMin:0,xMax:320,yMax:20}});}
 attachMovie(link,n,d){const c=this.createEmptyMovieClip(n,d);c.link=link;return c}
 removeMovieClip(){if(this._parent)delete this._parent[this._name]}
 createEmptyMovieClip(n,d){return this[n]=new MovieClip(this,n,d)}
 createTextField(n,d,x,y,w,h){const f=this[n]=new TextField(this,n,'Futura',18);Object.assign(f,{_x:x,_y:y,_width:w,_height:h});return f}
 hitTest(){return this.hovered===true}
 setMask(m){this.mask=m}
 gotoAndStop(frame){this.stoppedFrame=frame}
 clear(){this.commands=[]} lineStyle(...v){this.commands.push(['line',...v])} beginFill(...v){this.commands.push(['fill',...v])} beginGradientFill(...v){this.commands.push(['gradient',...v])} endFill(){} moveTo(...v){this.commands.push(['move',...v])} lineTo(...v){this.commands.push(['to',...v])} curveTo(...v){this.commands.push(['curve',...v])}
 getNextHighestDepth(){let d=0;for(const v of Object.values(this))if(v instanceof MovieClip&&v._parent===this)d=Math.max(d,v.depth+1);return d}
 getInstanceAtDepth(d){return Object.values(this).find(v=>v instanceof MovieClip&&v._parent===this&&v.depth===d)}
 swapDepths(d){const other=this._parent.getInstanceAtDepth(d);if(other)other.depth=this.depth;this.depth=d}
 getBounds(parent){const a={x:this.bounds.xMin,y:this.bounds.yMin},b={x:this.bounds.xMax,y:this.bounds.yMax};if(parent&&parent!==this){this.localToGlobal(a);parent.globalToLocal(a);this.localToGlobal(b);parent.globalToLocal(b)}return {xMin:a.x,yMin:a.y,xMax:b.x,yMax:b.y}} getDepth(){return this.depth}
 localToGlobal(p){for(let q=this;q;q=q._parent){const x=p.x*q._xscale/100,y=p.y*q._yscale/100,a=q._rotation*Math.PI/180;p.x=x*Math.cos(a)-y*Math.sin(a)+q._x;p.y=x*Math.sin(a)+y*Math.cos(a)+q._y}}
 globalToLocal(p){let a=[];for(let q=this;q;q=q._parent)a.unshift(q);for(const q of a){const x=p.x-q._x,y=p.y-q._y,a=-q._rotation*Math.PI/180;p.x=(x*Math.cos(a)-y*Math.sin(a))*100/q._xscale;p.y=(x*Math.sin(a)+y*Math.cos(a))*100/q._yscale}}
}
let failLoads=false;
class MovieClipLoader {
 addListener(l){this.listener=l}
 loadClip(url,c){this.url=url;if(failLoads){this.listener.onLoadError();return}assert(fs.existsSync(path.join(__dirname,'../runtime/15-Ouroboros-Menu-Theme/Interface',url)));if(url.endsWith('main-world.jpg'))c.bounds={xMin:0,yMin:0,xMax:2560,yMax:1440};c.Fill=new MovieClip(c,'Fill',2);if(url.includes('engraved_'))for(const name of ['Idle','Pressed','Glow'])c[name]=new MovieClip(c,name,3);this.listener.onLoadInit(c)}
}
class Color {constructor(c){this.c=c}getTransform(){return {...(this.c.transform||{ra:100,ga:100,ba:100,rb:0,gb:0,bb:0,ab:0}),aa:this.c._alpha}}setRGB(v){this.c.tint=v}setTransform(v){this.c.transform={...v};this.c._alpha=v.aa}}
class GlowFilter {constructor(...args){this.args=args}}
function controllerClass(){
 function compileClass(raw,className){
  // Transpile both shipped AS2 classes; execute their actual method bodies.
  const ownFields=[...raw.slice(0,raw.indexOf('    function '+className+'(')).matchAll(/var (\w+):\w+;/g)].map(m=>m[1]);
  // An absent timeline clip yields undefined in AVM1, including chained reads.
  let compiled=raw
   .replace(/\bfader\.Menu_mc\b/g,'fader?.Menu_mc')
   .replace(/\bmenu\.(QuestsFader|StatsFader|SystemFader)\.Page_mc\b/g,'menu.$1?.Page_mc')
   .replace(/\bvar (\w+):(?:MovieClip|String|Number|Array);/g,'$1 = undefined;')
   .replace(/:(?:Function|OuroborosMainLayout61|OuroborosLoadingLayout61|OuroborosSurfaceLightR28|OuroborosTitleScreen|OuroborosFogReveal|OuroborosThemeAssets|OuroborosMainMenu|MovieClipLoader|MovieClip|TextField|Boolean|String|Number|Void|Object|TextFormat|OuroborosMenuLayout|OuroborosQuestNotifications|OuroborosQuestTracking|OuroborosButtonSounds|OuroborosEngravedLabels|OuroborosThemeLive|OuroborosTheme|OuroborosSelector|OuroborosFittedArt|Array|Color)\b/g,'')
   .replace(/typeof\(value\) == "movieclip"/g,'value instanceof MovieClip');
  const start=compiled.indexOf('{')+1;let methods=[];const pattern=/(static\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*\{/g;pattern.lastIndex=start;
  let match;while((match=pattern.exec(compiled))){let p=pattern.lastIndex,depth=1,quote=null,line=false,block=false;
   for(;p<compiled.length&&depth;p++){const c=compiled[p],n=compiled[p+1];if(line){if(c==='\n')line=false;continue}if(block){if(c==='*'&&n==='/'){block=false;p++}continue}if(quote){if(c==='\\'){p++;continue}if(c===quote)quote=null;continue}if(c==='/'&&n==='/'){line=true;p++;continue}if(c==='/'&&n==='*'){block=true;p++;continue}if(c==='"'||c==="'"){quote=c;continue}if(c==='{')depth++;if(c==='}')depth--}
   let body=compiled.slice(pattern.lastIndex,p-1);
   if(className==='OuroborosLoadingLayout61'&&match[2]==='location')body=body.replace(/\blocation\b/g,'locationClip');
   methods.push({name:match[2],static:!!match[1],args:match[3],body});pattern.lastIndex=p;
  }
  const ctor=methods.find(x=>x.name===className);
  const fields=ownFields.map(n=>`this.${n}=undefined;`).join('');
  let code=`function ${className}(${ctor?.args||''}){${fields}with(this){${ctor?.body||''}}}\n`;
  for(const m of methods.filter(x=>x!==ctor)){code+=`${className}.prototype.${m.name}=function(${m.args}){with(this){${m.body}}};\n`;if(m.static)code+=`${className}.${m.name}=${className}.prototype.${m.name};\n`;}
  return code;
 }
 const liveSource=fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosThemeLive.as'),'utf8');
 const engravedSource=fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosEngravedLabels.as'),'utf8');
 const extra=['OuroborosMainLayout61','OuroborosLoadingLayout61','OuroborosFrameR25','OuroborosControlFrameR27','OuroborosSurfaceLightR28'].map(name=>compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/'+name+'.as'),'utf8'),name)).join('');
 const code=extra+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosThemeAssets.as'),'utf8'),'OuroborosThemeAssets')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosMainMenu.as'),'utf8'),'OuroborosMainMenu')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosMenuLayout.as'),'utf8'),'OuroborosMenuLayout')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosFittedArt.as'),'utf8'),'OuroborosFittedArt')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosSelector.as'),'utf8'),'OuroborosSelector')+compileClass(source,'OuroborosTheme')+compileClass(liveSource,'OuroborosThemeLive')+compileClass(engravedSource,'OuroborosEngravedLabels')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosButtonSounds.as'),'utf8'),'OuroborosButtonSounds')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosQuestTracking.as'),'utf8'),'OuroborosQuestTracking')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosQuestNotifications.as'),'utf8'),'OuroborosQuestNotifications');
 // Fog transitions are outside this focused component test; all button/theme methods run unchanged.
 // This menu harness observes live owner/layout behavior. Shared-frame SWF
 // raster rendering is external, like MovieClipLoader; its measured source
 // corners are loaded from the real R61 manifest, not invented fixture art.
 const modernFrame=JSON.parse(fs.readFileSync(path.join(__dirname,'../authoring/modern-arpg-assets.json'),'utf8')).sharedFrame;
 class BookSurfaceDouble{constructor(target,role,mode){this.target=target;this.role=role;this.mode=mode;}fit(w,h){this.width=w;this.height=h;this.target.__modernSurfaceSize=[w,h];}}
 const sandbox={OuroborosBookCoverSurface:BookSurfaceDouble,OuroborosBookCoverData:{dynamicSpec:()=>modernFrame},OuroborosTitleScreen:class{tick(){}hold(){}input(){return false}blocked(){return false}},OuroborosFogReveal:class{advance(){}},Stage:{width:1280,height:720},Mouse:{addListener(){},removeListener(){}},Key:{isDown(){return false}},getTimer:()=>1000,_root:{_xmouse:0,_ymouse:0},Array,MovieClip,TextField,TextFormat,MovieClipLoader,Color,GlowFilter,Math,Number,String,isNaN};vm.createContext(sandbox);vm.runInContext(code,sandbox);sandbox.OuroborosTheme.Selector48=sandbox.OuroborosSelector;sandbox.OuroborosTheme.Fitted52=sandbox.OuroborosFittedArt;sandbox.OuroborosTheme.__stage=sandbox.Stage;sandbox.OuroborosTheme.__clock=ms=>{sandbox.getTimer=()=>ms};return sandbox.OuroborosTheme;
}
const Controller=controllerClass();
// The controller paints during construction; select the source movie before that first tick.
function setup(movie='quest_journal.swf'){const host=new MovieClip(null,'root',0);host._url=movie;const driver=host.createEmptyMovieClip('__OuroborosThemeDriver',32000);return {host,ctl:new Controller(driver)}}
for(const direct of [false,true])test('R61 live Main labels replace canopy art without changing native input ownership ('+direct+')',()=>{
 const {host,ctl}=setup('startmenu.swf');
 const wallpaper=host.createEmptyMovieClip('Wallpaper',1);
 const menu=host.createEmptyMovieClip('Menu_mc',2),plates=menu.createEmptyMovieClip('MainRowBackground_mc',2);
 menu.currentState='Main';menu.ShouldProcessInputs=true;
 const list=direct?menu.createEmptyMovieClip('MainList',3):menu.createEmptyMovieClip('MainListHolder',3).createEmptyMovieClip('List_mc',1);
 const expected=[];list.selectedIndex=0;
 ['continue','new_game','load','quit'].forEach((key,i)=>{
  const plate=plates.createEmptyMovieClip('__OuroborosPlate'+key,i+1);plate.bounds={xMin:0,yMin:0,xMax:128,yMax:128};plate._xscale=128.700256;plate._yscale=27.949524;
  const oldHolder=plate.createEmptyMovieClip('__OuroborosEngraved',1);oldHolder.__crLoaded=true;oldHolder.__OuroborosComponent=true;
  const oldArt=oldHolder.createEmptyMovieClip('art',1);for(const part of ['Surface','Idle','Pressed','Glow'])oldArt.createEmptyMovieClip(part,oldArt.getNextHighestDepth());oldArt.Surface.createEmptyMovieClip('Frame',3);
  const row=list.createEmptyMovieClip('Entry'+i,i+1);row.bounds={xMin:0,yMin:0,xMax:253.44,yMax:55.04};row.textField=new TextField(row,'textField','Futura',20);row.enabled=true;row.onPress=()=>i;
  row.textField.text=['Continue','New Game','Load','Quit'][i];
  expected.push({plate,oldHolder,oldArt,row,callback:row.onPress,label:row.textField.text});
 });
 ctl.engraved.mainMenu();ctl.engraved.mainMenu();ctl.engraved.tick();assert.equal(ctl.engraved.entries.length,4);
 const geometry=row=>[row._x,row._y,row._xscale,row._yscale];
 for(const [i,e]of expected.entries()){
  const current=ctl.engraved.entries[i];e.entry=current;e.portal=current.portal;e.stable=geometry(e.row);
  assert.notEqual(current.holder,e.oldHolder,'the legacy canopy no longer owns the presentation');
  assert.equal(current.holder,e.plate.__OuroborosEngraved);assert.equal(current.holder.__crLoader,undefined);
  assert.equal(e.plate._alpha,0);assert.equal(e.plate.__OuroborosBookSelect,undefined);
  assert.equal(e.row.onPress,e.callback);assert.equal(e.row.onPress(),i);assert.equal(e.row.textField._alpha,0);
  assert.equal(e.portal.Label.text,e.label);assert.equal(e.portal.Label.format.font,'Ouroboros Reference');
  assert.equal(e.portal.hitTestDisable,true);assert.equal(e.portal.Gem.__crLoader,undefined,'focus is an inline line, not another loaded frame');
  assert(e.portal.Gem.commands.some(c=>c[0]==='line'),'the modern underline remains present');
  assert.equal(e.oldArt.Surface.stoppedFrame,undefined,'the retired movie timeline is not restarted');
 }
 for(const selected of [2,1,0,3,2]){
  list.selectedIndex=selected;expected.forEach((e,i)=>e.row.hovered=i===selected);
  Controller.__clock(1200);ctl.engraved.tick();Controller.__clock(1500);ctl.engraved.tick();
  expected.forEach((e,i)=>{
   assert.equal(e.entry.portal,e.portal);assert.equal(e.portal._xscale,100);assert.equal(e.portal._yscale,100);
   assert.deepEqual(geometry(e.row),e.stable,'hover never moves the native hit target');
   assert.equal(e.portal.Label.text,e.label);assert.equal(e.row.onPress,e.callback);assert.equal(e.row.onPress(),i);
   assert.equal(e.plate.__OuroborosBookSelect,undefined);assert.equal(e.plate._alpha,0);
  });
  assert(expected[selected].portal.Gem._alpha>0,'the selected row has a visible underline');
 }
 menu.currentState='SaveLoad';ctl.engraved.tick();assert(expected.every(e=>e.portal._visible));
 assert.equal(menu._visible,true,'the real Menu owner is never hidden with passive wallpaper');
 assert.equal(wallpaper._visible,false,'loaded R61 world replaces the old passive wallpaper');
 for(const e of expected){assert.equal(e.entry.holder.__crLoader,undefined);assert.equal(e.row.onPress,e.callback);}
 Controller.__clock(1000);
});
