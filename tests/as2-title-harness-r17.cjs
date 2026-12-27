// Runs the shipped AS2 controller's logic against display-list/loader doubles.
// Rendering and Skyrim's Scaleform runtime still need an in-game check.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');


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
 clear(){this.commands=[]} lineStyle(...v){this.commands.push(['line',...v])} beginGradientFill(...v){this.commands.push(['gradient',...v])} beginFill(...v){this.commands.push(['fill',...v])} endFill(){} moveTo(...v){this.commands.push(['move',...v])} lineTo(...v){this.commands.push(['to',...v])} curveTo(...v){this.commands.push(['curve',...v])}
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
 loadClip(url,c){this.url=url;if(failLoads){this.listener.onLoadError();return}assert(fs.existsSync(path.join(__dirname,'../runtime/15-Ouroboros-Menu-Theme/Interface',url)));c.Fill=new MovieClip(c,'Fill',2);if(url.includes('engraved_'))for(const name of ['Idle','Pressed','Glow'])c[name]=new MovieClip(c,name,3);this.listener.onLoadInit(c)}
}
class Color {constructor(c){this.c=c}getTransform(){return {...(this.c.transform||{ra:100,ga:100,ba:100,rb:0,gb:0,bb:0,ab:0}),aa:this.c._alpha}}setRGB(v){this.c.tint=v}setTransform(v){this.c.transform={...v};this.c._alpha=v.aa}}
class GlowFilter {constructor(...args){this.args=args}}

 function compileClass(raw,className){
  // Transpile both shipped AS2 classes; execute their actual method bodies.
  const ownFields=[...raw.slice(0,raw.indexOf('    function '+className+'(')).matchAll(/var (\w+):\w+;/g)].map(m=>m[1]);
  let compiled=raw.replace(/\bvar (\w+):(?:MovieClip|String|Number|Array);/g,'$1 = undefined;')
   .replace(/:(?:Function|OuroborosMainLayout61|OuroborosTitleFX|OuroborosTitleCues|OuroborosTitleScreen|OuroborosFogReveal|OuroborosThemeAssets|OuroborosMainMenu|MovieClipLoader|MovieClip|TextField|Boolean|String|Number|Void|Object|TextFormat|OuroborosMenuLayout|OuroborosQuestNotifications|OuroborosQuestTracking|OuroborosButtonSounds|OuroborosEngravedLabels|OuroborosThemeLive|OuroborosTheme|OuroborosSelector|OuroborosFittedArt|Array|Color)\b(?!\.)/g,'')
   .replace(/typeof\(value\) == "movieclip"/g,'value instanceof MovieClip');
  const start=compiled.indexOf('{')+1;let methods=[];const pattern=/(static\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*\{/g;pattern.lastIndex=start;
  let match;while((match=pattern.exec(compiled))){let p=pattern.lastIndex,depth=1,quote=null,line=false,block=false;
   for(;p<compiled.length&&depth;p++){const c=compiled[p],n=compiled[p+1];if(line){if(c==='\n')line=false;continue}if(block){if(c==='*'&&n==='/'){block=false;p++}continue}if(quote){if(c==='\\'){p++;continue}if(c===quote)quote=null;continue}if(c==='/'&&n==='/'){line=true;p++;continue}if(c==='/'&&n==='*'){block=true;p++;continue}if(c==='"'||c==="'"){quote=c;continue}if(c==='{')depth++;if(c==='}')depth--}
   methods.push({name:match[2],static:!!match[1],args:match[3],body:compiled.slice(pattern.lastIndex,p-1)});pattern.lastIndex=p;
  }
  const ctor=methods.find(x=>x.name===className);
  const fields=ownFields.map(n=>`this.${n}=undefined;`).join('');
  let code=`function ${className}(${ctor.args}){${fields}with(this){${ctor.body}}}\n`;
  for(const m of methods.filter(x=>x!==ctor)){code+=`${className}.prototype.${m.name}=function(${m.args}){with(this){${m.body}}};\n`;if(m.static)code+=`${className}.${m.name}=${className}.prototype.${m.name};\n`;}
  return code;
 }

module.exports=function fixture(failed=false){
 let now=0;const keyListeners=new Set(),mouseListeners=new Set(),notifications=[];
 const host=new MovieClip(null,'root',0);host._url='startmenu.swf';
 const menu=host.createEmptyMovieClip('Menu_mc',1);
 for(const name of ['MainList','MainRowBackground_mc','VersionText'])menu.createEmptyMovieClip(name,2);
 menu.MainList._visible=true;menu.VersionText._visible=false;
 const owner={host,kind:'startmenu',driver:host.createEmptyMovieClip('driver',32000),live:{passive(){},fitSurfaces(){}},engraved:{tick(){},mainMenu(){}}};
 const callback=()=>{};host.__OuroborosBeginExternalExit=callback;
 host.__OuroborosTitleScreen=active=>notifications.push(active);
 owner.loadArt=(parent,name,asset,box)=>{
  const n=parent.createEmptyMovieClip(name,1);n.__crLoaded=!failed;n.__crFailed=failed;
  const art=n.createEmptyMovieClip('art',1),specular=art.createEmptyMovieClip('Specular',2),glints=art.createEmptyMovieClip('Glints',3);
  specular.createEmptyMovieClip('Beam',1);
  const meta=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/qa-title-metal-r19/assets.json'))).materials.Ultra_Silver;
  meta.anchors.forEach(([x,y],i)=>{const spark=glints.createEmptyMovieClip('S'+i,i);spark._x=x;spark._y=y});
  n._x=box.x;n._y=box.y;n.bounds={xMin:0,yMin:0,xMax:box.w,yMax:box.h};return n;
 };
 owner.fog={active:false,stamp:'',fingerprint:()=> 'main',begin(){this.active=true},busy(){return this.active}};
 const sandbox={MovieClip,TextField,TextFormat,Color,Math,Number,String,Array,isNaN,
  OuroborosTheme:{clip:v=>v instanceof MovieClip,text:v=>v instanceof TextField},
  getTimer:()=>now,Key:{addListener:l=>keyListeners.add(l),removeListener:l=>keyListeners.delete(l)},
  Mouse:{addListener:l=>mouseListeners.add(l),removeListener:l=>mouseListeners.delete(l)},
  _global:{gfx:{io:{GameDelegate:{call(){}}}}}};
 vm.createContext(sandbox);
 for(const name of ['OuroborosTheme','OuroborosMainLayout61','OuroborosTitleCues','OuroborosTitleFX','OuroborosFogReveal','OuroborosTitleScreen','OuroborosMainMenu'])vm.runInContext(compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/'+name+'.as'),'utf8'),name),sandbox);
 // Execute the real uniform artwork fitter used by the persistent R61 logo.
 // Loader/display-list surfaces remain doubles; the fit geometry is production code.
 owner.scaleArt=sandbox.OuroborosTheme.prototype.scaleArt;
 owner.fitArt=sandbox.OuroborosTheme.prototype.fitArt;
 const title=owner.intro=new sandbox.OuroborosTitleScreen(owner);
 const advance=ms=>{for(let left=ms;left>0;){const d=Math.min(33,left);left-=d;now+=d;title.tick()}};
 return{mainInput:new sandbox.OuroborosMainMenu(owner),fogInput:new sandbox.OuroborosFogReveal(owner,true),owner,host,menu,title,keyListeners,mouseListeners,notifications,callback,advance,cues:sandbox.OuroborosTitleCues,setNow:ms=>now=ms};
};

module.exports.compileClass=compileClass;
module.exports.types={MovieClip,TextField,TextFormat};
