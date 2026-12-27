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
 duplicateMovieClip(name,depth){const c=this._parent.createEmptyMovieClip(name,depth);for(const k of ['_x','_y','_xscale','_yscale','_alpha','_rotation','_visible','link'])c[k]=this[k];c.bounds={...this.bounds};return c}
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
 globalToLocal(p){let a=[];for(let q=this;q;q=q._parent)a.unshift(q);for(const q of a){const x=p.x-q._x,y=p.y-q._y,a=-q._rotation*Math.PI/180;p.x=(x*Math.cos(a)-y*Math.sin(a))*100/q._xscale;p.y=(x*Math.sin(a)+y*Math.cos(a))*100/q._yscale}
  // Remove floating point dust after inverse transforms. Retain sub-twip test precision.
  p.x=Number(p.x.toFixed(10));p.y=Number(p.y.toFixed(10));
 }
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
   .replace(/:(?:Function|OuroborosMainLayout61|OuroborosLoadingLayout61|OuroborosLoadingRevealR42|OuroborosReferenceFitR43|OuroborosNordicRailR43|OuroborosSurfaceLightR28|OuroborosTitleScreen|OuroborosFogReveal|OuroborosThemeAssets|OuroborosMainMenu|MovieClipLoader|MovieClip|TextField|Boolean|String|Number|Void|Object|TextFormat|OuroborosMenuLayout|OuroborosQuestNotifications|OuroborosQuestTracking|OuroborosButtonSounds|OuroborosEngravedLabels|OuroborosThemeLive|OuroborosTheme|OuroborosSelector|OuroborosFittedArt|Array|Color)\b/g,'')
   .replace(/typeof\(value\) == "movieclip"/g,'value instanceof MovieClip');
  const start=compiled.indexOf('{')+1;let methods=[];const pattern=/(static\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*\{/g;pattern.lastIndex=start;
  let match;while((match=pattern.exec(compiled))){let p=pattern.lastIndex,depth=1,quote=null,line=false,block=false;
   for(;p<compiled.length&&depth;p++){const c=compiled[p],n=compiled[p+1];if(line){if(c==='\n')line=false;continue}if(block){if(c==='*'&&n==='/'){block=false;p++}continue}if(quote){if(c==='\\'){p++;continue}if(c===quote)quote=null;continue}if(c==='/'&&n==='/'){line=true;p++;continue}if(c==='/'&&n==='*'){block=true;p++;continue}if(c==='"'||c==="'"){quote=c;continue}if(c==='{')depth++;if(c==='}')depth--}
   let body=compiled.slice(pattern.lastIndex,p-1);
   // AVM1 locals take priority over member methods; JS with(this) does not.
   // Preserve that lexical rule for the new loading helper's location clip.
   if(className==='OuroborosLoadingLayout61'&&match[2]==='location')body=body.replace(/\blocation\b/g,'locationClip');
   methods.push({name:match[2],static:!!match[1],args:match[3],body});pattern.lastIndex=p;
  }
  const ctor=methods.find(x=>x.name===className);
  const fields=ownFields.map(n=>`this.${n}=undefined;`).join('');
  let code=`function ${className}(${ctor?.args||''}){${fields}with(this){${ctor?.body||''}}}\n`;
  for(const m of methods.filter(x=>x!==ctor)){
   // AS2 static method arguments are lexical. Typography has a size method
   // and a size argument; putting those inside with(this) shadows the argument.
   if(className==='OuroborosTypographyR38'&&m.static){
    const body=m.body.replace(/\blocalSize\(/g,'OuroborosTypographyR38.localSize(');
    code+=`${className}.${m.name}=function(${m.args}){${body}};\n`;
   }else{code+=`${className}.prototype.${m.name}=function(${m.args}){with(this){${m.body}}};\n`;if(m.static)code+=`${className}.${m.name}=${className}.prototype.${m.name};\n`;}
  }
  return code;
 }
 const liveSource=fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosThemeLive.as'),'utf8');
 const engravedSource=fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosEngravedLabels.as'),'utf8');
 const extra=['OuroborosMainLayout61','OuroborosLoadingLayout61','OuroborosLoadingRevealR42','OuroborosTypographyR38','OuroborosFrameR25','OuroborosControlFrameR27','OuroborosSurfaceLightR28','OuroborosReferenceFitR43','OuroborosNordicRailR43'].map(name=>compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/'+name+'.as'),'utf8'),name)).join('');
 const code=extra+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosThemeAssets.as'),'utf8'),'OuroborosThemeAssets')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosMainMenu.as'),'utf8'),'OuroborosMainMenu')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosMenuLayout.as'),'utf8'),'OuroborosMenuLayout')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosFittedArt.as'),'utf8'),'OuroborosFittedArt')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosSelector.as'),'utf8'),'OuroborosSelector')+compileClass(source,'OuroborosTheme')+compileClass(liveSource,'OuroborosThemeLive')+compileClass(engravedSource,'OuroborosEngravedLabels')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosButtonSounds.as'),'utf8'),'OuroborosButtonSounds')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosQuestTracking.as'),'utf8'),'OuroborosQuestTracking')+compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosQuestNotifications.as'),'utf8'),'OuroborosQuestNotifications');
 const flash={filters:{DropShadowFilter:class{constructor(...args){this.args=args}}}};
 const focus={node:null};
 // This menu harness observes live owner/layout behavior. Shared-frame SWF
 // raster rendering is external, like MovieClipLoader; its measured source
 // corners are loaded from the real R61 manifest, not invented fixture art.
 const modernFrame=JSON.parse(fs.readFileSync(path.join(__dirname,'../authoring/modern-arpg-assets.json'),'utf8')).sharedFrame;
 class BookSurfaceDouble{constructor(target,role,mode){this.target=target;this.role=role;this.mode=mode;}fit(w,h){this.width=w;this.height=h;this.target.__modernSurfaceSize=[w,h];}}
 const sandbox={OuroborosBookCoverSurface:BookSurfaceDouble,OuroborosBookCoverData:{dynamicSpec:()=>modernFrame},Selection:{getFocus(){return String(focus.node)},setFocus(n){focus.node=n}},flash,_global:{flash,gfx:{io:{GameDelegate:{call(){}}}}},OuroborosTitleScreen:class{tick(){}hold(){}input(){return false}blocked(){return false}},OuroborosFogReveal:class{advance(){}stop(){}reveal(){}advanceLocal(){}localVisibility(){}},Stage:{width:1280,height:720},Mouse:{addListener(){},removeListener(){}},Key:{isDown(){return false}},getTimer:()=>1000,_root:{_xmouse:0,_ymouse:0},Array,MovieClip,TextField,TextFormat,MovieClipLoader,Color,GlowFilter,Math,Number,String,isNaN};vm.createContext(sandbox);vm.runInContext(code,sandbox);sandbox.OuroborosTheme.Selector48=sandbox.OuroborosSelector;sandbox.OuroborosTheme.Fitted52=sandbox.OuroborosFittedArt;sandbox.OuroborosTheme.__stage=sandbox.Stage;sandbox.OuroborosTheme.__focus=focus;sandbox.OuroborosTheme.__clock=ms=>{sandbox.getTimer=()=>ms};return sandbox.OuroborosTheme;
}
// Current meters reveal an undistorted texture through a mask. Check visible
// coverage as well as the unchanged source transform, not obsolete X scaling.
function meterPercent(holder){
 const fill=holder.art.Fill,mask=fill.mask;assert.equal(fill._xscale,100);assert(mask);
 const xs=mask.commands.filter(c=>c[0]==='move'||c[0]==='to').map(c=>c[1]);
 return Number(((Math.max(...xs)-Math.min(...xs))/(fill.bounds.xMax-fill.bounds.xMin)*100).toFixed(6));
}
const Controller=controllerClass();
test('journal preserves original ornament bounds across localized title widths',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',1),art=page.createEmptyMovieClip('questTitleEndpieces',2);
 const title=page.TitleText=new TextField(page,'TitleText','Futura',28);
 Object.assign(art,{_x:680,_y:105,_xscale:112,_yscale:94});Object.assign(title,{_x:420,_width:520});
 for(const w of [80,200,500]){title.textWidth=w;ctl.questEmblems(art);
  assert.deepEqual([art._x,art._y,art._xscale,art._yscale,title._x,title._width],[680,105,112,94,420,520]);
  assert.equal(page.__OuroborosQuestEmblemsquestTitleEndpieces,undefined);}
});
test('fitted art keeps every bitmap proportional under narrow/tall and anisotropic native parents',()=>{
 let checked=0;
 for(const mode of ['housing','plaque','hrail','vrail','leaf','spine','up','down','level'])
 for(const [w,h] of [[12,200],[52,32],[320,20],[300,480],[900,120]])
 for(const [sx,sy] of [[100,100],[210,43],[55,190]]) {
  const parent=new MovieClip(null,'native',0);parent._xscale=sx;parent._yscale=sy;parent._rotation=17;
  const art=parent.createEmptyMovieClip('art',1),nativePress=()=>7;parent.onPress=nativePress;
  const fit=new Controller.Fitted52(art,mode,false);fit.fit(w,h);
  const visit=n=>{for(const c of Object.values(n))if(c instanceof MovieClip&&c._parent===n){
   if(c.link){const o={x:0,y:0},a={x:1,y:0},b={x:0,y:1};c.localToGlobal(o);c.localToGlobal(a);c.localToGlobal(b);
    const ax=Math.hypot(a.x-o.x,a.y-o.y),ay=Math.hypot(b.x-o.x,b.y-o.y);
    assert(Math.abs(ax-ay)<1e-7,`${mode}: ${c.link} ${ax} / ${ay}`);checked++;
   }visit(c);
  }};visit(art);
  const layer=fit.layer;fit.fit(w,h);assert.equal(fit.layer,layer,'unchanged bounds reuse the frame');
  assert.equal(parent.onPress,nativePress);assert.equal(art.onPress,undefined);
  if(mode==='level'){
   art.__OuroborosSetMeter(25);assert.equal(fit.progress,25);const first=JSON.stringify(fit.meterMask.commands);
   art.__OuroborosSetMeter(75);assert.notEqual(JSON.stringify(fit.meterMask.commands),first);
   assert.equal(fit.layer,layer,'progress only changes the reveal mask');
  }
 }
 assert(checked>135);
});
test('journal removes the large quest detail well and gives stats one persistent category frame',()=>{
 const {host,ctl}=setup();
 const quests=host.createEmptyMovieClip('QuestsFader',30),page=quests.createEmptyMovieClip('Page_mc',1);
 page.TitleList_mc=page.createEmptyMovieClip('TitleList_mc',1);page.TitleList_mc.bounds={xMin:60,yMin:90,xMax:340,yMax:600};
 const left=page.createEmptyMovieClip('LeftBackground',2);left.bounds={xMin:60,yMin:90,xMax:340,yMax:600};
 const detail=page.createEmptyMovieClip('DetailsBackground',3);detail.bounds={xMin:380,yMin:90,xMax:1220,yMax:600};
 assert.equal(ctl.live.journalWellAllowed(left),true);assert.equal(ctl.live.journalWellAllowed(detail),false);
 ctl.journalBackground(detail);assert.equal(page.__OuroborosOrnaments.__OuroborosSurfaceDetailsBackground.well,undefined);
 const fader=host.createEmptyMovieClip('StatsFader',31),stats=fader.createEmptyMovieClip('Page_mc',1);
 stats.CategoryList_mc=stats.createEmptyMovieClip('CategoryList_mc',1);stats.CategoryList_mc.bounds={xMin:60,yMin:90,xMax:340,yMax:600};
 stats.StatsList_mc=stats.createEmptyMovieClip('StatsList_mc',2);stats.StatsList_mc.bounds={xMin:380,yMin:90,xMax:1220,yMax:600};
 const input=stats.CategoryList_mc.onPress=()=>42;
 ctl.live.presentation(stats);const frame=stats.__OuroborosOrnaments.__OuroborosStatsCategories;
 for(let i=0;i<12;i++)ctl.live.presentation(stats);
 assert.equal(stats.__OuroborosOrnaments.__OuroborosStatsCategories,frame);
 assert.equal(frame.hitTestDisable,true);assert.equal(stats.CategoryList_mc.onPress,input);
 assert.equal(ctl.live.journalWellAllowed(stats.CategoryList_mc),false);
 assert.equal(ctl.live.journalWellAllowed(stats.StatsList_mc),false);
 ctl.journalBackground(stats.StatsList_mc);
 assert.equal(stats.__OuroborosOrnaments.__OuroborosSurfaceStatsList_mc.well,undefined);
});
test('quest started and completed use the authored emblem and font while retaining native notification calls',()=>{
 const {host,ctl}=setup('hudmenu');
 const hud=host.createEmptyMovieClip('HUDMovieBaseInstance',1),base=hud.createEmptyMovieClip('QuestUpdateBaseInstance',1);
 const animation=base.createEmptyMovieClip('AnimatedLetter_mc',2);
 animation.EndPosition=104;animation.QuestNameIndex=0;
 animation.Letter_mc=animation.createEmptyMovieClip('Letter_mc',1);
 animation.Letter_mc.LetterTextInstance=new TextField(animation.Letter_mc,'LetterTextInstance','Futura',28);
 const dragon=base.createEmptyMovieClip('ShoutAnimatedLetter',3);dragon.Letter_mc=dragon.createEmptyMovieClip('Letter_mc',1);
 dragon.Letter_mc.LetterTextInstance=new TextField(dragon.Letter_mc,'LetterTextInstance','Dragon_script',28);
 const calls=[];base.ShowNotification=function(...args){calls.push(args);return 91;};
 animation.ShowLetter=function(){const g=base.createEmptyMovieClip('letter'+this.QuestNameIndex++,base.getNextHighestDepth());g.Letter_mc=g.createEmptyMovieClip('Letter_mc',1);g.Letter_mc.LetterTextInstance=new TextField(g.Letter_mc,'LetterTextInstance','Futura',28);return 92;};
 let selected=0;host.__OuroborosQuestType=()=>selected;
 const categories=['Misc','Main','MagesGuild','ThievesGuild','DarkBrotherhood','Companion','Favor','Daedric','Misc','CivilWar','DLC01','DLC02'];
 ctl.notifications.tick();const hooked=base.ShowNotification;
 for(const status of ['STARTED','COMPLETED'])for(selected=0;selected<12;++selected){
  const args=['Quest '+selected,status,'UIQuest',2,0,0,0,0,''];
  assert.equal(base.ShowNotification(...args),91);assert.deepEqual(calls.at(-1),args);
  assert.equal(animation.Letter_mc.LetterTextInstance.format.font,'Carolingia');
  assert.equal(animation.ShowLetter(),92);ctl.notifications.tick();
  const art=base.__OuroborosNoticeEmblems;
  assert.equal(art.art.stoppedFrame,categories[selected]);assert.equal(art._visible,true);
  assert.equal(art.hitTestDisable,true);assert.equal(base.ShowNotification,hooked);
  const copy=art.art.__OuroborosNoticeCopy;assert.equal(copy.NoticeHeading.text,status);assert.equal(copy.QuestName.text,'Quest '+selected);
  assert.equal(copy.NoticeHeading.format.align,'center');assert.equal(copy.QuestName.format.align,'center');
  assert(copy.NoticeHeading._y<copy.QuestName._y);assert.equal(copy.NoticeHeading.format.size,18);assert.equal(copy.QuestName.format.size,21);
  assert.equal(copy.NoticeHeading.format.font,'Ouroboros Reference');assert.equal(copy.QuestName.format.font,'Ouroboros Reference'); // Only the modern notice copy changes; original HUD letters stay Carolingia.
  assert.equal(animation.Letter_mc.LetterTextInstance._visible,false);
  assert.equal(base['letter'+(animation.QuestNameIndex-1)].Letter_mc.LetterTextInstance.format.font,'Carolingia');
  assert.equal(dragon.Letter_mc.LetterTextInstance.format.font,'Dragon_script');
 }
 base._visible=false;ctl.notifications.tick();assert.equal(base.__OuroborosNoticeEmblems._visible,false);
 base._visible=true;base.ShowNotification('Archery','','',0,1);ctl.notifications.tick();
 assert.equal(base.__OuroborosNoticeEmblems._visible,false,'skill notices must not inherit quest emblems');
 assert.equal(calls.length,25);assert.equal(animation.Letter_mc.LetterTextInstance._visible,true,'non-quest notices regain their native text');
 base.ShowNotification('A Quest: A Name','Completed: ','UIQuest',2,0);animation.ShowLetter();ctl.notifications.tick();
 const copy=base.__OuroborosNoticeEmblems.art.__OuroborosNoticeCopy;assert.equal(copy.NoticeHeading.text,'Completed');assert.equal(copy.QuestName.text,'A Quest: A Name','remove only the separator, never punctuation inside a quest name');
});
test('each localized quest status reaches the native notice queue once and keeps vanilla callbacks',()=>{
 const {host,ctl}=setup('hudmenu'),hud=host.createEmptyMovieClip('HUDMovieBaseInstance',1),base=hud.createEmptyMovieClip('QuestUpdateBaseInstance',1);
 const sent=[],calls=[];let paints=0;
 host.__OuroborosQuestType=()=>1;
 host.__OuroborosQuestNotice=(...args)=>{if(args.length===3)sent.push(args);else {assert.equal(args[0],ctl.notifications);paints++;}return true;};
 base.ShowNotification=(...args)=>{calls.push(args);return 7;};
 ctl.notifications.tick();
 for(const status of ['Started','Completed','Failed']){
  const args=['A Quest: A Name',status+': ','UIQuest',2,0];
  assert.equal(base.ShowNotification(...args),7);ctl.notifications.tick();
  assert.deepEqual(calls.at(-1),args);assert.deepEqual(sent.at(-1),[status,'A Quest: A Name','Main']);
 }
 for(const sound of ['UIQuestFailed','UIQuestFail']){
  base.ShowNotification('A Quest: A Name','Échec :',sound,0,1);ctl.notifications.tick();
  assert.deepEqual(sent.at(-1),['Échec','A Quest: A Name','Main']);
 }
 base.ShowNotification('Archery','','UIObjectiveFailed',0,1);ctl.notifications.tick();
 assert.equal(sent.length,5);assert.equal(calls.length,6);assert.equal(paints,7);
});
test('the first menu presentation applies during controller construction',()=>{
 const host=new MovieClip(null,'root',0),fader=host.createEmptyMovieClip('QuestJournalFader',3);
 fader.createEmptyMovieClip('Menu_mc',1);
 new Controller(host.createEmptyMovieClip('__OuroborosThemeDriver',32000));
 assert(fader.__OuroborosPanel&&fader.__OuroborosPanel.__crLoaded);
});
test('row updates preserve native results without requesting a whole-menu rescan',()=>{
 const {host,ctl}=setup(),list=host.createEmptyMovieClip('List_mc',1),row=list.createEmptyMovieClip('Entry0',2);
 row.textField=new TextField(row,'textField','Futura',20);
 let calls=0;list.SetEntry=function(r,data){calls++;r.textField.text=data.text;return calls;};
 ctl.live.wrapPresentation(list,'SetEntry');ctl.needsScan=false;
 for(let i=0;i<100;i++)assert.equal(list.SetEntry(row,{text:'Entry '+i}),i+1);
 assert.equal(ctl.needsScan,false);assert.equal(row.textField.text,'Entry 99');
 list.UpdateList=function(){return 17;};ctl.live.wrapPresentation(list,'UpdateList');
 assert.equal(list.UpdateList(),17);assert.equal(ctl.needsScan,true);
});
test('per-movie timing diagnostics stop after eight reports',()=>{
 const host=new MovieClip(null,'root',0),messages=[];host.__OuroborosThemeDiagnostic=s=>messages.push(s);
 const ctl=new Controller(host.createEmptyMovieClip('__OuroborosThemeDriver',32000));
 for(let i=0;i<1000;i++)ctl.tick();
 assert.equal(messages.filter(s=>s.startsWith('tick=')).length,8);
});
function nativeCallback(node,name,original){assert.equal(node[name].__crSoundOriginal||node[name],original)}
// The controller paints during construction; select the source movie before that first tick.
function setup(movie='quest_journal.swf'){const host=new MovieClip(null,'root',0);host._url=movie;const driver=host.createEmptyMovieClip('__OuroborosThemeDriver',32000);return {host,ctl:new Controller(driver)}}
test('spine scrollbar artwork follows moving controls without taking native input',()=>{
 const {host,ctl}=setup(),bar=host.createEmptyMovieClip('scrollbar',2);
 for(const name of ['thumb','track']) {
  const node=bar.createEmptyMovieClip(name,bar.getNextHighestDepth());
  node.bounds={xMin:0,xMax:18,yMin:0,yMax:name==='track'?260:name==='thumb'?64:22};
  const click=node.onPress=()=>name;const original={...node.bounds};node._alpha=71;
  ctl.journalChrome(node,name.toLowerCase());
  const skin=bar.__OuroborosOrnaments['__OuroborosArt'+name];
  assert(skin.__crLoaded);assert.equal(skin._alpha,71);assert.equal(node._alpha,0);
  nativeCallback(node,'onPress',click);assert.deepEqual(node.bounds,original);
  const initialY=skin._y;node._y=43;node._visible=false;ctl.live.refreshArt();
  assert.equal(skin._y-initialY,43);assert.equal(skin._visible,false);assert.equal(skin.hitTestDisable,true);
  if(name==='track'||name==='thumb'){
   const first=skin.segment0;assert(first);assert.equal(first.art._xscale,first.art._yscale);
   const count=skin.__crSpineCount,scale=first.art._yscale;
   node.bounds.yMax=37;node._visible=true;ctl.live.refreshArt();
   assert.equal(first.art._yscale,scale,'changing scrollbar length must not stretch its carving');
   assert(skin.__crSpineCount<count);assert.equal(skin['segment'+(count-1)]._visible,false);
   assert.equal(node.onPress.__crSoundOriginal||node.onPress,click);
  }
 }
});
test('all twelve quest types retain the active native ornament and quest handler',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',2),art=page.createEmptyMovieClip('questTitleEndpieces',3);
 const handler=page.onQuestHighlight=()=>true;art._alpha=76;page.TitleList={selectedEntry:{type:0}};
 for(let t=0;t<12;t++){page.TitleList.selectedEntry.type=t;art._currentframe=t%11+1;ctl.questEmblems(art);
  assert.equal(art._currentframe,t%11+1);assert.equal(art._alpha,76);assert.equal(art._visible,true);
  assert.equal(page.__OuroborosQuestEmblemsquestTitleEndpieces,undefined);assert.equal(page.onQuestHighlight,handler);}
});
test('non-enumerable quest endpieces and title fields retain native metrics and white lettering',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',2),art=page.createEmptyMovieClip('questTitleEndpieces',3);
 page.TitleList={selectedEntry:{type:11}};Object.defineProperty(page,'questTitleEndpieces',{enumerable:false});
 page.QuestTitleText=new TextField(page,'QuestTitleText','Futura',28);Object.defineProperty(page,'QuestTitleText',{enumerable:false});
 for(let i=0;i<6;i++)ctl.tick();
 assert.equal(page.__OuroborosQuestEmblemsquestTitleEndpieces,undefined);
 assert.equal(page.QuestTitleText.format.font,'Ouroboros Reference');assert.equal(page.QuestTitleText.format.size,26);
 assert.equal(page.QuestTitleText.format.color,0xFFFFFF);assert.equal(art._alpha,100);
});
test('unavailable art and unknown custom quest types retain their own visibility',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',2),art=page.createEmptyMovieClip('questTitleEndpieces',3);
 page.TitleList={selectedEntry:{type:99}};art._alpha=84;art._visible=false;
 failLoads=true;try{ctl.questEmblems(art);}finally{failLoads=false;}
 assert.equal(art._alpha,84);assert.equal(art._visible,false);assert.equal(page.__OuroborosQuestEmblemsquestTitleEndpieces,undefined);
});
test('native emblem timeline owns all eleven frames before the quest data arrives',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',2),art=page.createEmptyMovieClip('questTitleEndpieces',3);
 art._totalframes=11;for(let i=1;i<=11;i++){art._currentframe=i;ctl.questEmblems(art);assert.equal(art._currentframe,i);assert.equal(art._alpha,100);}
});
test('journal keeps the ornament, text and input at their native depths',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',2);
 const floor=page.createEmptyMovieClip('Background',1),art=page.createEmptyMovieClip('questTitleEndpieces',3);
 const detail=page.createEmptyMovieClip('NativeDecoration',6),handler=page.onQuestHighlight=()=>true;
 ctl.questEmblems(art);assert.deepEqual([floor.getDepth(),art.getDepth(),detail.getDepth()],[1,3,6]);
 assert.equal(page.onQuestHighlight,handler);art._visible=false;art._alpha=34;ctl.questEmblems(art);
 assert.equal(art._alpha,34);assert.equal(art._visible,false);
});
test('native title/body metrics remain stable across refreshes; white ink and symbol fonts survive',()=>{
 const {host,ctl}=setup();const field=host.QuestTitleText=new TextField(host,'QuestTitleText','Futura Condensed',36);
 field.format.bold=true;field.format.letterSpacing=1.5;
 const symbols=host.symbols=new TextField(host,'symbols','$SkyrimSymbolsFont',26);
 const controller=host.controller=new TextField(host,'controller','$ControllerButtons',18);
 for(let i=0;i<30;i++)ctl.tick();assert.equal(field.format.font,'Ouroboros Reference');assert.equal(field.format.size,26);
 field.format.color=0x554444;for(let i=0;i<30;i++)ctl.tick();assert.equal(field.format.size,26);assert.equal(field.format.color,0xFFFFFF);
 assert.equal(field.format.bold,false);assert.equal(field.format.letterSpacing,0);
 assert.equal(symbols.format.font,'$SkyrimSymbolsFont');assert.equal(symbols.format.size,26);
 assert.equal(controller.format.font,'$ControllerButtons');assert.equal(controller.format.size,18);
 host.dynamic=new TextField(host,'dynamic','Futura',20);ctl.needsScan=true;for(let i=0;i<6;i++)ctl.tick();assert.equal(host.dynamic.format.size,18);
 assert(field.format.size>host.dynamic.format.size);
 // The game can change a live row's own metrics after it is created.
 host.dynamic.format.size=18;ctl.font(host.dynamic,16);assert.equal(host.dynamic.format.size,18);
});

test('journal/MCM skins respect shifted parent coordinates and stay outside content depth',()=>{
 const {host,ctl}=setup();const f=host.createEmptyMovieClip('QuestJournalFader',3);f._x=1280;f._y=720;
 const content=f.createEmptyMovieClip('Menu_mc',-16383);for(let i=0;i<9;i++)ctl.tick();
 assert(f.__OuroborosPanel.getDepth()<content.getDepth());assert(f.__OuroborosEdging.getDepth()>content.getDepth());
 assert.equal(f.__OuroborosPanel._x,-1256);assert.equal(f.__OuroborosPanel._y,-692);
 assert.equal(f.__OuroborosPanel.art._xscale,100);assert.equal(f.__OuroborosEdging.art._yscale,(680-28)/664*100);
 assert.equal(f.__OuroborosPanel.__crBox.h,652);
 assert.equal(content._xscale,100);assert.equal(content._yscale,100);
});
test('meter follows the real percent in both directions and retains native parent visibility',()=>{
 const {host,ctl}=setup('hudmenu.swf');
 const source=host.createEmptyMovieClip('LevelProgressBar',1);source._x=12;source._y=34;
 const model=host.LevelMeter_mc={meterMovieClip:source,CurrentPercent:62};
 for(let i=0;i<6;i++)ctl.tick();const h=source.__crMeter;assert.equal(source._alpha,0);assert.equal(meterPercent(h),62);
 model.CurrentPercent=27;ctl.tick();assert.equal(meterPercent(h),27);
 source._visible=false;ctl.tick();assert.equal(h._visible,false);
 model.CurrentPercent=0;ctl.tick();assert.equal(meterPercent(h),0);
 model.CurrentPercent=100;ctl.tick();assert.equal(meterPercent(h),100);
});
test('missing skin leaves the original meter visible',()=>{
 failLoads=true;try{const {host,ctl}=setup();const s=host.createEmptyMovieClip('LevelProgressBar',1);host.LevelMeter_mc={meterMovieClip:s,CurrentPercent:50};for(let i=0;i<9;i++)ctl.tick();assert.equal(s._alpha,100)}finally{failLoads=false}
});
test('subtitle enforcement only runs while the native dialogue bridge owns the line',()=>{
 const {host,ctl}=setup();const d=host.createEmptyMovieClip('DialogueMenu_mc',1);d.SubtitleText=new TextField(d,'SubtitleText','Futura',24);
 ctl.tick();assert.equal(d.SubtitleText._alpha,100);host.__OuroborosDialogueSubtitlesHidden=true;ctl.tick();assert.equal(d.SubtitleText._alpha,0);
 host.__OuroborosDialogueSubtitlesHidden=false;ctl.tick();assert.equal(d.SubtitleText._alpha,100);
});

function dialogueSetup(){
 const {host,ctl}=setup('dialoguemenu.swf');
 const menu=host.createEmptyMovieClip('DialogueMenu_mc',1);menu._x=1280;menu._y=720;
 const holder=menu.createEmptyMovieClip('TopicListHolder',2);holder._x=-470;holder._y=-300;
 const list=holder.createEmptyMovieClip('List_mc',-16381);list._x=28;list._y=15;list.maxEntries=8;list.selectedIndex=0;
 list.entryList=[{text:'Ask about the city',topicIsNew:true},{text:'Who is in charge?',topicIsNew:false},{text:'What dangers are on the roads?',enabled:false}];
 for(let i=0;i<8;i++){
  const e=list.createEmptyMovieClip('Entry'+i,i+1);e._y=i*28;e._visible=i<3;if(i<3)e.itemIndex=i;
  e.textField=new TextField(e,'textField','Futura',26);e.textField._height=i===2?48:24;
  e.onPress=()=>++list.clicks;
 }
 list.clicks=0;list.handleInput=()=>true;
 list.UpdateList=function(){this.layouts=(this.layouts||0)+1};
 holder.ListPanel=holder.createEmptyMovieClip('ListPanel',-16383);
 holder.PanelCopy_mc=holder.createEmptyMovieClip('PanelCopy_mc',-16382);
 const copy=holder.createEmptyMovieClip('TextCopy_mc',10);copy._visible=false;copy.textField=new TextField(copy,'textField','Futura',26);
 const indicators=holder.createEmptyMovieClip('ScrollIndicators',11);indicators._visible=false;
 const exit=menu.createEmptyMovieClip('ExitButton',3);exit._x=-100;exit._y=-40;exit.bounds={xMin:-30,yMin:0,xMax:45,yMax:20};exit.textField=new TextField(exit,'textField','Futura',22);exit.onPress=()=>{exit.exited=true};
 menu.SubtitleText=new TextField(menu,'SubtitleText','Futura',26);menu.SpeakerName=new TextField(menu,'SpeakerName','Futura',26);
 return {host,ctl,menu,holder,list,copy,exit};
}
test('dialogue choices follow live selection, visited/disabled states and multiline rows without replacing input',()=>{
 const {ctl,holder,list}=dialogueSetup();const press=list.Entry0.onPress,input=list.handleInput;
 ctl.tick();const skin=holder.__OuroborosChoices,selected=skin.__OuroborosSelection;
 assert(skin.getDepth()<list.getDepth());assert.equal(skin._x,10);assert.equal(skin._y,3);
 assert.equal(skin.__crBox.w,336);assert.equal(skin.__crBox.h,160);
 assert.equal(holder.ListPanel._alpha,0);assert.equal(holder.PanelCopy_mc._alpha,0);
 assert.equal(list.Entry0.textField.format.font,'Ouroboros Reference');assert.equal(list.Entry0.textField.format.size,18);
 assert.equal(list.Entry0.textField.textColor,0xFFFFFF);assert.equal(list.Entry1.textField.textColor,0xFFFFFF);assert.equal(list.Entry2.textField.textColor,0xFFFFFF);
 const firstY=selected._y;list.selectedIndex=2;ctl.tick();assert.equal(selected._y,firstY+56);assert.equal(selected.__crBox.h,52);
 list.Entry0._visible=false;list.Entry1._y=-60;ctl.tick();assert.equal(skin._y,3);
 list._alpha=25;ctl.tick();assert.equal(skin._alpha,100);assert.equal(list._alpha,25);
 nativeCallback(list.Entry0,'onPress',press);assert.equal(list.handleInput,input);press();assert.equal(list.clicks,1);
 assert.equal(list.layouts,1);assert.equal(skin.enabled,false);assert.equal(skin.tabEnabled,false);
});
test('clicked-topic copy is themed through transitions; empty topic lists leave no floating panel',()=>{
 const {ctl,holder,list,copy}=dialogueSetup();ctl.tick();
 for(let i=0;i<8;i++)list['Entry'+i]._visible=false;
 copy._visible=true;copy._y=90;copy._alpha=65;ctl.tick();
 assert.equal(copy.textField.format.font,'Ouroboros Reference');assert.equal(copy.textField.format.size,18);
 assert.equal(holder.__OuroborosChoices._alpha,100);assert.equal(holder.__OuroborosChoices.__OuroborosSelection._y,10);
 copy._visible=false;ctl.tick();assert.equal(holder.__OuroborosChoices._visible,false);
});
test('dialogue scroll arrows are hidden while native topic navigation remains intact',()=>{
 const {ctl,holder,list}=dialogueSetup(),input=list.handleInput,press=list.Entry0.onPress;
 holder.ScrollIndicators._visible=true;holder.ScrollIndicators._alpha=100;
 ctl.tick();assert.equal(holder.ScrollIndicators._alpha,0);
 holder.ScrollIndicators._alpha=100;list.selectedIndex=2;ctl.tick();
 assert.equal(holder.ScrollIndicators._alpha,0);assert.equal(list.handleInput,input);
 nativeCallback(list.Entry0,'onPress',press);list.Entry0.onPress();assert.equal(list.clicks,1);
 assert(holder.__OuroborosChoices.__OuroborosSelection._visible);
 for(let i=0;i<8;i++)list['Entry'+i]._visible=false;
 holder.ScrollIndicators._alpha=100;ctl.tick();assert.equal(holder.ScrollIndicators._alpha,0);
});
test('font reflow waits for a scrolling animation to finish',()=>{
 const {ctl,list}=dialogueSetup();list.listAnimating=true;ctl.tick();assert.equal(list.layouts,undefined);
 list.listAnimating=false;ctl.tick();assert.equal(list.layouts,1);ctl.tick();assert.equal(list.layouts,1);
});
test('dialogue prompts are centred below the choices with native hit geometry and callbacks intact',()=>{
 const {ctl,menu,exit}=dialogueSetup();const before={...exit.bounds},press=exit.onPress;
 ctl.tick();const plate=menu.__OuroborosExit,p=menu.__crDialoguePrompts;
 assert.equal(plate._x,p.x+p.w+p.gap);assert.equal(plate._y,p.y);assert.equal(p.h,34);
 const box=exit.getBounds(menu);
 assert.equal((box.xMin+box.xMax)/2,plate._x+p.w/2);assert.equal((box.yMin+box.yMax)/2,p.y+p.h/2);
 assert.equal(exit.textField.format.font,'Ouroboros Reference');assert.equal(exit.textField.format.size,18);
 assert.deepEqual(exit.bounds,before);nativeCallback(exit,'onPress',press);
 const stable=[exit._x,exit._y,plate._x,plate._y];for(let i=0;i<8;i++)ctl.tick();assert.deepEqual([exit._x,exit._y,plate._x,plate._y],stable);
 exit._alpha=50;ctl.tick();assert.equal(plate._alpha,50);
 exit._visible=false;ctl.tick();assert.equal(plate._visible,false);press();assert.equal(exit.exited,true);
});
test('dialogue keyboard prompts are monochrome after changing back from gamepad',()=>{
 const {ctl,menu,exit}=dialogueSetup();
 for(const platform of [0,1,2,0]){
  exit.CurrentPlatform=platform;ctl.tick();
  const key=menu.__OuroborosSelectHint.key;
  assert.equal(key.text,platform===0?'E':'A');
  assert.equal(key.textColor,platform===0?0xFFFFFF:0x64D666);
 }
});
test('a failed dialogue asset load preserves original choice chrome and all labels',()=>{
 failLoads=true;try{const {ctl,holder,list}=dialogueSetup();for(let i=0;i<10;i++)ctl.tick();
  assert.equal(holder.ListPanel._alpha,100);assert.equal(holder.PanelCopy_mc._alpha,100);
  assert.equal(list.Entry0._visible,true);assert.equal(list.Entry0.textField.text,'A topic');
 }finally{failLoads=false}
});
test('native and AS2 subtitle ownership share the same saved alpha and restore between lines',()=>{
 const {host,ctl,menu}=dialogueSetup();const field=menu.SubtitleText,name=menu.SpeakerName;
 field._alpha=72;name._alpha=85;host.__OuroborosDialoguePanelActive=true;ctl.tick();
 assert.equal(field._alpha,72);assert.equal(name._alpha,0);
 // Simulate native bridge running first, then a timeline resetting visibility.
 field.__OuroborosDialogueSavedAlpha=72;field._alpha=0;host.__OuroborosDialogueSubtitlesHidden=true;
 ctl.tick();field._alpha=100;ctl.tick();assert.equal(field._alpha,0);assert.equal(field.__OuroborosDialogueSavedAlpha,72);
 host.__OuroborosDialogueSubtitlesHidden=false;ctl.tick();assert.equal(field._alpha,72);assert.equal(field.__OuroborosDialogueSavedAlpha,undefined);assert.equal(name._alpha,0);
 host.__OuroborosDialoguePanelActive=false;ctl.tick();assert.equal(name._alpha,85);
 // New fields created by a timeline retain their own alpha, not the old field's.
 menu.SubtitleText=new TextField(menu,'SubtitleText','Futura',26);menu.SubtitleText._alpha=60;
 host.__OuroborosDialogueSubtitlesHidden=true;ctl.tick();host.__OuroborosDialogueSubtitlesHidden=false;ctl.tick();assert.equal(menu.SubtitleText._alpha,60);
});

test('journal role works with replacement URLs and non-enumerable System/MCM anchors',()=>{
 const host=new MovieClip(null,'root',0);host._url='Interface/replaced-menu.gfx';host.__OuroborosMenuKind='quest_journal';
 const f=host.createEmptyMovieClip('QuestJournalFader',3),m=f.createEmptyMovieClip('Menu_mc',2);
 const system=m.createEmptyMovieClip('SystemFader',3),page=system.createEmptyMovieClip('Page_mc',2);
 const cat=page.createEmptyMovieClip('CategoryList_mc',4);cat.textField=new TextField(cat,'textField','Futura',38);
 Object.defineProperty(m,'SystemFader',{enumerable:false});Object.defineProperty(cat,'textField',{enumerable:false});
 const config=host.createEmptyMovieClip('ConfigPanelFader',4),panel=config.createEmptyMovieClip('configPanel',2);
 panel.textField=new TextField(panel,'textField','Futura',32);panel.handleInput=()=>true;const input=panel.handleInput;
 const ctl=new Controller(host.createEmptyMovieClip('__OuroborosThemeDriver',32000));
 for(let i=0;i<9;i++)ctl.tick();
 assert.equal(host.__OuroborosThemeReady,44);assert.equal(host.__OuroborosJournalReady,44);
 assert.equal(cat.textField.format.font,'Ouroboros Reference');assert(Math.abs(cat.textField.format.size*page._yscale/100-20)<1e-7);
 assert.equal(panel.textField.format.size,32);assert.equal(panel.handleInput,input);
 assert(f.__OuroborosEdging.__crLoaded);assert(config.__OuroborosEdging.__crLoaded);
});
test('journal background retries an occupied depth and tracks fader transforms',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('QuestJournalFader',3);
 f.createEmptyMovieClip('otherMod',-16384);for(let i=0;i<9;i++)ctl.tick();
 assert.equal(f.__OuroborosPanel,undefined);assert(f.otherMod);delete f.otherMod;
 f._x=100;for(let i=0;i<3;i++)ctl.tick();assert(f.__OuroborosPanel.__crLoaded);assert.equal(f.__OuroborosPanel._x,-76);
});
test('pause chrome changes colour/stroke while retaining shapes and all interactive content',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('QuestJournalFader',3);
 const line=f.createEmptyMovieClip('SystemDivider',2),label=f.createEmptyMovieClip('Background',3);
 label.textField=new TextField(label,'textField','Futura',30);label.onPress=()=>true;
 for(let i=0;i<12;i++)ctl.tick();assert.equal(line.transform.ga,24);assert.equal(line.filters.length,0);
 assert.equal(line._xscale,100);assert.equal(line._yscale,100);assert.equal(label.transform,undefined);
});

// Fix 07: each menu must choose its own font, including non-UI book families.
test('every ordinary menu and book family uses the custom face',()=>{
 for(const kind of ['hudmenu','quest_journal','inventorymenu','magicmenu','statsmenu','loadingmenu','bookmenu','startmenu','dialoguemenu']) {
  const {host,ctl}=setup(kind);
  const field=new TextField(host,'label','$EverywhereBoldFont',28);field.format.bold=true;field.format.letterSpacing=.8;
  const ouroboros=kind==='startmenu'||kind==='dialoguemenu'||kind==='quest_journal'||kind==='loadingmenu';
  for(let i=0;i<15;i++)ctl.font(field,16);
  assert.equal(field.format.font,kind==='hudmenu'?'Carolingia':'Ouroboros Reference',kind);
  assert.equal(field.format.bold,false,kind);assert.equal(field.format.size,['quest_journal','dialoguemenu','loadingmenu'].includes(kind)?18:kind==='startmenu'?16:28);
  assert.equal(field.format.letterSpacing,0);assert.equal(field.textColor,0xFFFFFF);
 }
 for(const face of ['$SkyrimBooks','$HandwrittenFont','SkyrimBooks_Handwritten_Bold']) {
  const {ctl,host}=setup('bookmenu');const f=new TextField(host,'book',face,24);
  ctl.font(f,18);assert.equal(f.format.font,'Ouroboros Reference');assert.equal(f.format.size,24);
 }
 const {host,ctl}=setup('startmenu');
 const title=new TextField(host,'TitleText','$StartMenuFont',40),body=new TextField(host,'label','$StartMenuFont',24);
 for(let i=0;i<9;i++){ctl.font(title,18);ctl.font(body,18)}
 assert.equal(title.format.font,'Ouroboros Reference');assert.equal(title.format.size,40);
 assert.equal(body.format.size,18);assert(title.format.size>body.format.size);
});

test('fontconfig applies Ironbound to all text aliases and preserves script symbols',()=>{
 const cfg=fs.readFileSync(path.join(__dirname,'../runtime/15-Ouroboros-Menu-Theme/Interface/fontconfig.txt'),'utf8');
 const maps=Object.fromEntries([...cfg.matchAll(/map "([^"\n]+)" = "([^"\n]+)" (Normal|Bold)/g)].map(m=>[m[1],[m[2],m[3]]]));
 for(const alias of ['$ConsoleFont','$StartMenuFont','$DialogueFont','$EverywhereFont','$EverywhereBoldFont','$EverywhereMediumFont','$SkyrimBooks','$HandwrittenFont','$HandwrittenBold'])assert.deepEqual(maps[alias],['Ouroboros Ironbound','Normal']);
 assert.deepEqual(maps.$DragonFont,['Dragon_script','Normal']);assert.deepEqual(maps.$SkyrimSymbolsFont,['SkyrimSymbols','Normal']);
});


test('scrolling dialogue rows cannot move the shell and the selected topic stays inside',()=>{
 const {ctl,holder,list}=dialogueSetup();ctl.tick();
 const initial={x:holder.__OuroborosChoices._x,y:holder.__OuroborosChoices._y};
 for(let turn=0;turn<45;turn++) {
  const shift=(turn%9-4)*70;
  for(let i=0;i<3;i++)list['Entry'+i]._y=shift+i*28;
  list.selectedIndex=turn%3;ctl.tick();
  const panel=holder.__OuroborosChoices,choice=panel.__OuroborosSelection;
  assert.equal(panel._x,initial.x);assert.equal(panel._y,initial.y);
  assert(choice._y>=0);assert(choice._y+choice.__crBox.h<=panel.__crBox.h);
 }
});
test('compact message box keeps button callbacks and applies white ink',()=>{
 const {host,ctl}=setup('messagebox');
 const menu=host.createEmptyMovieClip('MessageMenu',1);
 menu.MessageText=new TextField(menu,'MessageText','$EverywhereFont',30);
 const back=menu.createEmptyMovieClip('Background_mc',2);back.bounds={xMin:-240,xMax:240,yMin:-150,yMax:150};
 const buttons=menu.createEmptyMovieClip('Buttons',3);buttons.onPress=()=>42;
 const handler=buttons.onPress;for(let i=0;i<9;i++)ctl.tick();
 assert.equal(host.__OuroborosOrnaments.__OuroborosMessage.__crBox.w,570);assert.equal(back._alpha,0);
 assert.equal(menu.__OuroborosMessage,undefined,'decoration is outside native measured menu');
 nativeCallback(buttons,'onPress',handler);assert.equal(buttons.onPress(),42);
 assert.equal(menu.MessageText.textColor,0xFFFFFF);
});
test('message loading failure keeps native background readable',()=>{
 failLoads=true;try{const {host,ctl}=setup();const m=host.createEmptyMovieClip('MessageMenu',1);
 m.messageText=new TextField(m,'messageText','Futura',30);m.background=m.createEmptyMovieClip('background',2);m.background.bounds.yMax=200;
 ctl.tick();assert.equal(m.background._alpha,100);assert.equal(m.messageText.textColor,0xFFFFFF);
 }finally{failLoads=false}
});
test('Enter and Tab retain plain native glyphs and key/action spacing without a button plaque',()=>{
 for(const keyName of ['Enter','Tab']) {
  const {host,ctl}=setup(),button=host.createEmptyMovieClip('SelectButton',1);
  button.PCButton='PC_'+keyName;button.CurrentPlatform=0;button.onPress=()=>33;
  const label=button.textField=new TextField(button,'textField','$EverywhereFont',18);
  label._x=5;label._width=80;label.text=keyName==='Enter'?'Yes':'No';label.textWidth=25;label.textHeight=18;
  const key=button.createEmptyMovieClip('ButtonArt',1);key.bounds={xMin:-40,xMax:0,yMin:0,yMax:24};
  const native={...key.bounds};for(let i=0;i<9;i++)ctl.tick();
  assert.equal(button.__OuroborosKeyButtonArt,undefined);assert.equal(key._alpha,100);assert.deepEqual(key.bounds,native);
  assert.equal(label._x,5);assert.equal(label.format.font,'Ouroboros Reference');assert.equal(label.textColor,0xFFFFFF);
  const box=ctl.promptBounds(button);assert.equal(box.x,-40);assert.equal(box.w,74);
   assert.equal(host.__OuroborosOrnaments?.__OuroborosPromptSelectButton,undefined);assert.equal(button.onPress(),33);
  button.CurrentPlatform=1;for(let i=0;i<3;i++)ctl.tick();assert.equal(key._alpha,100);
  assert.equal(button.__OuroborosKeyButtonArt,undefined);
 }
});

test('Journal Save rows and rails use the slim movies while ordinary Journal rows keep their own art',()=>{
 const {ctl,host}=setup('quest_journal.swf');
 const list=host.createEmptyMovieClip('SaveLoadListHolder',4),bar=list.createEmptyMovieClip('scrollbar',1);
 const row=list.createEmptyMovieClip('selected',2);row.bounds={xMin:0,yMin:0,xMax:500,yMax:36};
 const skin=ctl.ornament(row,'selection_plate',324,32);
 assert.equal(skin.__crLoader.url,'Ouroboros/save_focus_r55.swf');
 for(const name of ['thumb','track']){
  const part=bar.createEmptyMovieClip(name,bar.getNextHighestDepth());part.bounds={xMin:0,yMin:0,xMax:18,yMax:200};part.onPress=()=>44;
  const skin=ctl.ornament(part,'scroll_'+name,name==='thumb'?18:12,name==='thumb'?25.05:16.7);
  assert.equal(skin.segment0.__crLoader.url,'Ouroboros/save_'+name+'_r55.swf');assert.equal(part.onPress(),44);
 }
 const h=list.createEmptyMovieClip('horizontalScrollbar',3),track=h.createEmptyMovieClip('track',1);
 track.bounds={xMin:0,yMin:0,xMax:320,yMax:8};
 assert.equal(ctl.ornament(track,'scroll_track',12,16.7).segment0.__crLoader.url,'Ouroboros/save_blank_r55.swf');
 const quest=host.createEmptyMovieClip('QuestList',8),selected=quest.createEmptyMovieClip('selected',1);
 assert.equal(ctl.ornament(selected,'selection_plate',324,32).__crLoader.url,'Ouroboros/pause_selection_r46.swf');
});
test('scrollbar controls and selectors retain handlers and geometry; masks are untouched',()=>{
 const {host,ctl}=setup('startmenu');
 const list=host.createEmptyMovieClip('SaveLoadListHolder',2),bar=list.createEmptyMovieClip('scrollbar',2);
 for(const n of ['thumb','track','upArrow','downArrow']){const c=bar.createEmptyMovieClip(n,3);c.onPress=()=>n;c._y=14;}
 const selector=list.createEmptyMovieClip('SelectionIndicator',3),mask=list.createEmptyMovieClip('SelectionMask',4);
 for(let i=0;i<9;i++)ctl.tick();
 for(const n of ['thumb','track','upArrow','downArrow']){assert.equal(bar[n].onPress(),n);assert.equal(bar[n]._y,14);if(n.endsWith('Arrow')){assert.equal(bar[n]._alpha,0);assert.equal(bar.__OuroborosOrnaments['__OuroborosArt'+n],undefined);}else assert.equal(bar[n].transform.ga,24);}
 assert.equal(selector.transform.rb,0);assert.equal(mask.transform,undefined);
});
test('generic background names are not blackened or resurrected outside journal surface replacement',()=>{
 for(const kind of ['loadingmenu','messagebox','startmenu']) {
  const {host,ctl}=setup(kind);
  const background=host.createEmptyMovieClip('Background',1);background._alpha=0;
  background.transform={ra:100,ga:100,ba:100,rb:0,gb:0,bb:0,aa:0,ab:0};background.filters=['native'];
  for(let i=0;i<12;i++)ctl.tick();
  assert.equal(background._alpha,0,kind);assert.equal(background.transform.ra,100,kind);
  assert.deepEqual(background.filters,['native']);assert.equal(host.__OuroborosOrnaments,undefined);
 }
});

test('pause tabs and quest body retain stable semantic sizes and white ink',()=>{
 const {host,ctl}=setup();for(const n of ['QuestsTab','StatsTab','SystemTab']){const t=host.createEmptyMovieClip(n,10);t.textField=new TextField(t,'textField','Futura',28)}
 const body=host.body=new TextField(host,'body','Futura',22);for(let i=0;i<8;i++)ctl.tick();
 for(const n of ['QuestsTab','StatsTab','SystemTab']){assert.equal(host[n].textField.format.font,'Ouroboros Reference');assert.equal(host[n].textField.format.size,18);assert.equal(host[n].textField.textColor,0xFFFFFF)}
 assert.equal(body.format.font,'Ouroboros Reference');assert.equal(body.format.size,18);assert.equal(body.textColor,0xFFFFFF);
});

test('multiple ornaments share a safe backdrop, preserve hit targets and follow moving thumbs',()=>{
 const {host,ctl}=setup(),parent=host.createEmptyMovieClip('scrollbar',3);
 const a=parent.createEmptyMovieClip('thumb',4),b=parent.createEmptyMovieClip('track',5);a.onPress=()=>7;
 for(let i=0;i<9;i++)ctl.tick();const layer=parent.__OuroborosOrnaments;
 assert(layer.__OuroborosArtthumb.__crLoaded&&layer.__OuroborosArttrack.__crLoaded);assert.equal(a._alpha,0);
 a._y=99;a._visible=false;for(let i=0;i<3;i++)ctl.tick();assert.equal(layer.__OuroborosArtthumb._y,99);assert.equal(layer.__OuroborosArtthumb._visible,false);assert.equal(a.onPress(),7);
});
test('missing ornament or occupied safe depths retain native chrome and key glyphs',()=>{
 failLoads=true;try{const {host,ctl}=setup();const line=host.createEmptyMovieClip('Divider',1);ctl.tick();assert.equal(line._alpha,100);
 const b=host.createEmptyMovieClip('Button',2);b.PCButton='PC_Tab';b.CurrentPlatform=0;const k=b.createEmptyMovieClip('ButtonArt',1);for(let i=0;i<6;i++)ctl.tick();assert.equal(k._alpha,100);
 }finally{failLoads=false}
 const {host,ctl}=setup();for(let d=-16384;d<=-16382;d++)host.createEmptyMovieClip('occupied'+d,d);const s=host.createEmptyMovieClip('selectIndicator',3);ctl.tick();assert.equal(s._alpha,100);
});
test('SkyUI MappedButton preserves remapped native glyphs, action text metrics and callbacks',()=>{
 const {host,ctl}=setup(),button=host.createEmptyMovieClip('mappedButton',1);
 button._platform=0;button._keyCodes=[28];button.textField=new TextField(button,'textField','Futura',22);
 const key=button.createEmptyMovieClip('buttonArt0',2);key.bounds={xMin:0,xMax:38,yMin:0,yMax:22};button.buttonArt=[key];button.onPress=()=>82;
 for(let i=0;i<9;i++)ctl.tick();assert.equal(button.__OuroborosKeybuttonArt0,undefined);assert.equal(key._alpha,100);
 assert.equal(button.textField.format.font,'Ouroboros Reference');assert.equal(button.textField.format.size,18);assert.equal(button.onPress(),82);
 button._keyCodes=[19];for(let i=0;i<3;i++)ctl.tick();assert.equal(key._alpha,100);assert.equal(button.__OuroborosKeybuttonArt0,undefined);
 button._platform=1;button._keyCodes=[15];for(let i=0;i<3;i++)ctl.tick();assert.equal(key._alpha,100);
});

test('engraved journal fills align in host space, clip inside the perimeter, and follow MCM fades',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('ConfigPanelFader',3);
 f._x=80;f._y=30;f._xscale=125;f._yscale=125;
 const panel=f.createEmptyMovieClip('optionsPanel',2);panel._x=10;panel._y=20;
 const bg=panel.createEmptyMovieClip('background',2);bg.bounds={xMin:-200,yMin:-200,xMax:900,yMax:700};bg._alpha=70;
 panel.handleInput=()=>52;const handler=panel.handleInput;
 const inputMask=bg.mask={native:true};for(let i=0;i<9;i++)ctl.tick();
 const surface=panel.__OuroborosOrnaments.__OuroborosSurfacebackground;
 assert(surface.surface.__crLoaded);assert.equal(bg._alpha,0);assert.equal(surface._alpha,70);
 const top={x:surface.surface._x,y:surface.surface._y};panel.localToGlobal(top);host.globalToLocal(top);
 assert.equal(top.x,51);assert.equal(top.y,36);
 const corners=surface.mask.commands.filter(x=>x[0]==='move'||x[0]==='to');
 for(const c of corners){const p={x:c[1],y:c[2]};panel.localToGlobal(p);host.globalToLocal(p);assert(p.x>=51-1e-6&&p.x<=1229+1e-6&&p.y>=36-1e-6&&p.y<=684+1e-6,JSON.stringify(p));}
 assert.equal(bg.mask,inputMask);assert.equal(panel.handleInput,handler);assert.equal(panel.handleInput(),52);
 bg._visible=false;bg._alpha=45;for(let i=0;i<3;i++)ctl.tick();assert.equal(surface._visible,false);assert.equal(surface._alpha,45);
 f._x=100;for(let i=0;i<3;i++)ctl.tick();const shifted={x:surface.surface._x,y:surface.surface._y};panel.localToGlobal(shifted);host.globalToLocal(shifted);assert.equal(shifted.x,51);
});
test('medium content wells get Ouroboros frames without moving text or controls',()=>{
 const {host,ctl}=setup(),p=host.createEmptyMovieClip('SettingsPanel',1);p._x=400;p._y=150;
 const bg=p.createEmptyMovieClip('Background',1);bg.bounds={xMin:0,yMin:0,xMax:700,yMax:400};
 p.label=new TextField(p,'label','Futura',24);p.label._x=30;p.label._y=20;
 for(let i=0;i<9;i++)ctl.tick();const surface=p.__OuroborosOrnaments.__OuroborosSurfaceBackground;
 assert(surface.well.__crLoaded);assert.equal(surface.well.__crBox.w,700);assert.equal(surface.well.__crBox.h,400);
 assert.equal(p.label._x,30);assert.equal(p.label._y,20);assert.equal(p.label.format.font,'Ouroboros Reference');assert.equal(p.label.format.size,18);
});

test('Fix 16 uses one translucent journal backing while keeping subpanel frames opaque',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('QuestJournalFader',3);
 const menu=f.createEmptyMovieClip('Menu_mc',1);
 const p=menu.createEmptyMovieClip('SettingsPanel',1);p._x=400;p._y=150;
 const bg=p.createEmptyMovieClip('Background',1);bg.bounds={xMin:0,yMin:0,xMax:700,yMax:400};
 for(let i=0;i<9;i++)ctl.tick();
 const holder=p.__OuroborosOrnaments.__OuroborosSurfaceBackground;
 assert(f.__OuroborosPanel.__crLoaded);assert.equal(holder.__crSharedBackground,true);
 assert.equal(holder.surface._visible,false);assert.equal(holder.well._visible,true);
 assert.equal(holder.well._alpha,100);assert.equal(bg._alpha,0);
 assert.equal(host.__OuroborosPanel,undefined);
});

test('Fix 16 joins journal and Save dividers to their own frames without moving their source',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('QuestJournalFader',3);
 const header=f.createEmptyMovieClip('HeaderLine',2);header.bounds={xMin:70,yMin:112,xMax:1190,yMax:130};
 const p=f.createEmptyMovieClip('SaveLoadPanel_mc',3);p._x=400;p._y=150;
 const bg=p.createEmptyMovieClip('Background',1);bg.bounds={xMin:0,yMin:0,xMax:740,yMax:440};
 const title=p.createEmptyMovieClip('Divider',2);title.bounds={xMin:34,yMin:55,xMax:706,yMax:73};
 const original={...title.bounds};title.onPress=()=>19;
 for(let i=0;i<9;i++)ctl.tick();
 const wide=f.__OuroborosOrnaments.__OuroborosArtHeaderLine;
 assert.equal(wide.__crBox.x,35);assert.equal(wide.__crBox.w,1210);assert.equal(wide.__crBox.y,112);
 const local=p.__OuroborosOrnaments.__OuroborosArtDivider;
 assert(local.__crBox.x>5 && local.__crBox.x<8);assert(local.__crBox.w>720 && local.__crBox.w<733);
 assert.equal(local.__crBox.y,55);assert(local.__crLoaded);
 assert.deepEqual(title.bounds,original);assert.equal(title.onPress(),19);
 assert.equal(local.centre.__crBox.w,30);assert.equal(local.centre.__crBox.h,16);
});

test('resizing a tiled journal rail keeps its centre above new tiles without accumulating depths',()=>{
 const {host,ctl}=setup(),layer=ctl.ornamentLayer(host);
 const box=w=>({x:50,y:160,w,h:18,nativeW:96,nativeH:18});
 const rail=ctl.tiledRail(layer,'rail',box(192)),centre=rail.centre;
 ctl.tiledRail(layer,'rail',box(576));
 for(let i=0;i<6;i++)assert(rail['tile'+i].getDepth()<centre.getDepth());
 const depth=centre.getDepth(),next=rail.getNextHighestDepth();
 for(let i=0;i<30;i++)ctl.tiledRail(layer,'rail',box(576));
 assert.equal(centre.getDepth(),depth);assert.equal(rail.getNextHighestDepth(),next);
 ctl.tiledRail(layer,'rail',box(192));
 assert.equal(rail.tile2._visible,false);assert.equal(centre.__crBox.x,81);
});

test('journal rails can cross the tile threshold in either direction and retire the old strip',()=>{
 const {host,ctl}=setup(),line=host.createEmptyMovieClip('Divider',2);
 line.bounds={xMin:100,yMin:210,xMax:270,yMax:228};line._alpha=74;line.onPress=()=>61;
 const rail=ctl.ornament(line,'ornate_rail_h',400,20);
 assert(rail.__crLoaded);assert.equal(rail.art._visible,true);
 line.bounds.xMax=500;assert.equal(ctl.ornament(line,'ornate_rail_h',400,20),rail);
 assert.equal(rail.__crTiled,true);assert.equal(rail.art._visible,false);assert(rail.centre.__crLoaded);
 line.bounds.xMax=270;assert.equal(ctl.ornament(line,'ornate_rail_h',400,20),rail);
 assert.equal(rail.__crBox.w,170);assert.equal(rail.__crTileCount,2);
 assert.equal(rail.art._visible,false);assert.equal(rail._alpha,74);assert.equal(line._alpha,0);
 assert.equal(line.bounds.xMin,100);assert.equal(line.onPress(),61);
});

test('a failed rail conversion restores the native line until the complete tile skin exists',()=>{
 const {host,ctl}=setup(),line=host.createEmptyMovieClip('Divider',2);
 line.bounds={xMin:100,yMin:210,xMax:270,yMax:228};line._alpha=74;
 const rail=ctl.ornament(line,'ornate_rail_h',400,20);assert.equal(line._alpha,0);
 line.bounds.xMax=500;failLoads=true;
 try {
  ctl.ornament(line,'ornate_rail_h',400,20);
  assert.equal(rail.__crLoaded,false);assert.equal(rail._visible,false);
  assert.equal(rail.art._visible,false);assert.equal(line._alpha,74);
 } finally {failLoads=false;}
});

test('Fix 16 retires a root fallback backdrop when the native journal fader appears',()=>{
 const {host,ctl}=setup();for(let i=0;i<9;i++)ctl.tick();assert(host.__OuroborosPanel.__crLoaded);
 const f=host.createEmptyMovieClip('QuestJournalFader',3);for(let i=0;i<3;i++)ctl.tick();
 assert.equal(host.__OuroborosPanel._visible,false);assert(f.__OuroborosPanel.__crLoaded);
});

test('a hidden root backdrop cannot suppress the native fill while a new fader skin fails',()=>{
 const {host,ctl}=setup();for(let i=0;i<9;i++)ctl.tick();assert(host.__OuroborosPanel.__crLoaded);
 const f=host.createEmptyMovieClip('QuestJournalFader',3),bg=f.createEmptyMovieClip('Background',2);
 bg.bounds={xMin:100,yMin:150,xMax:800,yMax:550};bg._alpha=68;
 failLoads=true;
 try {
  for(let i=0;i<3;i++)ctl.tick();
  assert.equal(host.__OuroborosPanel._visible,false);assert(f.__OuroborosPanel.__crFailed);
  assert.equal(ctl.journalBackdrop(f),undefined);
  assert.equal(f.__OuroborosOrnaments.__OuroborosSurfaceBackground.__crSharedBackground,false);
  assert.equal(bg._alpha,68);
 } finally {failLoads=false;}
});

test('losing a shared backing restores native alpha when the local backing is unavailable',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('ConfigPanelFader',3);
 f.createEmptyMovieClip('configPanel',1);
 for(let i=0;i<9;i++)ctl.tick();assert(f.__OuroborosPanel.__crLoaded);
 const bg=f.createEmptyMovieClip('Background',2);
 bg.bounds={xMin:100,yMin:150,xMax:800,yMax:550};bg._alpha=68;
 failLoads=true;
 try {
  ctl.journalBackground(bg);assert.equal(bg._alpha,0);
  f.__OuroborosPanel.__crLoaded=false;ctl.journalBackground(bg);
  assert.equal(bg._alpha,68);
 } finally {failLoads=false;}
});
test('failed or blocked journal texture retains native fill; text-bearing backgrounds are never hidden',()=>{
 failLoads=true;try{const {host,ctl}=setup();const b=host.createEmptyMovieClip('Background',2);b.bounds.yMax=500;for(let i=0;i<9;i++)ctl.tick();assert.equal(b._alpha,100);}finally{failLoads=false}
 const {host,ctl}=setup(),p=host.createEmptyMovieClip('optionsPanel',3);
 for(let d=-16384;d<=-16382;d++)p.createEmptyMovieClip('occupied'+d,d);
 const b=p.createEmptyMovieClip('Background',2);b.bounds.yMax=500;for(let i=0;i<9;i++)ctl.tick();assert.equal(b._alpha,100);
 const label=p.createEmptyMovieClip('PanelRect',5);label.bounds.yMax=300;label.textField=new TextField(label,'textField','Futura',24);label.onPress=()=>9;
 for(let i=0;i<3;i++)ctl.tick();assert.equal(label._alpha,100);assert.equal(label.onPress(),9);
});

// Fix 15: exercise actual platform switches, remaps, glyph recreation and input.
test('native controller glyphs keep physical button colours, live opacity, bounds and handlers across platform changes',()=>{
 for(const [face,rgb] of [['A',0x64D666],['B',0xEE5056],['X',0x56A4F4],['Y',0xC9C9C9]]) {
  const {host,ctl}=setup(),b=host.createEmptyMovieClip('SelectButton',1);
  b.PCButton='PC_Tab';b.XBoxButton='360_'+face;b.CurrentPlatform=1;
  b.textField=new TextField(b,'textField','Futura',22);b.onPress=()=>face;
  const key=b.createEmptyMovieClip('ButtonArt',2);key.bounds={xMin:-36,xMax:0,yMin:0,yMax:24};key._alpha=65;
  const initial={...new Color(key).getTransform()},bounds={...key.bounds};
  for(let i=0;i<9;i++)ctl.tick();
  assert.equal(key.transform.ra,((rgb>>16)&255)*100/255);assert.equal(key.transform.ga,((rgb>>8)&255)*100/255);
  assert.equal(key._alpha,65);assert.deepEqual(key.bounds,bounds);assert.equal(b.onPress(),face);
  assert.equal(b.__OuroborosKeyButtonArt,undefined);assert.equal(b.textField.textColor,0xFFFFFF);
  key._alpha=23;for(let i=0;i<3;i++)ctl.tick();assert.equal(key._alpha,23);
  b.CurrentPlatform=0;for(let i=0;i<3;i++)ctl.tick();
  assert.deepEqual(key.transform,{...initial,aa:23});assert.equal(key._alpha,23);
  b.CurrentPlatform=1;const recreated=b.createEmptyMovieClip('ButtonArt',2);recreated.bounds=bounds;
  for(let i=0;i<3;i++)ctl.tick();assert.equal(recreated._alpha,100);assert.equal(recreated.transform.ba,(rgb&255)*100/255);
  assert.equal(b.__OuroborosKeyButtonArt,undefined);
 }
});

test('mapped multi-button prompts tint the live remapped codes and restore native non-face glyphs',()=>{
 const {host,ctl}=setup(),b=host.createEmptyMovieClip('mappedButton',1);b._platform=1;b._keyCodes=[280,278];
 b.buttonArt=[b.createEmptyMovieClip('buttonArt0',2),b.createEmptyMovieClip('buttonArt1',3)];
 for(const k of b.buttonArt)k.bounds={xMin:0,xMax:28,yMin:0,yMax:22};
 const handler=b.handleInput=()=>87;
 for(let i=0;i<6;i++)ctl.tick();assert.equal(b.buttonArt[0].transform,undefined);
 assert.equal(b.buttonArt[1].transform.ba,244*100/255);
 b._keyCodes[1]=277;for(let i=0;i<3;i++)ctl.tick();assert.equal(b.buttonArt[1].transform.ra,238*100/255);
 b._keyCodes[1]=275;for(let i=0;i<3;i++)ctl.tick();assert.equal(b.buttonArt[1].transform.ra,100);
 b._platform=0;b._keyCodes=[28,15];for(let i=0;i<3;i++)ctl.tick();
 assert.equal(b.__OuroborosKeybuttonArt0,undefined);assert.equal(b.__OuroborosKeybuttonArt1,undefined);
 assert.equal(b.buttonArt[0]._alpha,100);assert.equal(b.buttonArt[1]._alpha,100);
 assert.equal(b.handleInput,handler);assert.equal(handler(),87);
});

test('removed mapped bindings leave no floating action plate and recreated glyphs remain native',()=>{
 const {host,ctl}=setup('inventorymenu');const b=host.createEmptyMovieClip('mappedButton',1);
 b._platform=1;b._keyCodes=[276,277];b.handleInput=()=>87;const handler=b.handleInput;
 b.buttonArt=[b.createEmptyMovieClip('buttonArt0',2),b.createEmptyMovieClip('buttonArt1',3)];
 for(const k of b.buttonArt)k.bounds={xMin:0,xMax:28,yMin:0,yMax:22};
 ctl.keyArt(b);const plate=host.__OuroborosOrnaments.__OuroborosPromptmappedButton;
 assert.equal(plate._visible,true);assert.equal(b.__OuroborosKeybuttonArt0,undefined);assert.equal(b.__OuroborosKeybuttonArt1,undefined);
 b.buttonArt.length=1;b._keyCodes.length=1;delete b.buttonArt1;ctl.keyArt(b);assert.equal(plate._visible,true);
 b.buttonArt=[];b._keyCodes=[];delete b.buttonArt0;ctl.keyArt(b);assert.equal(plate._visible,false);
 const replacement=b.createEmptyMovieClip('buttonArt0',2);replacement.bounds={xMin:0,xMax:28,yMin:0,yMax:22};
 replacement._alpha=72;b.buttonArt=[replacement];b._keyCodes=[278];ctl.keyArt(b);
 assert.equal(plate._visible,true);assert.equal(replacement._alpha,72);assert.equal(replacement.transform.ba,244*100/255);
 assert.equal(b.__OuroborosKeybuttonArt0,undefined);assert.equal(b.handleInput,handler);assert.equal(handler(),87);
});

test('native coloured glyph stays visible when its action plate becomes unavailable',()=>{
 const {host,ctl}=setup('inventorymenu');const b=host.createEmptyMovieClip('SelectButton',1);
 b.CurrentPlatform=1;b.XBoxButton='360_A';
 const key=b.createEmptyMovieClip('ButtonArt',2);key.bounds={xMin:0,xMax:32,yMin:0,yMax:22};key._alpha=70;
 ctl.keyArt(b);assert.equal(key._alpha,70);assert.equal(b.__OuroborosKeyButtonArt,undefined);
 delete host.__OuroborosOrnaments.__OuroborosPromptSelectButton;failLoads=true;
 try {ctl.keyArt(b);assert.equal(key._alpha,70);assert.equal(key.transform.ga,214*100/255);assert.equal(b.__OuroborosKeyButtonArt,undefined)}
 finally {failLoads=false}
});

test('missing Ouroboros prompt artwork still leaves functioning coloured controller glyphs',()=>{
 failLoads=true;try {
  const {host,ctl}=setup(),b=host.createEmptyMovieClip('SelectButton',1);b.CurrentPlatform=1;b.XBoxButton='360_A';
  const key=b.createEmptyMovieClip('ButtonArt',1);key.bounds={xMin:0,xMax:32,yMin:0,yMax:22};b.onPress=()=>9;
  for(let i=0;i<9;i++)ctl.tick();assert.equal(key._alpha,100);assert.equal(key.transform.ga,214*100/255);assert.equal(b.onPress(),9);
 } finally {failLoads=false;}
});

// Fix 17: labels read the existing XP model and never participate in fill scaling.
test('HUD and journal fallback percentages round live progress in Ouroboros type without changing the fill value',()=>{
 for(const [kind,anchor] of [['hudmenu.swf','LevelMeter_mc'],['quest_journal.swf','LevelUpMeter']]) {
  const {host,ctl}=setup(kind);
  const s=host.createEmptyMovieClip('LevelProgressBar',1);
  s.bounds={xMin:-20,yMin:3,xMax:460,yMax:23};s._x=12;s._y=34;s._xscale=125;s._yscale=90;s._rotation=2;s._alpha=68;
  const model=host[anchor]={meterMovieClip:s,CurrentPercent:0};
  for(let i=0;i<6;i++)ctl.tick();
  const h=s.__crMeter,label=h.__OuroborosXPNumber,field=label.digit4;
  assert.equal(label._parent,h);assert.notEqual(label._parent,h.art);assert.notEqual(label._parent,h.art.Fill);
  assert.equal(h.art._xscale,150);assert.equal(label._xscale,100);assert.equal(label._yscale,100);
  assert.equal(label._x,-20);assert.equal(label._y,3);assert.equal(field._x+field._width/2,240);
  assert.equal(field.format.font,kind.startsWith('hudmenu')?'Carolingia':'Ouroboros Reference');assert.equal(field.format.size,14);assert.equal(field.format.bold,false);
  assert.equal(field.format.color,0xF5F5F5);assert.equal(field.textColor,0xF5F5F5);assert.equal(field.selectable,false);
  for(let i=0;i<4;i++)assert.equal(label['digit'+i].textColor,0x120508);
  for(const [value,shown,fill] of [[0,'0%',0],[49.5,'50%',49.5],[62.4,'62%',62.4],[99.5,'100%',99.5],[100,'100%',100],[-4,'0%',0],[108,'100%',100]]) {
   model.CurrentPercent=value;ctl.tick();
   assert.equal(field.text,shown);assert.match(field.text,/^\d+%$/);assert.equal(meterPercent(h),fill);
   assert.equal(model.CurrentPercent,value);assert.equal(field.format.color,0xF5F5F5);
   assert.equal(label._xscale,100);assert.equal(field._width,484);
  }
  assert.equal(h._x,12);assert.equal(h._y,34);assert.equal(h._xscale,125);assert.equal(h._yscale,90);
  assert.equal(h._rotation,2);assert.equal(h._alpha,68);assert.equal(s._alpha,0);
  s._visible=false;ctl.tick();assert.equal(h._visible,false);
 }
});

test('half-size loading indicator stays wholly inside the safe bottom-right corner',()=>{
 const {host,ctl}=setup('loadingmenu.swf');
 const menu=host.createEmptyMovieClip('Menu_mc',1),lake=menu.createEmptyMovieClip('CrimsonRelicSpinner',1);
 const stage=Controller.__stage,callback=lake.onEnterFrame=()=>12;
 try{for(const box of [{x:0,y:0,width:1152,height:720},{x:0,y:0,width:1280,height:720},{x:-220,y:0,width:1720,height:720},{x:40,y:30,width:1840,height:1020}]){
  stage.safeRect=box;
  for(const [x,y,scale] of [[0,0,100],[40,20,125]]){
   menu._x=x;menu._y=y;menu._xscale=menu._yscale=scale;ctl.live.loadingIndicator();
   assert.equal(lake._xscale,50);assert.equal(lake._yscale,50);
   const tl={x:-80,y:-220},br={x:140,y:116};lake.localToGlobal(tl);lake.localToGlobal(br);
   assert(tl.x>=box.x&&tl.y>=box.y);assert(br.x<box.x+box.width&&br.y<box.y+box.height);
   assert(Math.abs(box.x+box.width-br.x-16*scale/100)<1e-8);
   assert(Math.abs(box.y+box.height-br.y-16*scale/100)<1e-8);
   assert.equal(lake.onEnterFrame,callback);
  }
 }}finally{delete stage.safeRect;}
});

test('loading location ink stays centred after font enlargement and subsequent native name updates',()=>{
 const {host,ctl}=setup('loadingmenu.swf');
 const location=host.createEmptyMovieClip('LocationFader',2);
 const field=location.textField=new TextField(location,'textField','Futura',20);
 Object.assign(field,{_x:-322,_y:64,_width:247,_height:29.5});
 field.format.align='right';
 Object.defineProperty(field,'textHeight',{get(){return field.format.size*1.1+(field.text==='Solitude'?1:0)}});
 for(const name of ['Dragonsreach','Solitude','A','Dragonsreach']){
  field.text=name;field._y=64;ctl.font(field,32);
  assert.equal(field.format.size,22);assert.equal(field.format.font,'Ouroboros Reference');
  assert(Math.abs(field._y+2+field.textHeight/2-77.5)<1e-8);
  assert(field._y+2>55&&field._y+2+field.textHeight<100);
  assert.equal(field._x,-322);assert.equal(field._width,247);assert.equal(field.format.align,'right');
 }
 const other=location.OtherText=new TextField(location,'OtherText','Futura',20);other.textHeight=28;other._y=12;
 ctl.font(other,32);assert.equal(other._y,12);
});

test('loading XP numbers use the live native model beside its unchanged animated mask and timeline',()=>{
 const {host,ctl}=setup('loadingmenu.swf');
 const level=host.createEmptyMovieClip('LevelMeterRect',2),s=level.createEmptyMovieClip('LevelProgressBar',1);
 s._x=124.5;s._y=23.9;s._xscale=125;s._yscale=90;s._rotation=2;s._alpha=65;
 s._currentframe=70;s._totalframes=140;const mask=s.mask={native:true};
 const frame=s.onEnterFrame=()=>17,press=s.onPress=()=>23;
 const model=host.LevelMeter_mc={meterMovieClip:s,CurrentPercent:62.4};
 Object.defineProperty(host,'LevelMeter_mc',{enumerable:false});
 for(let i=0;i<6;i++)ctl.tick();
 const h=s.__crXPOverlay,label=h.__OuroborosXPNumber,field=label.digit4;
 for(let i=0;i<20;i++)ctl.loadingMeter(model);
 assert.equal(ctl.meters.length,1,'repeated discovery must not create another meter');
 assert.equal(h._parent,s._parent);assert.notEqual(h._parent,s);assert.equal(s.__crMeter,undefined);
 assert.equal(h.art,undefined);assert.equal(h.enabled,false);assert.equal(h.tabEnabled,false);
 assert.equal(label._x,-88.75);assert.equal(label._y,-15.5);assert.equal(label.__crWidth,177);assert.equal(label.__crHeight,20);
 assert.equal(label._x+label.__crWidth/2,-.25);assert.equal(label._y+label.__crHeight/2,-5.5);
 assert.equal(field.text,'62%');assert.equal(field.format.font,'Ouroboros Reference');assert.equal(field.format.size,14);assert.equal(field.textColor,0xF5F5F5);
 for(const [value,shown] of [[0,'0%'],[37.8,'38%'],[99.8,'100%'],[100,'100%']]) {
  model.CurrentPercent=value;ctl.tick();assert.equal(field.text,shown);assert.match(field.text,/^\d+%$/);
  assert.equal(model.CurrentPercent,value);assert.equal(s._currentframe,70);assert.equal(s._totalframes,140);assert.equal(s.mask,mask);
  assert.equal(s._alpha,65);assert.equal(s.onEnterFrame,frame);nativeCallback(s,'onPress',press);assert.equal(s.stoppedFrame,undefined);
 }
 assert.equal(h._x,s._x);assert.equal(h._y,s._y);assert.equal(s._x,150);assert.equal(s._y,52);assert.equal(h._xscale,125);assert.equal(h._yscale,90);assert.equal(h._rotation,2);assert.equal(h._alpha,65);
 s._visible=false;s._alpha=32;ctl.tick();assert.equal(h._visible,false);assert.equal(h._alpha,32);
 assert.equal(frame(),17);assert.equal(press(),23);
});

test('unavailable XP values never invent a zero and valid numbers recover after a model gap',()=>{
 for(const kind of ['hudmenu.swf','loadingmenu.swf']) {
  const {host,ctl}=setup(kind);
  const s=host.createEmptyMovieClip('LevelProgressBar',1),model=host.LevelMeter_mc={meterMovieClip:s};
  for(let i=0;i<6;i++)ctl.tick();
  const h=kind==='loadingmenu.swf'?s.__crXPOverlay:s.__crMeter;
  assert.equal(h.__OuroborosXPNumber,undefined);assert.equal(s._alpha,100);
  model.CurrentPercent=0;ctl.tick();const label=h.__OuroborosXPNumber;assert.equal(label.digit4.text,'0%');
  model.CurrentPercent=NaN;ctl.tick();assert.equal(kind==='loadingmenu.swf'?h._visible:label._visible,false);
  model.CurrentPercent=37.8;ctl.tick();assert.equal(h._visible,true);assert.equal(label._visible,true);assert.equal(label.digit4.text,'38%');
 }
});

test('unchanged XP frames reuse the same caption without text writes or depth growth',()=>{
 for(const kind of ['hudmenu.swf','loadingmenu.swf']) {
  const {host,ctl}=setup(kind);
  const s=host.createEmptyMovieClip('LevelProgressBar',1);host.LevelMeter_mc={meterMovieClip:s,CurrentPercent:62};
  for(let i=0;i<6;i++)ctl.tick();
  const h=kind==='loadingmenu.swf'?s.__crXPOverlay:s.__crMeter,label=h.__OuroborosXPNumber;
  const fields=Array.from({length:5},(_,i)=>label['digit'+i]),depth=h.getNextHighestDepth();let writes=0;
  for(const field of fields) {
   let value=field.text;Object.defineProperty(field,'text',{get(){return value},set(next){writes++;value=next},configurable:true});
  }
  for(let i=0;i<300;i++)ctl.tick();
  assert.equal(h.__OuroborosXPNumber,label);assert.equal(h.getNextHighestDepth(),depth);assert.equal(ctl.meters.length,1);assert.equal(writes,0);
  fields.forEach((field,i)=>assert.equal(label['digit'+i],field));
 }
});

test('all XP captions prefer actual current and required totals while preserving native fill animation',()=>{
 for(const kind of ['hudmenu.swf','quest_journal.swf','loadingmenu.swf']) {
  const {host,ctl}=setup(kind);
  const s=host.createEmptyMovieClip('LevelProgressBar',1);
  s._currentframe=41;s._totalframes=140;const mask=s.mask={native:true};
  const model=host.LevelMeter_mc={meterMovieClip:s,CurrentPercent:27.4};
  let pair={valid:true,current:9300,required:15000};host.__OuroborosReadXP=()=>pair;
  for(let i=0;i<6;i++)ctl.tick();
  const h=kind==='loadingmenu.swf'?s.__crXPOverlay:s.__crMeter,label=h.__OuroborosXPNumber,field=label.digit4;
  for(const [current,required,shown] of [[0,15000,'0/15000'],[9300,15000,'9300/15000'],[1200.49,18000.49,'1200/18000'],[1200.5,18000.5,'1201/18001'],[18000,15000,'18000/15000']]) {
   pair={valid:true,current,required};ctl.tick();
   assert.equal(field.text,shown);assert.match(field.text,/^\d+\/\d+$/);
   assert.equal(pair.current,current);assert.equal(pair.required,required);assert.equal(model.CurrentPercent,27.4);
   assert.equal(label._parent,h);assert.equal(label._xscale,100);assert.equal(label._yscale,100);
   assert.equal(field.format.font,kind.startsWith('hudmenu')?'Carolingia':'Ouroboros Reference');assert.equal(field.format.bold,false);assert.equal(field.textColor,0xF5F5F5);
   if(kind==='loadingmenu.swf') {
    assert.equal(s._currentframe,41);assert.equal(s._totalframes,140);assert.equal(s.mask,mask);assert.equal(s._alpha,100);assert.equal(s.__crMeter,undefined);
   } else assert.equal(meterPercent(h),27.4);
  }
 }
});

test('missing, invalid or reset native XP totals use percentage fallback and recover with a new session pair',()=>{
 const {host,ctl}=setup('hudmenu.swf');
 const s=host.createEmptyMovieClip('LevelProgressBar',1);host.LevelMeter_mc={meterMovieClip:s,CurrentPercent:62.6};
 let pair={valid:true,current:9300,required:15000};host.__OuroborosReadXP=()=>pair;
 for(let i=0;i<6;i++)ctl.tick();const field=s.__crMeter.__OuroborosXPNumber.digit4;assert.equal(field.text,'9300/15000');
 const invalid=[undefined,null,{valid:false,current:9300,required:15000},{valid:true},{valid:true,current:0},
  {valid:true,current:null,required:15000},{valid:true,current:'9300',required:15000},
  {valid:true,current:-1,required:15000},{valid:true,current:NaN,required:15000},{valid:true,current:Infinity,required:15000},
  {valid:true,current:9300,required:0},{valid:true,current:9300,required:.1},{valid:true,current:9300,required:-1},
  {valid:true,current:9300,required:NaN},{valid:true,current:9300,required:Infinity}];
 for(pair of invalid) {ctl.tick();assert.equal(field.text,'63%');assert.equal(meterPercent(s.__crMeter),62.6);}
 host.__OuroborosReadXP=()=>{throw new Error('bridge unavailable')};ctl.tick();assert.equal(field.text,'63%');
 delete host.__OuroborosReadXP;ctl.tick();assert.equal(field.text,'63%');
 host.__OuroborosReadXP=()=>({valid:true,current:1200,required:18000});ctl.tick();assert.equal(field.text,'1200/18000');
});

test('multiple XP bars share one snapshot per update and unchanged totals do not rewrite labels',()=>{
 const {host,ctl}=setup('hudmenu.swf');
 const first=host.createEmptyMovieClip('LevelProgressBar',1),second=host.createEmptyMovieClip('OtherLevelBar',2);
 host.LevelMeter_mc={meterMovieClip:first,CurrentPercent:62};host.LevelUpMeter={meterMovieClip:second,CurrentPercent:28};
 let reads=0;host.__OuroborosReadXP=()=>{reads++;return {valid:true,current:9300,required:15000}};
 for(let i=0;i<6;i++)ctl.tick();
 const fields=[first,second].flatMap(s=>Array.from({length:5},(_,i)=>s.__crMeter.__OuroborosXPNumber['digit'+i]));let writes=0;
 for(const field of fields) {
  let value=field.text;Object.defineProperty(field,'text',{get(){return value},set(next){writes++;value=next},configurable:true});
 }
 const before=reads;for(let i=0;i<300;i++)ctl.updateMeters();
 assert.equal(reads-before,300);assert.equal(writes,0);assert.equal(meterPercent(first.__crMeter),62);assert.equal(meterPercent(second.__crMeter),28);
 for(const field of fields)assert.equal(field.text,'9300/15000');
});

test('unusually long XP totals fit the existing bar cavity and ordinary totals retain the original font size',()=>{
 Object.defineProperty(TextField.prototype,'textWidth',{configurable:true,get(){return this.text.length*this.format.size*.8}});
 Object.defineProperty(TextField.prototype,'textHeight',{configurable:true,get(){return this.format.size*1.2}});
 try {
  const {host,ctl}=setup('loadingmenu.swf');
  const s=host.createEmptyMovieClip('LevelProgressBar',1);host.LevelMeter_mc={meterMovieClip:s,CurrentPercent:62};
  let pair={valid:true,current:123456789012345,required:234567890123456};host.__OuroborosReadXP=()=>pair;
  for(let i=0;i<6;i++)ctl.tick();const label=s.__crXPOverlay.__OuroborosXPNumber;
  const fields=Array.from({length:5},(_,i)=>label['digit'+i]);
  for(const field of fields) {
   assert.equal(field.text,'123456789012345/234567890123456');assert(field.format.size<14);
   assert(field.textWidth<=173.000001);assert.equal(field.format.font,'Ouroboros Reference');assert.equal(field.format.bold,false);
   assert.equal(field._width,181);assert.equal(field._parent,label);
  }
  const face=fields[4];assert.equal(face._x+face._width/2,88.5);assert(Math.abs(face._y+2+face.textHeight/2-10)<1e-9);
  for(let i=0;i<4;i++)assert.equal(fields[i].format.size,face.format.size);
  pair={valid:true,current:9300,required:15000};ctl.tick();
  fields.forEach((field,i)=>{assert.equal(label['digit'+i],field);assert.equal(field.text,'9300/15000');assert.equal(field.format.size,14)});
 } finally {delete TextField.prototype.textWidth;delete TextField.prototype.textHeight;}
});

// Fix31 regressions model the native state that the earlier fixtures omitted.
test('art colour transforms preserve real alpha multipliers including invisible native fills',()=>{
 const {host,ctl}=setup();
 const arrow=host.createEmptyMovieClip('upArrow',2);
 arrow.transform={ra:100,ga:100,ba:100,rb:0,gb:0,bb:0,aa:0,ab:0};arrow._alpha=0;
 for(const alpha of [0,35,12,0,71]) {
  arrow._alpha=alpha;
  for(let i=0;i<4;i++)ctl.tintArt(arrow,68,24,31);
  assert.equal(arrow._alpha,alpha);assert.equal(new Color(arrow).getTransform().aa,alpha);
  assert.equal(arrow.transform.ab,0);
 }
 const row=host.createEmptyMovieClip('SelectionIndicator',3);row.bounds={xMin:0,xMax:300,yMin:0,yMax:28};row._alpha=0;
 for(let i=0;i<6;i++)ctl.journalChrome(row,'selectionindicator');
 assert.equal(row._alpha,0);assert.equal(host.__OuroborosOrnaments.__OuroborosArtSelectionIndicator._alpha,0);
});

test('full-list selection holders and oversized indicator fills never become burgundy row plates',()=>{
 const {host,ctl}=setup();
 for(const [name,h] of [['SelectionIndicatorHolder',28],['SelectionIndicator',460]]) {
  const node=host.createEmptyMovieClip(name,2);node.bounds={xMin:0,xMax:560,yMin:0,yMax:h};node._alpha=0;
  const bounds={...node.bounds},handler=node.onPress=()=>9;
  for(let i=0;i<12;i++)ctl.tick();
  assert.equal(node._alpha,0);assert.equal(node.transform,undefined);assert.deepEqual(node.bounds,bounds);nativeCallback(node,'onPress',handler);
  const layer=host.__OuroborosOrnaments;
  assert(!layer || !layer['__OuroborosArt'+name]);
 }
});

test('native mask and hit-area subtrees remain untouched even when descendants have decorative names',()=>{
 const {host,ctl}=setup();
 for(const name of ['SelectionMask','HitArea','SaveScreenshot','ItemPreview']) {
  const excluded=host.createEmptyMovieClip(name,2),background=excluded.createEmptyMovieClip('Background',1);
  background.bounds={xMin:0,xMax:600,yMin:0,yMax:500};background._alpha=0;
  const indicator=excluded.createEmptyMovieClip('SelectionIndicator',2);indicator._alpha=0;
  const nested=background.createEmptyMovieClip('Border',3);nested._alpha=26;
  const nativeMask=host.createEmptyMovieClip('NativeMask',4);background.setMask(nativeMask);
  const label=background.TitleText=new TextField(background,'TitleText','Futura',26);
  Object.defineProperty(background,'TitleText',{enumerable:false});
  for(let i=0;i<12;i++)ctl.tick();
  assert.equal(background._alpha,0);assert.equal(indicator._alpha,0);assert.equal(nested._alpha,26);
  assert.equal(background.mask,nativeMask);assert.equal(background.transform,undefined);assert.equal(indicator.transform,undefined);
  assert.equal(excluded.__OuroborosOrnaments,undefined);assert.equal(background.__OuroborosOrnaments,undefined);
  assert.equal(label.format.color,0x888888);
 }
});

test('non-enumerable named title and button fields protect content-bearing backgrounds from art replacement',()=>{
 const {host,ctl}=setup();
 for(const name of ['TitleText','ButtonText','MessageText','valueText']) {
  const parent=host.createEmptyMovieClip('Panel'+name,2),background=parent.createEmptyMovieClip('Background',1);
  background.bounds={xMin:0,xMax:700,yMin:0,yMax:400};background._alpha=43;
  const label=background[name]=new TextField(background,name,'Futura',20);
  Object.defineProperty(background,name,{enumerable:false});
  assert.equal(ctl.containsText(background,0),true);
  ctl.needsScan=true;for(let i=0;i<9;i++)ctl.tick();
  assert.equal(background._alpha,43);assert.equal(background.transform,undefined);assert.equal(label.format.size,18);
  assert.equal(parent.__OuroborosOrnaments,undefined);
 }
});

test('prompt plate follows measured right-aligned Exit and native glyphs without reading hidden hit bounds',()=>{
 const {host,ctl}=setup('inventorymenu');const parent=host.createEmptyMovieClip('CustomPromptPanel',2);
 parent._x=100;parent._y=40;parent._xscale=150;parent._yscale=150;parent._alpha=40;
 const button=parent.createEmptyMovieClip('ExitButton',2);button._x=40;button._y=20;button._xscale=125;button._yscale=125;button._alpha=60;
 button.getBounds=()=>{throw new Error('Whole-control bounds include hidden hit geometry')};
 const background=button.createEmptyMovieClip('Background',1);background.bounds={xMin:-400,xMax:1600,yMin:-400,yMax:1600};background._alpha=0;
 const label=button.textField=new TextField(button,'textField','Futura',18);label.text='Exit';label._x=-120;label._width=100;label.format.align='right';label.textWidth=32;label.textHeight=18;
 const key=button.createEmptyMovieClip('ButtonArt',2);key.bounds={xMin:0,xMax:20,yMin:0,yMax:24};
 const native={x:button._x,y:button._y,scale:button._xscale,labelX:label._x,keyBounds:{...key.bounds}};
 for(let i=0;i<30;i++)ctl.controlPlate(button);
 const plate=parent.__OuroborosOrnaments.__OuroborosPromptExitButton;
 assert.equal(plate.__crBox.x,-38);assert.equal(plate.__crBox.y,17);assert.equal(plate.__crBox.w,111);assert.equal(plate.__crBox.h,36);
 assert.equal(plate._alpha,60);assert.equal(parent._alpha,40);
 assert.deepEqual({x:button._x,y:button._y,scale:button._xscale,labelX:label._x,keyBounds:{...key.bounds}},native);
 parent._x=300;parent._xscale=80;button._alpha=25;ctl.controlPlate(button);
 assert.equal(plate.__crBox.x,-38);assert.equal(plate.__crBox.w,111);assert.equal(plate._alpha,25);
 button._visible=false;ctl.controlPlate(button);assert.equal(plate._visible,false);
 button._visible=true;label._alpha=0;key._alpha=0;ctl.controlPlate(button);assert.equal(plate._visible,false);
});

test('empty prompt content never draws a blank plaque or increases a native control bound',()=>{
 const {host,ctl}=setup(),button=host.createEmptyMovieClip('EmptyButton',2);
 button.bounds={xMin:0,xMax:400,yMin:0,yMax:60};
 const label=button.textField=new TextField(button,'textField','Futura',20);label.text='';
 const glyph=button.createEmptyMovieClip('ButtonArt',2);glyph._visible=false;glyph.bounds={xMin:0,xMax:30,yMin:0,yMax:24};
 for(let i=0;i<9;i++)ctl.keyArt(button);
 assert.equal(host.__OuroborosOrnaments?.__OuroborosPromptEmptyButton,undefined);
 assert.equal(button.__OuroborosKeyButtonArt,undefined);assert.equal(button.bounds.xMax,400);
});

test('removing a timeline keyboard glyph retires an empty existing footer plaque',()=>{
 const {host,ctl}=setup('inventorymenu');const button=host.createEmptyMovieClip('ReturnButton',3);
 button.PCButton='PC_Tab';button.CurrentPlatform=0;
 const key=button.createEmptyMovieClip('ButtonArt',1);key.bounds={xMin:0,xMax:28,yMin:0,yMax:20};
 ctl.keyArt(button);const plate=host.__OuroborosOrnaments.__OuroborosPromptReturnButton;
 assert(plate._visible);delete button.ButtonArt;ctl.keyArt(button);assert.equal(plate._visible,false);
});
test('SkyUI non-enumerable MCM label/value fields retain full-width native layout and hierarchy',()=>{
 const {host,ctl}=setup(),panel=host.createEmptyMovieClip('ConfigPanelFader',1);
 const row=panel.createEmptyMovieClip('option0',2);
 const label=new TextField(row,'labelTextField','$EverywhereFont',20),value=new TextField(row,'valueTextField','$EverywhereFont',20);
 label.text='Select Character';value.text='AMANJ [WOOD ELF MALE, LVL 1]';label._width=value._width=400;value.format.align='right';
 Object.defineProperty(row,'labelTextField',{value:label,enumerable:false});Object.defineProperty(row,'valueTextField',{value,enumerable:false});
 for(let i=0;i<12;i++)ctl.tick();
 for(const f of [label,value]){assert.equal(f.format.font,'Ouroboros Reference');assert.equal(f.format.size,20);assert.equal(f.textColor,0xFFFFFF);assert.equal(f._width,400)}
 assert.equal(value.format.align,'right');assert.equal(ctl.containsText(row,0),true);
});
test('main-menu heading remains larger than action copy and prompt size is stable through the full walk',()=>{
 const {host,ctl}=setup('startmenu');
 const title=host.TitleText=new TextField(host,'TitleText','$StartMenuFont',36);
 const button=host.createEmptyMovieClip('YesButton',1);button.textField=new TextField(button,'textField','$StartMenuFont',26);
 button.PCButton='PC_Enter';button.CurrentPlatform=0;button.createEmptyMovieClip('ButtonArt',1).bounds={xMin:-25,xMax:0,yMin:0,yMax:20};
 for(let i=0;i<15;i++)ctl.tick();
 assert.equal(title.format.font,'Ouroboros Reference');assert.equal(title.format.size,36);
 assert.equal(button.textField.format.size,14);assert(title.format.size>button.textField.format.size);
 const before={...button.textField.format};for(let i=0;i<15;i++)ctl.tick();assert.deepEqual(button.textField.format,before);
});

test('only the verified unnamed SkyUI journal frame is hidden after its replacement loads',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('QuestJournalFader',1),menu=f.createEmptyMovieClip('Menu_mc',2);
 for(const n of ['QuestsTab','StatsTab','SystemTab'])menu.createEmptyMovieClip(n,3+Object.keys(menu).length);
 const frame=menu.createEmptyMovieClip('instanceBackground',-16383);frame._x=157.1;frame._y=46.3;frame.bounds={xMin:0,yMin:0,xMax:965.8,yMax:552.4};frame._alpha=73;
 const layout=menu.createEmptyMovieClip('Border',5);layout._alpha=0;layout.bounds={xMin:0,yMin:0,xMax:800,yMax:400};
 ctl.journalNativeFrame(f);assert.equal(frame._alpha,73);
 for(let i=0;i<9;i++)ctl.tick();assert.equal(frame._alpha,0);assert.equal(frame.__crJournalFrameAlpha,73);assert.equal(layout._alpha,0);
 f.__OuroborosPanel.__crLoaded=false;ctl.journalNativeFrame(f);assert.equal(frame._alpha,73);
 frame.bounds.xMax=900;f.__OuroborosPanel.__crLoaded=true;ctl.journalNativeFrame(f);assert.equal(frame._alpha,73);
 frame.bounds.xMax=965.8;frame.onPress=()=>19;ctl.journalNativeFrame(f);assert.equal(frame._alpha,73);assert.equal(frame.onPress(),19);
 delete frame.onPress;Object.defineProperty(frame,'TitleText',{value:new TextField(frame,'TitleText','Futura',20),enumerable:false});
 ctl.journalNativeFrame(f);assert.equal(frame._alpha,73);
});
test('MCM headerDecor follows native label layout without extending the rail beneath the heading',()=>{
 const {host,ctl}=setup(),row=host.createEmptyMovieClip('option0',2),bg=row.createEmptyMovieClip('background',1);
 bg.bounds={xMin:0,yMin:0,xMax:400,yMax:30};
 const text=row.labelTextField=new TextField(row,'labelTextField','$EverywhereFont',20);text.text='Settings';text._width=400;
 const art=row.createEmptyMovieClip('headerDecor',2);art._x=190;art._y=6;art.bounds={xMin:0,yMin:0,xMax:210,yMax:18};
 Object.defineProperty(row,'headerDecor',{enumerable:false});
 for(let i=0;i<9;i++)ctl.tick();const skin=row.__OuroborosOrnaments.__OuroborosArtheaderDecor;
 assert(skin.__crLoaded);assert.equal(skin._x,190);assert.equal(skin.__crBox.w,210);assert.equal(art._x,190);assert.equal(text._width,400);
 art._x=240;art.bounds.xMax=160;for(let i=0;i<3;i++)ctl.tick();assert.equal(skin._x,240);assert.equal(skin.__crBox.w,160);
});

test('journal and MCM sibling skins follow their real child fades every frame without a stacked closed backdrop',()=>{
 const {host,ctl}=setup();
 for(let i=0;i<9;i++)ctl.tick();const fallback=host.__OuroborosPanel;assert(fallback._visible);
 const journal=host.createEmptyMovieClip('QuestJournalFader',1),menu=journal.createEmptyMovieClip('Menu_mc',1);
 const config=host.createEmptyMovieClip('ConfigPanelFader',2),panel=config.createEmptyMovieClip('configPanel',1);
 panel._alpha=0;
 const bg=panel.createEmptyMovieClip('Background',2);bg.bounds={xMin:100,yMin:150,xMax:800,yMax:550};
 for(let i=0;i<9;i++)ctl.tick();
 assert.equal(fallback._visible,false);assert(journal.__OuroborosPanel._visible);
 assert.equal(config.__OuroborosPanel._alpha,0);assert.equal(config.__OuroborosPanel._visible,false);
 const local=panel.__OuroborosOrnaments.__OuroborosSurfaceBackground.surface;assert.equal(local._visible,false);
 const frames=[[80,0],[40,0],[0,0],[0,25],[0,60],[0,100],[25,75],[75,25],[100,0]];
 for(const [main,mcm] of frames){
  menu._alpha=main;panel._alpha=mcm;ctl.tick();
  for(const [fader,alpha] of [[journal,main],[config,mcm]])for(const name of ['__OuroborosPanel','__OuroborosEdging']){
   assert.equal(fader[name]._alpha,alpha);assert.equal(fader[name]._visible,alpha>0);
  }
  assert.equal(menu._alpha,main);assert.equal(panel._alpha,mcm);assert.equal(fallback._visible,false);assert.equal(local._visible,false);
 }
 // The parent alpha is inherited naturally, so it must not be applied twice.
 config._alpha=40;panel._alpha=80;panel._visible=true;ctl.tick();
 assert.equal(config.__OuroborosPanel._alpha,80);assert.equal(config._alpha,40);
 panel._visible=false;ctl.tick();assert.equal(config.__OuroborosPanel._visible,false);assert.equal(config.__OuroborosEdging._visible,false);
 panel._visible=true;ctl.tick();assert(config.__OuroborosPanel._visible);
 delete config.configPanel;ctl.tick();assert.equal(config.__OuroborosPanel._visible,false);assert.equal(config.__OuroborosPanel._alpha,0);
 const replacement=config.createEmptyMovieClip('configPanel',1);replacement._alpha=35;ctl.tick();
 assert.equal(config.__OuroborosPanel._alpha,35);assert(config.__OuroborosPanel._visible);
});

test('added frames and loaded artwork opt out of hit testing while native wheel and hit geometry remain intact',()=>{
 const {host,ctl}=setup(),native=host.createEmptyMovieClip('NativeList',1);
 native.bounds={xMin:40,yMin:70,xMax:430,yMax:580};
 const wheel=native.onMouseWheel=()=>17,press=native.onPress=()=>23;
 const border=native.createEmptyMovieClip('border',1);border._height=510;border._alpha=0;
 native.entryList=[];native.GetClipByIndex=()=>undefined;
 const background=host.createEmptyMovieClip('Background',2);background.bounds={xMin:50,yMin:50,xMax:450,yMax:600};
 for(let i=0;i<12;i++)ctl.tick();
 assert.equal(host.__OuroborosThemeDriver.hitTestDisable,true);
 for(const skin of [host.__OuroborosPanel,host.__OuroborosEdging]){
  assert.equal(skin.hitTestDisable,true);assert.equal(skin.art.hitTestDisable,true);
  assert.equal(skin.tabEnabled,false);assert.equal(skin.focusEnabled,false);
 }
 const layer=host.__OuroborosOrnaments,surface=layer.__OuroborosSurfaceBackground;
 for(const art of [layer,surface,surface.surface,surface.surface.art,layer.__OuroborosSurfaceMaskBackground])
  assert.equal(art.hitTestDisable,true);
 assert.equal(native.onMouseWheel,wheel);nativeCallback(native,'onPress',press);
 assert.equal(native.hitTestDisable,undefined);assert.equal(border.hitTestDisable,undefined);
 assert.equal(border.__crArtOwner,undefined);assert.equal(border._height,510);assert.equal(border._alpha,0);
});

test('native system row presentation returns already white and size-stable while preserving callback forwarding',()=>{
 const {host,ctl}=setup(),holder=host.createEmptyMovieClip('CategoryList_mc',1),list=holder.createEmptyMovieClip('List_mc',1);
 const rows=[list.createEmptyMovieClip('Entry0',1),list.createEmptyMovieClip('Entry1',2)];
 rows[0].textField=new TextField(rows[0],'textField','Futura',20);
 rows[1].textField=new TextField(rows[1],'textField','Futura',34);
 rows[1].textField.text='PHOTO MODE';list.maxEntries=2;list.GetClipByIndex=i=>rows[i];
 let writes=0,updates=0;
 const nativeWrite=list.SetEntryText=function(row,size){assert.equal(this,list);writes++;row.textField.format.color=0xFFD660;row.textField.textColor=0xFFD660;row.textField.format.size=size;return 91;};
 list.UpdateList=function(){updates++;this.SetEntryText(rows[0],30);this.SetEntryText(rows[1],34);return 'native-update';};
 const inputs={onMouseWheel:()=>1,onKeyDown:()=>2,handleInput:()=>3,ProcessUserEvent:()=>4};Object.assign(list,inputs);
 ctl.tick();const wrapped=list.SetEntryText;
 assert.notEqual(wrapped,nativeWrite);assert.equal(rows[1].textField.format.size,20);
 assert.equal(list.SetEntryText(rows[1],39),91);assert.equal(writes,1);
 assert.equal(rows[1].textField.format.color,0xFFFFFF);assert.equal(rows[1].textField.format.size,20);
 assert.equal(list.UpdateList(),'native-update');assert.equal(updates,1);assert.equal(writes,3);
 for(const row of rows){assert.equal(row.textField.format.color,0xFFFFFF);assert.equal(row.textField.format.size,20)}
 for(let i=0;i<35;i++)ctl.tick();assert.equal(list.SetEntryText,wrapped);
 for(const [name,fn] of Object.entries(inputs)){nativeCallback(list,name,fn);assert.equal(list[name](),fn())}
});

test('mapped button native state changes and clears update text, coloured glyphs, and plaque in the same call',()=>{
 const {host,ctl}=setup('inventorymenu');const panel=host.createEmptyMovieClip('ButtonPanel',1),button=panel.createEmptyMovieClip('button0',1);
 button.textField=new TextField(button,'textField','Futura',18);button.textField.text='Select';
 const key=button.createEmptyMovieClip('buttonArt0',2);key.bounds={xMin:-30,yMin:0,xMax:-3,yMax:24};
 button.buttonArt=[key];button._keyCodes=[276];button._platform=1;panel.buttons=[button];
 let updates=0,clears=0;
 button.updateAfterStateChange=function(){updates++;this.textField.textColor=0xFFD700;this.textField.format.color=0xFFD700;this._keyCodes=[277];return 82;};
 panel.clearButtons=function(){clears++;for(const b of this.buttons){b.textField.text='';b._keyCodes=[];b._visible=false;}return 'cleared';};
 const press=button.onPress=()=>33;
 ctl.tick();const plate=panel.__OuroborosOrnaments.__OuroborosPromptbutton0;assert(plate._visible);
 assert.equal(button.updateAfterStateChange(),82);assert.equal(updates,1);
 assert.equal(button.textField.textColor,0xFFFFFF);assert.equal(key.transform.ra,0xEE*100/255);
 assert.equal(panel.clearButtons(),'cleared');assert.equal(clears,1);assert.equal(plate._visible,false);
 nativeCallback(button,'onPress',press);assert.equal(button.hitTestDisable,undefined);
});

test('one native divider subtree receives one rail while sibling scroll artwork keeps its native handlers',()=>{
 const {host,ctl}=setup(),divider=host.createEmptyMovieClip('SystemDivider',1);
 divider.bounds={xMin:350,yMin:70,xMax:354,yMax:620};
 const line=divider.createEmptyMovieClip('verticalLine',1);line.bounds={xMin:0,yMin:0,xMax:4,yMax:550};
 const track=host.createEmptyMovieClip('track',2);track.bounds={xMin:700,yMin:70,xMax:704,yMax:620};
 const drag=track.onPress=()=>12;
 for(let i=0;i<20;i++)ctl.tick();
 assert(host.__OuroborosOrnaments.__OuroborosArtSystemDivider.__crLoaded);
 assert.equal(divider._alpha,0);assert.equal(line.__crArtOwner,undefined);assert.equal(divider.__OuroborosOrnaments,undefined);
 nativeCallback(track,'onPress',drag);assert.equal(track.hitTestDisable,undefined);
});

test('long right-aligned MCM mod names fit the frame after each native entry update without moving the row',()=>{
 const {host,ctl}=setup(),fader=host.createEmptyMovieClip('modListFader',1),row=fader.createEmptyMovieClip('entry0',1);
 row._x=100;row.bounds={xMin:0,yMin:0,xMax:160,yMax:24};
 const field=row.textField=new TextField(row,'textField','Futura',20);field._x=-140;field._width=300;field.format.align='right';
 let entries=0;
 row.setEntry=function(value){entries++;this.textField.text=value;this.textField._x=-200;this.textField._width=360;this.textField.autoSize='right';this.textField.textColor=0xCCAA55;return 64;};
 const nativeMouse=row.onPress=()=>4;
 ctl.tick();assert.equal(field._x,-46);assert.equal(field._width,206);assert.equal(field.textAutoSize,'shrink');
 assert.equal(row.setEntry('A very long translated MCM mod title'),64);assert.equal(entries,1);
 assert.equal(field._x,-46);assert.equal(field._width,206);assert.equal(field.autoSize,'none');assert.equal(field.textColor,0xFFFFFF);
 assert.equal(row._x,100);assert.deepEqual(row.bounds,{xMin:0,yMin:0,xMax:160,yMax:24});nativeCallback(row,'onPress',nativeMouse);
 // Configuration option labels, which use separate label/value fields, are
 // not mod-list entries and retain their full native field widths.
 const options=host.createEmptyMovieClip('ConfigPanelFader',2),option=options.createEmptyMovieClip('option0',1);
 option.textField=new TextField(option,'textField','Futura',20);option.textField._x=-200;option.textField._width=500;
 ctl.live.fitMCMLabel(option);assert.equal(option.textField._x,-200);assert.equal(option.textField._width,500);
});

test('known text refreshes immediately between discovery passes and dead timeline fields are released',()=>{
 const {host,ctl}=setup(),field=host.caption=new TextField(host,'caption','Futura',21);
 for(let i=0;i<16;i++)ctl.tick();
 const oldWalk=ctl.walk;let walks=0;ctl.walk=function(...args){walks++;return oldWalk.apply(this,args)};
 field.textColor=0xAA8844;field.format.color=0xAA8844;ctl.tick();
 assert.equal(walks,0);assert.equal(field.textColor,0xFFFFFF);assert.equal(field.format.size,18);
 delete host.caption;ctl.tick();assert.equal(ctl.live.fields.includes(field),false);
});

test('native title alignment does not move the original quest ornament',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',2),art=page.createEmptyMovieClip('questTitleEndpieces',3);
 const title=page.TitleText=new TextField(page,'TitleText','Futura',28);art._x=597.5;art._y=21;
 for(const align of ['left','center','right']){title.format.align=align;title.textWidth=410;ctl.questEmblems(art);
  assert.equal(art._x,597.5);assert.equal(art._y,21);assert.equal(title.format.align,align);}
});

test('steady journal frames reuse their mask and rails while a moved native panel updates on the next frame',()=>{
 const {host,ctl}=setup(),background=host.createEmptyMovieClip('Background',1);
 background.bounds={xMin:50,yMin:50,xMax:450,yMax:600};
 const rail=host.createEmptyMovieClip('SystemDivider',2);rail.bounds={xMin:500,yMin:50,xMax:504,yMax:600};
 for(let i=0;i<17;i++)ctl.tick();
 const layer=host.__OuroborosOrnaments,mask=layer.__OuroborosSurfaceMaskBackground;
 const skin=layer.__OuroborosArtSystemDivider;let redraws=0,refits=0;
 const clear=mask.clear;mask.clear=function(){redraws++;return clear.apply(this,arguments)};
 const fit=ctl.fitArt;ctl.fitArt=function(holder,box){if(holder===skin)refits++;return fit.call(this,holder,box)};
 for(let i=0;i<4;i++)ctl.tick();assert.equal(redraws,0);assert.equal(refits,0);
 background._x=25;rail._x=30;ctl.tick();assert.equal(redraws,1);assert.equal(refits,1);assert.equal(skin._x,530);
 ctl.tick();assert.equal(redraws,1);assert.equal(refits,1);
});

test('height-animated MCM decorations use vertical rails while the text-bearing title keeps its native control',()=>{
 const {host,ctl}=setup(),panel=host.createEmptyMovieClip('modListPanel',1);
 const top=panel.createEmptyMovieClip('decorTop',1);top.bounds={xMin:0,yMin:0,xMax:8,yMax:260};
 const title=panel.createEmptyMovieClip('decorTitle',2),textHolder=title.createEmptyMovieClip('textHolder',1);
 Object.defineProperty(title,'textHolder',{enumerable:false});textHolder.textField=new TextField(textHolder,'textField','Futura',22);
 const select=title.onPress=()=>44;title._alpha=73;
 for(let i=0;i<12;i++)ctl.tick();
 assert.equal(top.__crArtAsset,'ornate_rail_v');assert.equal(top._alpha,0);
 assert.equal(title.__crArtOwner,undefined);assert.equal(title._alpha,73);nativeCallback(title,'onPress',select);
 assert.equal(textHolder.textField.textColor,0xFFFFFF);assert.equal(textHolder.textField.format.size,18);
});

test('verified journal frame is found after a depth change and hidden between scans without moving native controls',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('QuestJournalFader',1),menu=f.createEmptyMovieClip('Menu_mc',2);
 for(const n of ['QuestsTab','StatsTab','SystemTab'])menu.createEmptyMovieClip(n,10+Object.keys(menu).length);
 const art=menu.createEmptyMovieClip('instanceChangedByPlugin',73);art._x=157.1;art._y=46.3;art.bounds={xMin:0,yMin:0,xMax:965.8,yMax:552.4};art._alpha=71;
 const nativeScroll=menu.onMouseWheel=()=>43;
 for(let i=0;i<17;i++)ctl.tick();assert.equal(art._alpha,0);assert.equal(art.getDepth(),73);
 art._alpha=63;ctl.tick();assert.equal(art._alpha,0);assert.equal(art.__crJournalFrameAlpha,63);
 f.__OuroborosPanel.__crLoaded=false;ctl.live.refreshJournalFrame();assert.equal(art._alpha,63);
 assert.equal(menu.onMouseWheel,nativeScroll);assert.equal(art.hitTestDisable,undefined);
 f.__OuroborosPanel.__crLoaded=true;ctl.live.refreshJournalFrame();assert.equal(art._alpha,0);
 art.bounds.xMax=900;ctl.journalNativeFrame(f);assert.equal(art._alpha,63);assert.equal(ctl.live.nativeJournalFrame,undefined);
 const mask=menu.createEmptyMovieClip('nativeHitMask',-16383);mask._x=157.1;mask._y=46.3;mask.bounds={xMin:0,yMin:0,xMax:965.8,yMax:552.4};
 ctl.journalNativeFrame(f);assert.equal(mask._alpha,100);assert.equal(ctl.live.nativeJournalFrame,undefined);
});

test('MCM title and help plates receive material despite being shorter than the general surface gate',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('ConfigPanelFader',1),panel=f.createEmptyMovieClip('configPanel',1);
 const title=panel.createEmptyMovieClip('titlebar',2),content=panel.createEmptyMovieClip('contentHolder',3),info=content.createEmptyMovieClip('infoPanel',2);
 for(const [parent,w,h] of [[title,366,46],[info,688,45]]) {
  parent.textField=new TextField(parent,'textField','$EverywhereMediumFont',24);
  const art=parent.createEmptyMovieClip('background',1);art.bounds={xMin:0,yMin:0,xMax:w,yMax:h};art._alpha=81;
  const native=parent.onPress=()=>37;ctl.journalChrome(art,'background');
  assert.equal(art.__crArtAsset,'selection_plate');assert.equal(art._alpha,0);
  assert.equal(parent.__OuroborosOrnaments.__OuroborosArtbackground.__crBox.w,w);
  assert.equal(parent.__OuroborosOrnaments.__OuroborosArtbackground.__crBox.h,h);
  assert.equal(parent.textField.format.size,24);nativeCallback(parent,'onPress',native);assert.equal(parent._alpha,100);
 }
 const unrelated=content.createEmptyMovieClip('unrelatedPanel',3),bg=unrelated.createEmptyMovieClip('background',1);bg.bounds={xMin:0,yMin:0,xMax:500,yMax:46};
 ctl.journalChrome(bg,'background');assert.equal(bg.__crArtAsset,undefined);assert.equal(bg._alpha,100);
 const art=title.background;art._alpha=81;delete title.__OuroborosOrnaments;
 failLoads=true;try{ctl.journalChrome(art,'background');assert.equal(art._alpha,81)}finally{failLoads=false}
});

test('MCM decorNormal rail is replaced without recolouring the clickable title or its hit area',()=>{
 const {host,ctl}=setup(),title=host.createEmptyMovieClip('decorTitle',1),textHolder=title.createEmptyMovieClip('textHolder',2);
 textHolder.textField=new TextField(textHolder,'textField','Futura',23);
 const normal=title.createEmptyMovieClip('decorNormal',1);normal.bounds={xMin:0,yMin:0,xMax:6.9,yMax:36};
 const hit=title.createEmptyMovieClip('selectArea',3);hit._alpha=0;const native=title.onPress=()=>27;
 Object.defineProperty(title,'decorNormal',{enumerable:false});for(let i=0;i<9;i++)ctl.tick();
 assert.equal(normal.__crArtAsset,'ornate_rail_v');assert.equal(normal._alpha,0);nativeCallback(title,'onPress',native);
 assert.equal(hit._alpha,0);assert.equal(hit.__crArtOwner,undefined);assert.equal(textHolder.textField.textColor,0xFFFFFF);
});

test('opt-in menu diagnostics report bounded decoration geometry without text or extra discovery',()=>{
 const host=new MovieClip(null,'root',0),messages=[];host.__OuroborosThemeDiagnostic=s=>messages.push(s);
 const driver=host.createEmptyMovieClip('__OuroborosThemeDriver',32000),ctl=new Controller(driver);
 assert.equal(messages.length,2);assert.match(messages[0],/theme=44.*rootURL=quest_journal.swf/);
 for(let i=0;i<70;i++) {
  const art=host.createEmptyMovieClip('background'+i,i+1);art.bounds={xMin:2,yMin:3,xMax:44,yMax:55};
  ctl.live.observeDecoration(art,'candidate');ctl.live.observeDecoration(art,'duplicate');
 }
 assert.equal(messages.length,50);assert(messages.filter(s=>s.startsWith('art=')).every(s=>s.includes('local=2,3,44,55')));
 const decorated=host.createEmptyMovieClip('TitleTextHolder',100);decorated.textField=new TextField(decorated,'textField','Futura',20);decorated.textField.text='PRIVATE QUEST TEXT';
 ctl.live.diagnosticCount=0;ctl.live.observeDecoration(decorated,'contains-text');assert.equal(messages.length,50);
 const off=setup();const plain=off.host.createEmptyMovieClip('background',1);off.ctl.live.observeDecoration(plain,'off');assert.equal(plain.__crDiagnosticOwner,undefined);
});
test('journal tabs keep live labels and one passive frame through focus changes',()=>{
 const {host,ctl}=setup(),tab=host.createEmptyMovieClip('QuestsTab',2);
 tab.textField=new TextField(tab,'textField','Futura',20);tab._currentframe=1;
 const click=tab.onPress=()=>42;
 ctl.engraved.register(tab,'journal');ctl.engraved.tick();
 const frame=tab.__OuroborosReferenceTab37;
 assert(frame.__crLoaded);assert.equal(frame.__crLoader.url,'Ouroboros/reference_tab_r37_r43.swf');
 assert.equal(frame.hitTestDisable,true);assert.equal(tab.__OuroborosEngraved,undefined);
 assert.equal(tab.textField._alpha,100);assert.equal(tab.textField.format.font,'Ouroboros Reference');
 const box={...frame.__crBox};
 for(const state of ['hovered','selected']){tab[state]=true;ctl.engraved.register(tab,'journal');ctl.engraved.tick();
  assert.equal(tab.__OuroborosReferenceTab37,frame);assert.deepEqual({...frame.__crBox},box);
  assert.equal(tab.textField._alpha,100);assert.equal(tab._y,0);nativeCallback(tab,'onPress',click);assert.equal(tab.onPress(),42);
 }
});

test('failed journal frame leaves the original live text readable',()=>{
 const {host,ctl}=setup(),tab=host.createEmptyMovieClip('SystemTab',2);
 tab.textField=new TextField(tab,'textField','Futura',20);tab.textField._alpha=76;
 try{failLoads=true;ctl.engraved.register(tab,'system');ctl.engraved.tick();assert.equal(tab.textField._alpha,76);}finally{failLoads=false;}
});

test('live tab focus retains one proportional frame and never adds a second selector',()=>{
 const {host,ctl}=setup('startmenu');const tab=host.createEmptyMovieClip('QuestsTab',2);
 tab._xscale=210;tab._yscale=43;tab.textField=new TextField(tab,'textField','Futura',20);tab.selected=true;
 const callback=tab.onPress=()=>19;ctl.engraved.register(tab,'journal');ctl.engraved.tick();
 const holder=tab.__OuroborosReferenceTab37;
 assert(holder.__crLoaded);assert.equal(holder.__crLoader.url,'Ouroboros/reference_tab_r37_r43.swf');
 assert.equal(tab.__OuroborosEngraved,undefined);assert.equal(tab.__OuroborosBookSelect,undefined);
 assert.equal(tab.textField._alpha,100);assert.equal(tab.textField.format.font,'Ouroboros Reference');
 const box={...holder.__crBox};
 for(const [selected,hovered] of [[false,false],[false,true],[true,false]]){
  tab.selected=selected;tab.hovered=hovered;ctl.engraved.register(tab,'journal');
  for(let i=0;i<8;i++)ctl.engraved.tick();
  assert.equal(tab.__OuroborosReferenceTab37,holder);assert.equal(holder.hitTestDisable,true);
  assert.equal(JSON.stringify(holder.__crBox),JSON.stringify(box));assert.equal(tab.onPress,callback);assert.equal(tab.onPress(),19);
  assert.equal(tab.textField._alpha,100);assert.equal(tab.__OuroborosBookSelect,undefined);
 }
 const sel=host.createEmptyMovieClip('newSelector',3);sel._xscale=210;sel._yscale=43;
 const fitter=new Controller.Selector48(sel),layer=fitter.layer;
 assert.equal(layer.transform,undefined,'authored metal has no whole-image brightness lift');
 const pieces=Object.values(layer).filter(v=>v instanceof MovieClip&&v._parent===layer);
 assert(pieces.length>=8);for(const p of pieces){assert(p.image.link.startsWith('Control'));const o={x:0,y:0},x={x:1,y:0},y={x:0,y:1};p.image.localToGlobal(o);p.image.localToGlobal(x);p.image.localToGlobal(y);assert(Math.abs(Math.hypot(x.x-o.x,x.y-o.y)-Math.hypot(y.x-o.x,y.y-o.y))<1e-8);}
});

test('System details have no extra well while the left category well is retained',()=>{
 const {host,ctl}=setup(),fader=host.createEmptyMovieClip('SystemFader',2),page=fader.createEmptyMovieClip('Page_mc',1);
 const left=page.createEmptyMovieClip('SystemList',1);left.bounds={xMin:60,yMin:90,xMax:340,yMax:600};
 const right=page.createEmptyMovieClip('SettingsBackground',2);right.bounds={xMin:380,yMin:90,xMax:1200,yMax:600};
 assert.equal(ctl.live.journalWellAllowed(left),true);assert.equal(ctl.live.journalWellAllowed(right),false);
});

for(const direct of [false,true])test('late main-menu rows keep original input and four distinct labels ('+(direct?'direct list':'nested list')+')',()=>{
 const {host,ctl}=setup('startmenu.swf');ctl.engraved.mainMenu();assert.equal(ctl.engraved.entries.length,0);
 const menu=host.createEmptyMovieClip('Menu_mc',2),plates=menu.createEmptyMovieClip('MainRowBackground_mc',2);
 menu.currentState='Main';menu.ShouldProcessInputs=true;
 const list=direct?menu.createEmptyMovieClip('MainList',3):menu.createEmptyMovieClip('MainListHolder',3).createEmptyMovieClip('List_mc',1);
 list.selectedIndex=2;const keys=['continue','new_game','load','quit'],callbacks=[];
 keys.forEach((key,i)=>{
  plates.createEmptyMovieClip('__OuroborosPlate'+key,-16000+i);
  const row=list.createEmptyMovieClip('Entry'+i,-15000+i);row.textField=new TextField(row,'textField','Futura',20);
  row.textField.text=['Continue','New Game','Load','Quit'][i];callbacks.push(row.onPress=()=>i);
 });
 ctl.engraved.mainMenu();ctl.engraved.mainMenu();ctl.engraved.tick();
 assert.equal(ctl.engraved.entries.length,4);
 keys.forEach((key,i)=>{
  const entry=ctl.engraved.entries[i];assert.equal(entry.control,list['Entry'+i]);assert.equal(entry.control.onPress,callbacks[i]);
  assert.equal(entry.holder.__crLoader,undefined,'retired baked lettering must not load');assert.equal(entry.control.textField._alpha,0);
  assert.equal(entry.portal.Label.text,['Continue','New Game','Load','Quit'][i]);assert.equal(entry.portal.Label.format.font,'Ouroboros Reference');
  assert.equal(entry.portal.hitTestDisable,true,'the original native row retains input ownership');
  assert.equal(entry.holder.art.Idle._visible,true);assert.equal(entry.holder.art.Pressed._visible,false);
  assert.equal(entry.holder.art.Glow._alpha>0,i===2);
 });
});

// Fix37: run the actual AS2 wrappers, not a reimplementation of the routing.
test('button audio forwards receiver, arguments and return once and deduplicates nested handlers',()=>{
 const {host,ctl}=setup('startmenu.swf');const menu=host.createEmptyMovieClip('MainList',1);
 const row=menu.createEmptyMovieClip('Entry2',2);let calls=0,seen;const cues=[];host.__OuroborosButtonSound=c=>cues.push(c);
 row.onPress=function(a,b){calls++;seen=[this,a,b];return 731};
 ctl.sounds.register(row);const wrapped=row.onPress;ctl.sounds.register(row);assert.equal(row.onPress,wrapped);
 assert.equal(row.onPress('arg',42),731);assert.equal(calls,1);assert.deepEqual(seen,[row,'arg',42]);assert.deepEqual(cues,['main/load']);
 row.onPress=function(){return 982};ctl.sounds.register(row);assert.equal(row.onPress(),982);
});
test('audio does not swallow callback exceptions or leave nesting locked',()=>{
 const {host,ctl}=setup(),row=host.createEmptyMovieClip('SystemTab',1);const expected=new Error('native failure');
 row.onPress=()=>{throw expected};ctl.sounds.register(row);assert.throws(()=>row.onPress(),e=>e===expected);assert.equal(ctl.sounds.depth,0);
});
test('controller accept edges and independent main/journal routes are preserved',()=>{
 const {host,ctl}=setup(),row=host.createEmptyMovieClip('StatsTab',1);const cues=[];host.__OuroborosButtonSound=c=>cues.push(c);
 let calls=0;row.ProcessUserEvent=()=>++calls;ctl.sounds.register(row);
 row.ProcessUserEvent('Left',true);row.ProcessUserEvent('Accept',false);assert.equal(cues.length,0);
 row.ProcessUserEvent('Accept',true);assert.deepEqual(cues,['journal/general_stats']);assert.equal(calls,3);
 ctl.kind='startmenu.swf';const list=host.createEmptyMovieClip('MainList',2);
 for(const [i,key] of ['continue','new_game','load','quit'].entries()){
  const entry=list.createEmptyMovieClip('Entry'+i,i);assert.equal(ctl.sounds.cue(entry), 'main/'+key);
 }
 const saves=host.createEmptyMovieClip('SaveList',3),save=saves.createEmptyMovieClip('Entry0',1);save.label='Load save';
 assert.equal(ctl.sounds.cue(save),'main/load_save');
});

test('main-menu music waits for visible loaded controls, including the no-saves case',()=>{
 const {host,ctl}=setup('startmenu');let calls=0;host.__OuroborosMainMenuReady=()=>{calls++;return true};
 ctl.sounds.mainReady();assert.equal(calls,0);
 const menu=host.createEmptyMovieClip('Menu_mc',2),list=menu.createEmptyMovieClip('MainList',1);
 const row=list.createEmptyMovieClip('Entry1',1); // New Game exists even with no Continue save.
 menu._totalframes=10;menu._framesloaded=9;ctl.sounds.mainReady();assert.equal(calls,0);
 menu._framesloaded=10;menu._alpha=70;ctl.sounds.mainReady();assert.equal(calls,0);
 menu._alpha=100;list._visible=false;ctl.sounds.mainReady();assert.equal(calls,0);
 list._visible=true;list.listAnimating=true;ctl.sounds.mainReady();assert.equal(calls,0);
 list.listAnimating=false;row.enabled=false;ctl.sounds.mainReady();assert.equal(calls,0);
 row.enabled=true;ctl.sounds.mainReady();assert.equal(calls,1);
});
test('music waits for housing artwork and retries a bridge that was not ready',()=>{
 const {host,ctl}=setup('startmenu');let calls=0;host.__OuroborosMainMenuReady=()=>++calls>1;
 const list=host.createEmptyMovieClip('MainList',1);list.createEmptyMovieClip('Entry1',1);
 const plates=host.createEmptyMovieClip('MainRowBackground_mc',2),plate=plates.createEmptyMovieClip('__OuroborosPlatenew_game',1);
 ctl.sounds.mainReady();assert.equal(calls,0);
 const art=plate.createEmptyMovieClip('__OuroborosEngraved',1);ctl.sounds.mainReady();assert.equal(calls,0);
 art.__crLoaded=true;ctl.sounds.mainReady();assert.equal(calls,1);
 ctl.sounds.mainReady();assert.equal(calls,2); // Failed startup/reused movies can notify again; native owns the once-per-open latch.
});
test('main music supports holder lists and failed art without blocking the menu',()=>{
 const {host,ctl}=setup('startmenu');let calls=0;host.__OuroborosMainMenuReady=()=>{calls++;return true};
 const holder=host.createEmptyMovieClip('MainListHolder',1),list=holder.createEmptyMovieClip('List_mc',1);list.createEmptyMovieClip('Entry1',1);
 const plates=host.createEmptyMovieClip('MainRowBackground_mc',2),plate=plates.createEmptyMovieClip('__OuroborosPlatenew_game',1);
 plate.createEmptyMovieClip('__OuroborosEngraved',1).__crFailed=true;ctl.sounds.mainReady();assert.equal(calls,1);
 ctl.kind='loadingmenu';ctl.sounds.mainReady();assert.equal(calls,1);
});
test('message and quantity buttons keep their native callbacks while sounding a click',()=>{
 for(const kind of ['messagebox','quantitymenu','textentrymenu','levelupmenu','tutorialmenu','dialoguemenu']) {
  const {host,ctl}=setup(kind);const cues=[];host.__OuroborosButtonSound=c=>cues.push(c);
  const row=host.createEmptyMovieClip('AcceptButton',1);let calls=0;
  row.onRelease=function(value){calls++;assert.equal(this,row);return value};ctl.sounds.register(row);
  assert.equal(row.onRelease(42),42);assert.equal(calls,1);assert.equal(cues.length,1);
 }
});

test('journal tracking follows each active flag, independently of highlighted rows',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('QuestsPage',1),list=page.TitleList=page.createEmptyMovieClip('TitleList',2);
 list.entryList=[{text:'Tracked A',active:1},{text:'Untracked selected',active:false},{text:'Tracked B',active:true}];list.selectedEntry=list.entryList[1];list.maxEntries=3;
 const rows=list.entryList.map((_,i)=>{const row=list.createEmptyMovieClip('Entry'+i,i+1);row.itemIndex=i;row.textField=new TextField(row,'textField','Futura',20);row.textField._x=32;row.EquipIcon=row.createEmptyMovieClip('EquipIcon',5);row.EquipIcon.bounds={xMin:3,xMax:23,yMin:2,yMax:22};return row;});
 list.GetClipByIndex=i=>rows[i];ctl.quests.discover(page);
 assert.equal(rows[0].__OuroborosTrackedQuest._visible,true);assert.equal(rows[0].EquipIcon._alpha,0);
 assert.equal(rows[1].__OuroborosTrackedQuest,undefined);assert.equal(rows[2].__OuroborosTrackedQuest._visible,true);
 assert.equal(list.selectedEntry,list.entryList[1]);
 const field=rows[0].textField,marker=rows[0].__OuroborosTrackedQuest;
 assert(marker._x>field._x+field._width,'tracked marker sits beyond the text');
 assert(marker._x+marker.__crBox.w<=332+list.__crQuestWidth59,'marker stays inside the widened row');
 const fitted=[field._x,field._width,marker._x];
 for(let i=0;i<20;i++)ctl.quests.syncList(list);
 assert.deepEqual([field._x,field._width,marker._x],fitted,'refreshes never accumulate padding');
 list.entryList[0].active=false;ctl.quests.syncList(list);
 assert.equal(rows[0].__OuroborosTrackedQuest._visible,false);assert.equal(rows[0].EquipIcon._alpha,100);
 assert.deepEqual([field._x,field._width],fitted.slice(0,2),'untracking does not shift the quest name');
 rows[2].itemIndex=undefined;ctl.quests.syncList(list);assert.equal(rows[2].__OuroborosTrackedQuest._visible,false);
 list.entryList[0].active=true;list.entryList[0].completed=true;ctl.quests.syncList(list);
 assert.equal(rows[0].__OuroborosTrackedQuest._visible,false);assert.equal(rows[0].textField.textColor,0x808080);
});

test('journal objective callbacks preserve native result and handle miscellaneous objective tracking',()=>{
 const {host,ctl}=setup(),list=host.createEmptyMovieClip('objectiveList',1),row=list.createEmptyMovieClip('Entry0',1);
 list.__crQuestListRole='objectives';list.maxEntries=1;row.itemIndex=0;row.textField=new TextField(row,'textField','Futura',18);row.textField._x=30;
 list.GetClipByIndex=i=>i===0?row:undefined;let calls=0;
 const original=list.SetEntry=function(r,data){calls++;r.textField.text=data.text;return 93;};
 ctl.live.presentation(list);
 const data={text:'Talk to the steward',active:true};list.entryList=[data];
 assert.equal(list.SetEntry(row,data),93);assert.equal(calls,1);assert.equal(row.__OuroborosTrackedQuest._visible,true);
 assert.equal(list.__crPresentationSetEntry,original);assert.deepEqual(data,{text:'Talk to the steward',active:true});
 data.failed=true;list.SetEntry(row,data);assert.equal(row.__OuroborosTrackedQuest._visible,false);
});

test('missing quest artwork retains the native tracked indicator',()=>{
 const {host,ctl}=setup(),list=host.createEmptyMovieClip('titles',1),row=list.createEmptyMovieClip('Entry0',1);
 list.__crQuestListRole='titles';row.textField=new TextField(row,'textField','Futura',20);row.EquipIcon=row.createEmptyMovieClip('EquipIcon',2);row.EquipIcon._alpha=67;
 failLoads=true;try{ctl.quests.row(list,row,{text:'A',active:true});}finally{failLoads=false;}
 assert.equal(row.EquipIcon._alpha,67);assert.equal(row.__OuroborosTrackedQuest._visible,false);
});

test('CNO keeps quest callbacks, stacking bounds, fading and native category artwork',()=>{
 const {host,ctl}=setup('hudmenu');
 const hud=host.createEmptyMovieClip('HUDMovieBaseInstance',1),list=hud.createEmptyMovieClip('QuestItemList',2);
 list.entries=[];list._alpha=0;list._visible=false;list._x=10;list._y=90;let calls=0;
 const original=list.AddQuest=function(title){calls++;const q=list.createEmptyMovieClip('quest'+calls,calls);q.Title=q.createEmptyMovieClip('Title',1);q.Title.bounds={xMin:0,xMax:350,yMin:0,yMax:45};q.Title.TitleTextField=new TextField(q.Title,'TitleTextField','Futura',24);q.Title.TitleTextField.text=title;q.Title.TitleTextField._x=70;q.Title.TitleTextField._width=240;q.Title.TitleTextField._y=4;q.Title.EndPiece=q.Title.createEmptyMovieClip('EndPiece',3);q.Title.EndPiece._currentframe=9;q._alpha=23;q._visible=false;this.questItem=q;this.entries.push(q);return 74;};
 const update=list.Update=()=>27,remove=list.RemoveAllQuests=()=>17;
 ctl.quests.scan();assert.equal(list.AddQuest('Civil War'),74);assert.equal(calls,1);
 const q=list.questItem,panel=q.Title.__OuroborosQuestHeading;
 assert.equal(q.Title.TitleTextField.format.font,'Carolingia');
 assert.equal(q._alpha,23);assert.equal(q._visible,false);assert.equal(q.Title.EndPiece._currentframe,9);
 assert.equal(list._alpha,0);assert.equal(list._visible,false);assert.equal(list._x,10);assert.equal(list._y,90);
 assert.equal(list.Update,update);assert.equal(list.RemoveAllQuests,remove);assert.equal(list.__crQuestAddOriginal,original);
 assert.equal(panel,undefined,"HUD titles must not create a custom plate");assert.equal(q.Title.EndPiece._x,240*.4);assert.equal(q.Title.TitleTextField.format.size,33.6);
 ctl.quests.scan();ctl.quests.scan();assert.equal(list.AddQuest('Second'),74);assert.equal(calls,2);
 assert.equal(list.entries[0].Title.__OuroborosQuestHeading,panel);
});

test('HUD without CNO and unrelated inventory rows remain untouched',()=>{
 const {host,ctl}=setup('hudmenu');ctl.quests.scan();
 const list=host.createEmptyMovieClip('InventoryList',1),row=list.createEmptyMovieClip('Entry0',1);row.textField=new TextField(row,'textField','Futura',20);
 ctl.quests.row(list,row,{text:'Equipped sword',active:true});assert.equal(row.__OuroborosTrackedQuest,undefined);
});

test('stock CNO anchor clears the Ouroboros HUD while custom placement is preserved',()=>{
 const {host,ctl}=setup('hudmenu.swf');const hud=host.createEmptyMovieClip('HUDMovieBaseInstance',1),list=hud.createEmptyMovieClip('QuestItemList',1);
 list.entries=[];list.AddQuest=()=>{};list.positionX0=1280*.008;list.positionY0=720*.125;list._alpha=0;
 ctl.quests.cno(list);assert.equal(list._x,4);assert.equal(list._y,302.4);assert.equal(list.positionY0,list._y);assert.equal(list._alpha,0);
 list._x=765;ctl.quests.cno(list);assert.equal(list._x,765);
 const custom=hud.createEmptyMovieClip('custom',2);custom.entries=[];custom.AddQuest=()=>{};custom.positionX0=400;custom.positionY0=140;custom._x=400;custom._y=140;
 ctl.quests.cno(custom);assert.equal(custom._x,400);assert.equal(custom._y,140);
});

test('Orb quest list waits for its layout choice then moves up once without touching fades or custom positions',()=>{
 const {host,ctl}=setup('hudmenu.swf'),hud=host.createEmptyMovieClip('HUDMovieBaseInstance',1);
 ctl.quests.hudLayout();const config=ctl.driver.__OuroborosHUDLayout;config.__crLoaded=false;
 const list=hud.createEmptyMovieClip('QuestItemList',1);
 Object.assign(list,{entries:[],AddQuest:()=>{},positionX0:1280*.008,positionY0:90,_y:90,_alpha:37,_visible:false,maxHeight:576});
 ctl.quests.cno(list);assert.equal(list._y,90);assert.notEqual(list.__crQuestAnchorChecked,true);
 config.art.__OuroborosHUDLayout='orb';config.__crLoaded=true;
 ctl.quests.cno(list);assert.equal(list._x,4);assert.equal(list._y,216);assert.equal(list.positionY0,216);
 assert.equal(list.maxHeight,460.79999999999995);assert.equal(list._alpha,37);assert.equal(list._visible,false);assert.equal(config._visible,false);
 const originalAdd=list.AddQuest;list._y=230;ctl.quests.cno(list);assert.equal(list._y,230);assert.equal(list.AddQuest,originalAdd);
 const custom=hud.createEmptyMovieClip('custom',2);Object.assign(custom,{entries:[],AddQuest:()=>{},positionX0:400,positionY0:140,_x:400,_y:140,maxHeight:500});
 ctl.quests.cno(custom);assert.equal(custom._x,400);assert.equal(custom._y,140);assert.equal(custom.maxHeight,500);
});

test('missing optional layout metadata falls back to the existing bars anchor',()=>{
 const {host,ctl}=setup('hudmenu.swf'),list=host.createEmptyMovieClip('QuestItemList',1);
 Object.assign(list,{entries:[],AddQuest:()=>{},positionX0:1280*.008,positionY0:90});
 failLoads=true;try{ctl.quests.cno(list);}finally{failLoads=false;}
 assert.equal(list._y,302.4);assert.equal(list.__crQuestAnchorChecked,true);
});

test('disabled miscellaneous group does not advertise its child objectives as tracked',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page',1),titles=page.TitleList=page.createEmptyMovieClip('TitleList',1),list=page.ObjectiveList=page.createEmptyMovieClip('objectiveList',2);
 titles.GetClipByIndex=()=>undefined;titles.selectedEntry={formID:0,active:false};
 const row=list.createEmptyMovieClip('Entry0',1);row.itemIndex=0;row.textField=new TextField(row,'textField','Futura',20);
 list.entryList=[{text:'Talk to the steward',active:true}];list.maxEntries=1;list.GetClipByIndex=i=>i===0?row:undefined;
 ctl.quests.discover(page);assert.equal(row.__OuroborosTrackedQuest,undefined);
 titles.selectedEntry.active=true;ctl.quests.syncList(list);assert.equal(row.__OuroborosTrackedQuest._visible,true);
});

test('MCM uses the custom face at native body sizes while Pause text fits fields',()=>{
 const {host,ctl}=setup();const f=host.createEmptyMovieClip('ConfigPanelFader',10);
 const panel=f.createEmptyMovieClip('configPanel',1);panel.label=new TextField(panel,'label','Futura',28);
 ctl.font(panel.label,16);assert.equal(panel.label.format.font,'Ouroboros Reference');assert.equal(panel.label.format.size,28);
 const field=new TextField(host,'longSetting','Futura',28);field._width=130;
 Object.defineProperty(field,'textWidth',{get(){return this.format.size*9}});
 Object.defineProperty(field,'textHeight',{get(){return this.format.size}});
 const before={w:field._width,h:field._height};
 ctl.font(field,16);assert.equal(field.format.font,'Ouroboros Reference');assert(field.textWidth<=field._width-2);
 const fitted=field.format.size;for(let i=0;i<30;i++)ctl.font(field,16);
 assert.equal(field.format.size,fitted);assert.deepEqual({w:field._width,h:field._height},before);
});

test('standard Pause footer is passive, follows its fader and does not cover MCM',()=>{
 const {host,ctl}=setup(),fader=host.createEmptyMovieClip('QuestJournalFader',2),menu=fader.createEmptyMovieClip('Menu_mc',1);
 menu.createEmptyMovieClip('BottomBar',4);ctl.journalPanel(fader,true);
 const footer=fader.__OuroborosFooter;assert(footer&&footer.__crLoaded);assert(fader.__OuroborosEdging.getDepth()>footer.getDepth());assert.equal(footer._y,629);assert.equal(footer.hitTestDisable,true);
 menu._alpha=43;ctl.journalSkinState(fader);assert.equal(footer._alpha,43);
 menu._visible=false;ctl.journalSkinState(fader);assert.equal(footer._visible,false);
 const mcm=host.createEmptyMovieClip('ConfigPanelFader',3);mcm.createEmptyMovieClip('configPanel',1);ctl.journalPanel(mcm,true);assert.equal(mcm.__OuroborosFooter,undefined);
});
test('book cover tiles proportional pieces across the whole surface and fades only its surface',()=>{
 const {host,ctl}=setup(),parent=host.createEmptyMovieClip('Panel',3),surface=parent.createEmptyMovieClip('Surface',1);
 parent._xscale=200;parent._yscale=75;
 surface.Image=surface.createEmptyMovieClip('Image',1);surface.Clip=surface.createEmptyMovieClip('Clip',2);
 host.__OuroborosSurfaceAlpha=30;
 const verify=()=>{
  assert.equal(surface.Image._visible,false);let area=0;
  const pieces=surface.__crBookPiecesR4.filter(p=>p.image._visible);assert(pieces.length>=1);
  for(const piece of pieces){
   assert(Math.abs(piece.image._xscale*2-piece.image._yscale*parent._yscale/100)<1e-8,'global source pixel scale stays uniform');
   assert.equal(piece.image.mask,piece.mask);
   const points=piece.mask.commands.filter(c=>c[0]==='move'||c[0]==='to'),xs=points.map(c=>c[1]),ys=points.map(c=>c[2]);
   const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
   assert(left>=12-1e-8&&right<=372+1e-8&&top>=9-1e-8&&bottom<=209+1e-8);
   area+=(right-left)*(bottom-top);
  }
  assert(Math.abs(area-360*200)<1e-6,'the original interior covers the complete requested surface');
  assert.equal(surface._alpha,70);assert.equal(parent._alpha,100);
 };
 host.__OuroborosFitSurface(surface,12,9,360,200,1111,1416);verify();
 parent._yscale=125;ctl.live.fitSurfaces();verify();
});
test('dialogue adds A Select and one dot before Exit without replacing native input',()=>{
 const {host,ctl}=setup(),menu=host.createEmptyMovieClip('DialogueMenu_mc',1),button=menu.createEmptyMovieClip('ExitButton',1);
 button.CurrentPlatform=1;button.textField=new TextField(button,'textField','Futura',13);button.textField.text='Exit';button.bounds={xMin:180,yMin:210,xMax:300,yMax:234};
 const callback=button.onPress=()=>73;
 for(let i=0;i<8;i++)ctl.dialogueExit(menu);
 assert.equal(menu.__OuroborosSelectHint.key.text,'A');assert.equal(menu.__OuroborosSelectHint.label.text,'· Select');
 assert.equal(button.textField.text,'· Exit');assert.equal(button.onPress,callback);assert.equal(button.onPress(),73);
 assert.equal(menu.__OuroborosSelectHint.hitTestDisable,true);
 button.CurrentPlatform=0;ctl.dialogueExit(menu);assert.equal(menu.__OuroborosSelectHint.key.text,'E');
});
test('quest highlighting retains its native category callback and visible ornament',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',2),art=page.createEmptyMovieClip('questTitleEndpieces',3);
 page.TitleList={selectedEntry:{type:1}};page.onQuestHighlight=function(type){this.TitleList.selectedEntry.type=type;art._currentframe=5;return 83;};
 ctl.live.presentation(page);assert.equal(page.onQuestHighlight(4),83);
 assert.equal(page.TitleList.selectedEntry.type,4);assert.equal(art._currentframe,5);assert.equal(art.getDepth(),3);assert.equal(art._alpha,100);
});


test('quest selector keeps every bitmap piece proportional under unequal native parent scaling',()=>{
 for(const [px,py,ax,ay] of [[100,100,100,100],[210,43,34.5,400],[60,180,140,65],[300,300,23,23]]) {
  const parent=new MovieClip(null,'root',0);parent._xscale=px;parent._yscale=py;
  const art=parent.createEmptyMovieClip('selector',1);art._xscale=ax;art._yscale=ay;art.__OuroborosQuietBorder=true;
  const input=parent.onPress=()=>17;
  const selector=new Controller.Selector48(art);const layer=selector.layer;
  assert.equal(layer.transform.ra,140);assert.equal(layer.transform.ga,140);assert.equal(layer.transform.ba,140);assert.equal(layer._alpha,100);
  assert(Object.values(layer).filter(v=>v instanceof MovieClip&&v._parent===layer).length>=8);
  for(const shell of Object.values(layer).filter(v=>v instanceof MovieClip&&v._parent===layer)) {
   const image=shell.image;assert(image.link.startsWith('Book'));assert.equal(shell.hitTestDisable,true);
   const o={x:0,y:0},x={x:1,y:0},y={x:0,y:1};image.localToGlobal(o);image.localToGlobal(x);image.localToGlobal(y);
   assert(Math.abs(Math.hypot(x.x-o.x,x.y-o.y)-Math.hypot(y.x-o.x,y.y-o.y))<1e-8);
  }
  selector.fit();assert.equal(selector.layer,layer,'unchanged geometry does not rebuild each frame');
  parent._xscale*=1.5;art.__OuroborosFitSelector();assert.notEqual(selector.layer,layer);
  assert.equal(parent.onPress,input);assert.equal(art.onEnterFrame,undefined);
 }
});
test('loading text uses the current semantic size with the reference font',()=>{
 const {host,ctl}=setup('loadingmenu');const field=new TextField(host,'LoadingText','Futura',32);
 ctl.font(field,40);assert.equal(field.format.font,'Ouroboros Reference');assert.equal(field.format.size,18);
});

test('quest title book border stays 40 percent brighter and passive after repeated scale changes',()=>{
 const art=new MovieClip(null,'questHeading',0);art.__OuroborosQuietBorder=true;
 const selector=new Controller.Selector48(art);
 assert.equal(selector.layer.transform.ra,140);
 art._xscale=180;selector.fit();assert.equal(selector.layer.transform.ra,140);
 assert.equal(selector.layer.hitTestDisable,true);assert.equal(art.onPress,undefined);
});

test('enlarged CNO heading clears objectives and repeats do not grow the layout',()=>{
 const {host,ctl}=setup(),item=host.createEmptyMovieClip('quest',1);item.Title=item.createEmptyMovieClip('Title',1);
 item.Title.TitleTextField=new TextField(item.Title,'TitleTextField','Futura',24);const f=item.Title.TitleTextField;f._height=31;f._y=4.7;f._width=236;
 f.format.align='right';
 item.Title.Bracket=item.Title.createEmptyMovieClip('Bracket',2);item.Title.Bracket._alpha=83;
 item.Title.EndPiece=item.Title.createEmptyMovieClip('EndPiece',3);item.Title.EndPiece._x=245;
 item.ObjectiveItemList=[0,1].map(i=>{const o=item.createEmptyMovieClip('objective'+i,4+i);o._y=40+30*i;o.Objective=o.createEmptyMovieClip('Objective',1);o.Objective.textField=new TextField(o.Objective,'textField','Futura',24);return o;});
 assert.equal(ctl.quests.cnoItem(item),true);const ys=item.ObjectiveItemList.map(o=>o._y);
 assert(ys[0]>=f._y+f._height+6);assert(Math.abs(ys[1]-ys[0]-30)<1e-8);assert.equal(item.Title.Bracket._alpha,83);
 for(let i=0;i<60;i++)assert.equal(ctl.quests.cnoItem(item),false);
 assert.deepEqual(item.ObjectiveItemList.map(o=>o._y),ys);assert.equal(f._width,236*1.4);assert.equal(f.format.size,33.6);
 assert.equal(f.format.align,'left');assert.equal(f.next.align,'left');
 f.format.align='right';ctl.quests.cnoItem(item);assert.equal(f.format.align,'left','native format changes invalidate the heading cache');
 const objective=item.ObjectiveItemList[0].Objective.textField;objective.format.align='left';objective.text+=' updated';ctl.quests.cnoItem(item);assert.equal(objective.format.align,'left');
});

test('Fix59 missing-content Yes/No remain inside the safe viewport through 100 native reflows',()=>{
 const {host,ctl}=setup('messagebox');
 const menu=host.createEmptyMovieClip('MessageMenu',1);menu._x=640;menu._y=360;
 menu.messageText=new TextField(menu,'messageText','Futura',20);
 Object.assign(menu.messageText,{_x:-260,_y:-150,_width:520,_height:1000,text:'The following content is not present:\n'+('MissingMod.esp\n'.repeat(30)),textWidth:440,textHeight:900});
 menu.background=menu.createEmptyMovieClip('background',1);menu.background.bounds={xMin:-300,xMax:300,yMin:-320,yMax:320};
 const container=menu.createEmptyMovieClip('Buttons',3);let calls=0;
 const buttons=['Yes','No'].map((name,i)=>{const b=container.createEmptyMovieClip('Button'+i,i+1);b._x=i*160;b.ButtonText=new TextField(b,'ButtonText','Futura',20);Object.assign(b.ButtonText,{text:name,textWidth:60,textHeight:24,_width:70});b.handlePress=()=>name;ctl.layout.register(b);return b;});
 menu.resetDimensions=function(){calls++;container._y+=300;menu.messageText._y=-400;return 71;};
 ctl.layout.register(menu);
 for(let i=0;i<100;i++){
  assert.equal(menu.resetDimensions(),71);ctl.layout.tick();
  const positions=buttons.map(b=>{const r=ctl.promptBounds(b),a={x:r.x,y:r.y},z={x:r.x+r.w,y:r.y+r.h};container.localToGlobal(a);container.localToGlobal(z);assert(a.x>=24&&a.y>=24&&z.x<=1256&&z.y<=696);return [a,z]});
  assert(positions[0][1].x<positions[1][0].x,'Yes and No never overlap');
  assert.equal(buttons[0].handlePress(),'Yes');assert.equal(buttons[1].handlePress(),'No');
 }
 assert.equal(calls,100);assert.equal(menu.__OuroborosMessage,undefined);assert.equal(container.__OuroborosOrnaments,undefined);
 assert(host.__OuroborosOrnaments.__OuroborosMessage.__crLoaded);
 assert(buttons.every(b=>b.__crModalPlate59?.__crLoaded && b.hitArea),'Both complete plates are clickable through native buttons');
});

test('Fix59 quest list grows 25 percent while rows, frame and fonts never accumulate scale',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',1),wrapper=page.createEmptyMovieClip('TitleList_mc',2),list=page.TitleList=wrapper.createEmptyMovieClip('List_mc',1);
 const border=list.createEmptyMovieClip('border',0);border.bounds={xMin:0,yMin:0,xMax:300,yMax:450};border._width=300;
 const row=list.createEmptyMovieClip('Entry0',1);row.textField=new TextField(row,'textField','Futura',20);Object.assign(row.textField,{_x:32,textWidth:240,textHeight:24});
 row.HitRect=row.createEmptyMovieClip('HitRect',2);row.HitRect._width=330;row.onPress=()=>81;
 list.maxEntries=1;list.GetClipByIndex=()=>row;list.entryList=[{text:'Before the Storm',active:true}];row.itemIndex=0;
 page.questDescriptionText=new TextField(page,'questDescriptionText','Futura',22);page.questDescriptionText._x=400;page.questDescriptionText._width=700;
 page.Divider=page.createEmptyMovieClip('Divider',3);page.Divider._x=350;
 ctl.font(row.textField,18);assert.equal(row.textField.format.size,20);
 ctl.quests.discover(page);const fitted=[row.textField._x,row.textField._width,row.textField.format.size,page.Divider._x,page.questDescriptionText._x,page.questDescriptionText._width];
 assert.equal(border._width,375);assert.equal(row.HitRect._width,405);assert.equal(row.textField.format.size,20);assert.equal(page.Divider._x,425);
 assert.equal(page.questDescriptionText._x,475);assert.equal(page.questDescriptionText._width,625);
 for(let i=0;i<100;i++){ctl.quests.discover(page);ctl.font(row.textField,18);ctl.quests.syncList(list);}
 assert.deepEqual([row.textField._x,row.textField._width,row.textField.format.size,page.Divider._x,page.questDescriptionText._x,page.questDescriptionText._width],fitted);
 assert.equal(list._xscale,100);assert.equal(list._yscale,100);assert.equal(row._xscale,100);assert.equal(row.onPress(),81);
});

test('Fix59 discovery and fallback text checks stay bounded on a 600-row menu',()=>{
 const {host,ctl}=setup('inventorymenu');
 const list=host.createEmptyMovieClip('LargeList',1);const rows=[];
 for(let i=0;i<600;i++){const row=list.createEmptyMovieClip('Entry'+i,i+1);row.textField=new TextField(row,'textField','Futura',18);rows.push(row);}
 let walked=0,maxWalked=0;const walk=ctl.walk;ctl.walk=function(...args){walked++;return walk.apply(this,args);};ctl.needsScan=true;
 for(let i=0;i<70;i++){walked=0;ctl.tick();maxWalked=Math.max(maxWalked,walked);assert(walked<=12);}
 assert(rows.every(r=>r.textField.format.font==='Ouroboros Reference'));assert(maxWalked>0);
 let fontCalls=0;const font=ctl.font;ctl.font=function(...args){fontCalls++;return font.apply(this,args);};ctl.live.refreshFields();assert(fontCalls<=12);
});

test('Fix59 tab arrows disappear while platform glyphs and native selection survive',()=>{
 const {host,ctl}=setup(),tab=host.createEmptyMovieClip('QuestsTab',1);
 const markers=tab.createEmptyMovieClip('SelectionIndicatorHolder',2),glyph=tab.createEmptyMovieClip('LeftArrow',3);glyph.__crInputGlyph=true;tab.selected=true;tab.onPress=()=>42;
 for(let i=0;i<20;i++){markers._alpha=100;ctl.layout.markers(tab);assert.equal(markers._alpha,0);assert.equal(glyph._alpha,100);assert.equal(tab.onPress(),42);assert.equal(tab.selected,true);}
});

test('Fix59 journal footer prompts stay clear of perimeter and footer rail',()=>{
 const {host,ctl}=setup(),menu=host.createEmptyMovieClip('Menu_mc',1),bar=menu.createEmptyMovieClip('BottomBar_mc',2),b=bar.createEmptyMovieClip('Select',1);
 b._x=25;b._y=685;b.textField=new TextField(b,'textField','Futura',18);Object.assign(b.textField,{textWidth:100,textHeight:22,_width:100});b.onPress=()=>83;
 ctl.layout.footerPrompt(b);const p=ctl.promptBounds(b);assert(p.x>=68&&p.y>=650&&p.y+p.h<=676);const xy=[b._x,b._y];
 for(let i=0;i<100;i++)ctl.layout.footerPrompt(b);assert.deepEqual([b._x,b._y],xy);assert.equal(b.onPress(),83);
});

test('Fix59 complete book retains proportional corners and dense original centre across wide panels',()=>{
 for(const [w,h] of [[1232,664],[1178,648],[340,510]]){
  const root=new MovieClip(null,'root',0);root._xscale=210;root._yscale=43;const art=root.createEmptyMovieClip('art',1);
  const fit=new Controller.Fitted52(art,'book',true);fit.fit(w,h);const links=[];
  for(const part of Object.values(fit.layer))if(part instanceof MovieClip&&part.image){const p=part.image,o={x:0,y:0},x={x:1,y:0},y={x:0,y:1};p.localToGlobal(o);p.localToGlobal(x);p.localToGlobal(y);assert(Math.abs(Math.hypot(x.x-o.x,x.y-o.y)-Math.hypot(y.x-o.x,y.y-o.y))<1e-7);links.push(p.link);}
  assert(links.length>0);assert(links.every(name=>name==='Book11'),'the backing has no second decorative border');
  const layer=fit.layer;fit.fit(w,h);assert.equal(fit.layer,layer);
 }
});

test('R61 loading tip keeps live platform glyphs inside a separate footer row',()=>{
 const {host,ctl}=setup('loadingmenu');
 const menu=host.createEmptyMovieClip('Menu_mc',1),fader=menu.createEmptyMovieClip('LoadingTextFader',1),tip=fader.createEmptyMovieClip('LoadingText',1);
 fader._x=1388;fader._y=380;fader._xscale=fader._yscale=54;tip._x=-550;tip._y=40;
 tip.textField=new TextField(tip,'textField','Futura',32);const keys=['prevButton','nextButton'].map(n=>{const k=tip.createEmptyMovieClip(n,2);k.bounds={xMin:0,yMin:0,xMax:24,yMax:22};k.onPress=()=>n;return k});
 for(let i=0;i<20;i++){ctl.layout.loading();for(const k of keys){const b=k.getBounds(menu);assert(b.xMin>=633.3333-1e-6&&b.xMax<=1156.6667+1e-6&&b.yMin>=451.6667-1e-6&&b.yMax<465);assert.equal(k._xscale,100);assert.equal(k.stoppedFrame,undefined);assert.equal(k.onPress(),k._name);}}
 const label=ctl.fieldBox(tip.textField,menu);assert(Math.abs(label.x-633.3333)<1e-6&&Math.abs(label.y-243.3333)<1e-6&&Math.abs(label.w-523.3334)<1e-6&&Math.abs(label.h-191.6667)<1e-6);
});

test('Fix59 replaces native objective header rails while preserving localized copy and fallback',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',1),header=page.createEmptyMovieClip('objectivesHeader',2);
 header.bounds={xMin:100,yMin:200,xMax:700,yMax:240};header.textField=new TextField(header,'textField','Futura',20);Object.assign(header.textField,{_x:310,_y:206,_width:180,text:'OBJECTIVES',textWidth:160,textHeight:24});
 ctl.layout.objectiveHeader(header);const skin=page.__OuroborosOrnaments.__OuroborosHeaderobjectivesHeader;
 assert.equal(header._alpha,0);assert(skin.left.__crLoaded&&skin.right.__crLoaded);assert.equal(skin.caption.text,'OBJECTIVES');assert.equal(skin.hitTestDisable,true);
 header.textField.text='ZIELE';ctl.layout.objectiveHeader(header);assert.equal(skin.caption.text,'ZIELE');
 const left=skin.left;for(let i=0;i<20;i++)ctl.layout.objectiveHeader(header);assert.equal(skin.left,left);
 const other=page.createEmptyMovieClip('objectivesHeader2',3);other.bounds={...header.bounds};other.textField=new TextField(other,'textField','Futura',20);Object.assign(other.textField,{_x:310,_y:206,_width:180,text:'OBJECTIVES',textWidth:160,textHeight:24});
 failLoads=true;try{ctl.layout.objectiveHeader(other);assert.equal(other._alpha,100);}finally{failLoads=false}
});

function mainFixture60() {
 const {host,ctl}=setup('startmenu.swf');
 const menu=host.createEmptyMovieClip('Menu_mc',2),plates=menu.createEmptyMovieClip('MainRowBackground_mc',2),list=menu.createEmptyMovieClip('MainList',3);
 menu.currentState='Main';menu.ShouldProcessInputs=true;menu.IsBrowsingSaves=()=>menu.currentState==='SaveLoad';
 list.selectedIndex=0;list.isEnabledIndex=i=>list['Entry'+i].enabled!==false;
 const calls=[];menu.handleInput=function(...args){calls.push({receiver:this,args});return 617};list.handleInput=menu.handleInput;
 ['continue','new_game','load','quit'].forEach((key,i)=>{
  const plate=plates.createEmptyMovieClip('__OuroborosPlate'+key,i+1);plate.bounds={xMin:0,yMin:0,xMax:128,yMax:128};plate._xscale=128.700256;plate._yscale=27.949524;
  const row=list.createEmptyMovieClip('Entry'+i,i+1);row.bounds={xMin:0,yMin:0,xMax:253.44,yMax:55.04};row.textField=new TextField(row,'textField','Futura',20);row.enabled=true;
 });
 ctl.engraved.mainMenu();ctl.engraved.tick();return {host,ctl,menu,plates,list,calls,main:ctl.engraved.main};
}
test('Fix60 vertical navigation translates direction once and preserves native routing and input objects',()=>{
 const {menu,list,calls}=mainFixture60(),path=['native-focus'],details={navEquivalent:'up',code:38,value:'keyDown',extra:73};
 const before={...details};assert.equal(menu.handleInput(details,path,'kept'),617);assert.deepEqual(details,before);
 assert.equal(calls.length,1);assert.equal(calls[0].receiver,menu);assert.equal(calls[0].args[0].navEquivalent,'left');assert.equal(calls[0].args[0].code,37);assert.equal(calls[0].args[0].extra,73);assert.equal(calls[0].args[1],path);assert.equal(calls[0].args[2],'kept');
 menu.currentState='SaveLoad';list.handleInput(details,path);assert.equal(calls[1].args[0],details,'up/down remain save-list input while browsing');
 menu.currentState='MainConfirm';menu.handleInput(details,path);assert.equal(calls[2].args[0],details,'confirmation input is untouched');
 menu.currentState='Main';menu.ShouldProcessInputs=false;menu.handleInput(details,path);assert.equal(calls[3].args[0],details);
});
test('R61 captions keep a fixed position while text follows focus and options, suppress disabled rows and stay clear of save/confirmation panels',()=>{
 const {host,ctl,menu,list,main}=mainFixture60(),caption=main.caption;
 assert.equal(caption.line.text,'Continue your journey');assert.equal(caption._visible,true);assert.equal(caption._x,425);
 list.selectedIndex=1;ctl.engraved.tick();assert.equal(caption.line.text,'The road ahead calls to you');assert.equal(caption._y,650);
 Object.assign(main.config.art,{line0:'Ride, boldly ride',line1:'I have reached these lands but newly',line2:'Sheeted memories of the past',line3:'Out of space — out of time'});
 list.selectedIndex=2;ctl.engraved.tick();assert.equal(caption.line.text,'Sheeted memories of the past');assert.equal(caption._y,650);assert.equal(caption._x,425);
 list.Entry2.enabled=false;ctl.engraved.tick();assert.equal(caption._visible,false);list.Entry2.enabled=true;
 menu.currentState='SaveLoad';ctl.engraved.tick();assert.equal(caption._visible,false);
 for(const state of ['SaveLoad','Settings','DefaultSettingsConfirm','MainConfirm','Main']){
  menu.currentState=state;
  for(let frame=0;frame<20;frame++)ctl.engraved.tick();
  for(const e of ctl.engraved.entries)if(e.main){const b=e.control.getBounds(host),x=55/1.2,y=[387,447,507,627][e.index]/1.2;assert(Math.abs((b.xMin+b.xMax)/2-x-130/1.2)<.001);assert(Math.abs((b.yMin+b.yMax)/2-y)<.001);assert.equal(e.portal._x,x);assert.equal(e.portal._y,y);}
 }
 menu.currentState='MainConfirm';ctl.engraved.tick();assert.equal(caption._visible,false);
 menu.currentState='Main';main.config.art.line2='';ctl.engraved.tick();assert.equal(caption._visible,false,'off option contains empty strings, not fallback text');
 main.config.__crFailed=true;ctl.engraved.tick();assert.equal(caption.line.text,'Remember your path');assert.equal(caption._visible,true);
 const original=caption.line.getTextFormat();ctl.font(caption.line,14);assert.deepEqual(caption.line.getTextFormat(),original,'generic discovery cannot restyle the caption');
});


test('Main focus observer keeps a bounded pulse while native hit boxes stay fixed',()=>{
 Controller.__clock(1000);const {ctl,menu,list}=mainFixture60();
 const entries=ctl.engraved.entries.filter(e=>e.main),selected=entries.find(e=>e.index===0);
 const geometry=()=>entries.map(e=>[e.control._x,e.control._y,e.control._xscale,e.control._yscale,e.node._x,e.node._y,e.node._xscale,e.node._yscale]);
 const fixed=geometry(),centre=e=>{const b=e.holder.__crBox;return[e.holder._x+b.w*e.holder._xscale/200,e.holder._y+b.h*e.holder._yscale/200]};
 const anchor=centre(selected);assert.equal(selected.holder._xscale,100);
 Controller.__clock(1110);ctl.engraved.tick();assert(Math.abs(selected.holder._xscale-110)<.0001);
 Controller.__clock(1220);ctl.engraved.tick();assert.equal(selected.holder._xscale,120);assert(selected.holder.art.Glow._alpha>65);assert.deepEqual(centre(selected),anchor);assert.deepEqual(geometry(),fixed);
 list.Entry2.hovered=true;Controller.__clock(1300);ctl.engraved.tick();Controller.__clock(1520);ctl.engraved.tick();
 assert.equal(entries.find(e=>e.index===2).holder._xscale,120);assert.equal(entries.find(e=>e.index===1).holder._xscale,100);assert.deepEqual(geometry(),fixed);
 menu.currentState='SaveLoad';Controller.__clock(1600);ctl.engraved.tick();Controller.__clock(1820);ctl.engraved.tick();
 assert(entries.every(e=>e.holder._xscale===100&&e.holder._yscale===100));assert.deepEqual(geometry(),fixed);
 menu.currentState='Main';list.Entry2.hovered=false;list.Entry0.enabled=false;Controller.__clock(2000);ctl.engraved.tick();Controller.__clock(2300);ctl.engraved.tick();
 assert.equal(selected.holder._xscale,100,'Disabled Continue cannot pop out');Controller.__clock(1000);
});

test('R20 removes scrollbar arrow controls without hiding the live thumb, track or wheel host',()=>{
 const {host,ctl}=setup(),bar=host.createEmptyMovieClip('ListScrollbar',2);
 const wheel=bar.onMouseWheel=()=>29;
 for(const name of ['upArrow','downArrow','scrollUp','scrollDown','upButton','downButton','up','down']){
  const n=bar.createEmptyMovieClip(name,bar.getNextHighestDepth());const box={...n.bounds};
  for(let frame=0;frame<5;frame++){n._visible=true;n._alpha=100;ctl.journalChrome(n,name.toLowerCase());assert.equal(n._visible,false);assert.equal(n._alpha,0);assert.equal(n.enabled,false);}
  assert.deepEqual(n.bounds,box);assert.equal(n.__OuroborosArt,undefined);
  n._visible=true;n._alpha=100;n.enabled=true;ctl.suppressScrollArrows();
  assert.equal(n._visible,false);assert.equal(n.enabled,false);
 }
 assert.equal(bar._visible,true);assert.equal(bar.onMouseWheel,wheel);assert.equal(bar.onMouseWheel(),29);
 const ordinary=host.createEmptyMovieClip('Up',3);ctl.journalChrome(ordinary,'up');assert.equal(ordinary._visible,true);
 assert.equal(ctl.retiredScrollArrows.length,8,'repeated discovery must not duplicate registrations');
 for(const n of ctl.retiredScrollArrows)n._parent=undefined;
 ctl.suppressScrollArrows();assert.equal(ctl.retiredScrollArrows.length,0);
});

test('portal Settings sits between Load and Quit and returns navigation to the native list',()=>{
 const {menu,list,main}=mainFixture60();list.selectedIndex=2;
 const key=(nav,code)=>({value:'keyDown',navEquivalent:nav,code});
 assert(main.portalInput(key('down',40),menu));assert(main.virtualFocus);
 assert(main.portalInput(key('enter',13),menu));assert(main.prefsOpen());
 const before=main.captions;assert(main.portalInput(key('enter',13),menu));assert.equal(main.captions,!before);
 assert(main.portalInput(key('escape',27),menu));assert(!main.prefsOpen());
 assert(main.portalInput(key('down',40),menu));assert.equal(list.selectedIndex,3);assert(!main.virtualFocus);
 assert(main.portalInput(key('up',38),menu));assert(main.portalInput(key('up',38),menu));assert.equal(list.selectedIndex,2);
});

test('Journal contact shading belongs only to the artwork and retains the configured strength',()=>{
 for(const [depth,alpha] of [[0,0],[1,.48],[2,.72]]){
  const {host,ctl}=setup();host.__OuroborosContactDepth50=depth;
  const row=host.createEmptyMovieClip('ContactTest',6);
  const frame=ctl.loadArt(row,'Fit','journal_frame',{x:0,y:0,w:110,h:50,nativeW:110,nativeH:50},false);
  const surface=ctl.loadArt(row,'Paper','journal_panel',{x:0,y:0,w:110,h:50,nativeW:110,nativeH:50},false);
  assert.equal((frame.art.filters||[]).length,depth?1:0);assert.equal((surface.art.filters||[]).length,0);
  if(depth){assert.equal(frame.art.filters[0].args[3],alpha);ctl.live.passive(frame.art);assert.equal(frame.art.filters.length,1);}
 }
});

test('portal activation retains one owner through load, character selection and confirmations',()=>{
 const {ctl,menu,list,main}=mainFixture60();
 function gem(index){return ctl.engraved.entries.find(e=>e.main&&e.index===index).portal.Gem;}
 for(const [index,states] of [[2,['SaveLoad','CharacterLoad','SaveLoadConfirm']],[1,['Settings','MainConfirm']],[3,['MainConfirm']],[0,['SaveLoad','SaveLoadConfirm']]]){
  menu.currentState='Main';menu.ShouldProcessInputs=true;list.selectedIndex=index;Controller.__clock(1000);ctl.engraved.tick();
  assert.equal(main.portalInput({navEquivalent:'accept',value:'keyDown',code:13},menu),false,'engine still owns activation');
  for(const state of states){menu.currentState=state;Controller.__clock(1300);ctl.engraved.tick();
   assert.equal(main.panelOwner51,index);assert.equal(gem(index)._alpha,100);
   for(const other of [0,1,2,3].filter(i=>i!==index))assert.equal(gem(other)._alpha,0);
  }
  menu.currentState='Main';Controller.__clock(1900);ctl.engraved.tick();assert.equal(main.panelOwner51,-1);
 }
 main.openPrefs();ctl.engraved.tick();assert.equal(main.panelOwner51,4);assert.equal(main.settings.Gem._alpha,100);
 main.closePrefs();ctl.engraved.tick();assert.equal(main.panelOwner51,-1);Controller.__clock(1000);
});

test('all three book pages share one centered fit; a separate MCM restores the exact compact transform',()=>{
 const {host,ctl}=setup(),f=host.createEmptyMovieClip('QuestJournalFader',1),menu=f.createEmptyMovieClip('Menu_mc',2);
 const paper=f.createEmptyMovieClip('__OuroborosPanel',3),edge=f.createEmptyMovieClip('__OuroborosEdging',4);
 menu.iCurrentTab=0;menu.QuestsTab={disabled:false};
 const middle={x:640,y:360};Object.assign(host,{_x:113.2,_y:72.4,_xscale:66.3,_yscale:73.9,__crCompact59:true});
 const baseline=[host._x,host._y,host._xscale,host._yscale];
 for(const h of [paper,edge]){const art=h.createEmptyMovieClip('art',1);art._totalframes=2;art._currentframe=1;art.gotoAndStop=n=>art._currentframe=n}
 const list=menu.createEmptyMovieClip('QuestsFader',6).createEmptyMovieClip('Page_mc',7);
 const corners=()=>[host._x,host._y,host._xscale,host._yscale];
 ctl.layout.compactBook();assert.deepEqual(corners(),baseline);
 paper.__crLoaded=true;
 for(let repeat=0;repeat<5;repeat++){
  ctl.layout.compactBook();assert.equal(host.__OuroborosQuestWide,true);
  const [x,y,sx,sy]=corners();assert.equal(sx,baseline[2]*1.15);assert.equal(sy,baseline[3]*1.15);
  assert(Math.abs(x+middle.x*sx/100-(baseline[0]+middle.x*baseline[2]/100))<1e-7);
  assert(Math.abs(y+middle.y*sy/100-(baseline[1]+middle.y*baseline[3]/100+39.6*baseline[3]/78))<1e-7);
  assert.equal(paper.art._currentframe,2);assert.equal(edge.art._currentframe,2);
  const target={x:24,y:83};list.localToGlobal(target);list.globalToLocal(target);assert.deepEqual(target,{x:24,y:83});
 }
 const wide=corners();
 for(const next of [1,2,1,0,2,0]){menu.iCurrentTab=next;ctl.layout.compactBook();
  assert.deepEqual(corners(),wide);assert.equal(paper.art._currentframe,2);assert.equal(edge.art._currentframe,2);
 }
 for(const next of [undefined,-1,3,'1']){menu.iCurrentTab=next;ctl.layout.compactBook();assert.deepEqual(corners(),baseline);}
 menu.iCurrentTab=0;menu.bTabsDisabled=true;ctl.layout.compactBook();assert.deepEqual(corners(),baseline);assert.equal(edge.art._currentframe,1);
 menu.bTabsDisabled=false;ctl.layout.compactBook();assert(host.__OuroborosQuestWide);
 menu.iCurrentTab=2;menu.bTabsDisabled=true;menu.QuestsTab.disabled=true;
 for(const state of ['Save','Load','Settings','Controls']){
  menu.SystemFader={Page_mc:{currentState:state,__crFolioFit59:true}};ctl.layout.compactBook();assert.deepEqual(corners(),wide);
 }
 const config=host.createEmptyMovieClip('ConfigPanelFader',8);config.createEmptyMovieClip('configPanel',0);
 ctl.layout.compactBook();assert.deepEqual(corners(),baseline);assert.equal(host.__OuroborosQuestWide,false);
 config._visible=false;ctl.layout.compactBook();assert.deepEqual(corners(),wide);assert.equal(edge.art._currentframe,2);
});

test('loaded quest endpieces use the native category, registration and opacity; the original survives loading and custom quests',()=>{
 const {host,ctl}=setup(),page=host.createEmptyMovieClip('Page_mc',1),native=page.createEmptyMovieClip('questTitleEndpieces',3);
 Object.assign(native,{_x:647,_y:98,_xscale:112,_yscale:94,_rotation:7,_alpha:71,_totalframes:11,_currentframe:1});
 page.TitleList={selectedEntry:{type:1}};
 ctl.questEmblems(native);
 const overlay=page.__OuroborosQuestEnds2KquestTitleEndpieces;
 assert(overlay);assert.equal(overlay._visible,false);assert.equal(native._alpha,71);
 const art=overlay.art;Object.assign(art,{_totalframes:11,_currentframe:1});
 art.createEmptyMovieClip('Ornament',100);art.createEmptyMovieClip('BookContainer',1);
 art.gotoAndStop=n=>art._currentframe=n;
 for(let frame=1;frame<=11;frame++){
  native._currentframe=frame;ctl.questEmblems(native);
  assert.equal(native._currentframe,frame);assert.equal(art._currentframe,frame);
  assert.equal(native._alpha,0);assert.equal(overlay._alpha,71);assert(overlay._visible);
  assert.equal(art.BookContainer._visible,false);assert.equal(overlay._rotation,native._rotation);
  assert.equal(overlay._xscale,native._xscale);assert.equal(overlay._yscale,native._yscale);
  const anchor={x:0,y:17.5},fitted={x:0,y:0};native.localToGlobal(anchor);overlay.localToGlobal(fitted);
  assert(Math.hypot(anchor.x-fitted.x,anchor.y-fitted.y)<1e-7);
 }
 native._visible=false;ctl.questEmblems(native);assert.equal(overlay._visible,false);
 page.TitleList.selectedEntry.type=99;ctl.questEmblems(native);assert.equal(native._alpha,71);assert.equal(native._visible,false);
 assert.equal(overlay._visible,false);
});


test('compact choices route D-pad focus while retaining native activation and whole-plate hit areas',()=>{
 const {host,ctl}=setup('messagebox'),menu=host.createEmptyMovieClip('MessageMenu',1);
 menu._x=640;menu._y=360;menu.MessageText=new TextField(menu,'MessageText','Futura',18);
 Object.assign(menu.MessageText,{text:'Return to the main menu?',textHeight:26,textWidth:300});
 const container=menu.createEmptyMovieClip('Buttons',3),calls=[];
 const buttons=['Yes','No'].map((name,i)=>{const b=container.createEmptyMovieClip('Button'+i,i+1);
  b.ButtonText=new TextField(b,'ButtonText','Futura',18);Object.assign(b.ButtonText,{text:name,textWidth:38,textHeight:22,_width:45});
  b.handleInput=function(e){calls.push([name,e.navEquivalent]);return 'native'};
  b.ButtonArt=b.createEmptyMovieClip('ButtonArt',5);ctl.layout.register(b);return b;});
 ctl.layout.register(menu);ctl.layout.modal();const first=JSON.stringify(menu.__crCompactBox);
 assert(menu.__crCompactBox.h<180);assert(menu.__crCompactBox.w<=570);
 assert.equal(buttons[0].handleInput({navEquivalent:'right',value:'keyDown'}),true);
 assert.equal(Controller.__focus.node,buttons[1]);
 assert.equal(buttons[1].handleInput({navEquivalent:'left',value:'keyDown'}),true);
 assert.equal(Controller.__focus.node,buttons[0]);
 assert.equal(buttons[0].handleInput({navEquivalent:'enter',value:'keyDown'}),'native');
 assert.deepEqual(calls,[['Yes','enter']]);
 for(let i=0;i<100;i++)ctl.layout.modal();assert.equal(JSON.stringify(menu.__crCompactBox),first);
 assert(buttons.every(b=>b.ButtonArt._alpha===0 && b.hitArea && b.hitArea._visible===false));
});

test('message choice highlights stay inside the face and never brighten the metal',()=>{
 const {host,ctl}=setup('messagebox'),menu=host.createEmptyMovieClip('MessageMenu',1);
 menu.MessageText=new TextField(menu,'MessageText','Futura',18);
 Object.assign(menu.MessageText,{text:'Continue?',textHeight:24,textWidth:120});
 const b=menu.createEmptyMovieClip('Button0',3);b.toString=()=>'/MessageMenu/Button0';
 b.ButtonText=new TextField(b,'ButtonText','Futura',18);
 Object.assign(b.ButtonText,{text:'Yes',textWidth:38,textHeight:22,_width:45});
 Controller.__focus.node=null;ctl.layout.register(menu);ctl.layout.register(b);ctl.layout.modal();
 const metal=b.__crModalPlate59,face=b.__crModalFace,box=metal.__crBox;
 assert.equal(metal._alpha,82);assert.equal(face._alpha,0);
 for(const mode of ['mouse','gamepad']){
  b.hovered=mode==='mouse';Controller.__focus.node=mode==='gamepad'?b:null;
  ctl.layout.modal();assert.equal(metal._alpha,82);assert.equal(face._alpha,90);
  assert.equal(face.commands.some(c=>c[0]==='line'),false,'highlight must not draw an edge stroke');
  for(const [,x,y] of face.commands.filter(c=>c[0]==='move'||c[0]==='to')){
   assert(x>box.x && x<box.x+box.w);assert(y>box.y && y<box.y+box.h);
  }
 }
 b.hovered=false;Controller.__focus.node=null;ctl.layout.modal();
 assert.equal(metal._alpha,82);assert.equal(face._alpha,0);
 b._visible=false;ctl.layout.modal();assert.equal(face._visible,false);assert.equal(metal._visible,false);
});

test('loading level, live XP and frame stay centred without scaling or restarting the meter',()=>{
 const {host,ctl}=setup('loadingmenu.swf');
 const menu=host.createEmptyMovieClip('Menu_mc',1),group=menu.createEmptyMovieClip('LevelMeterRect',1),bar=group.createEmptyMovieClip('LevelProgressBar',1);
 Object.assign(bar,{_x:124.5,_y:23.9,_currentframe:70,_totalframes:140});
 const frame=bar.createEmptyMovieClip('frame',1);frame._y=0;
 const parts=[2,6,8].map((depth,i)=>{const p=bar.createEmptyMovieClip('fill'+depth,depth);p._x=-88.75+i;p._y=[8.5,8.3,8.5][i];return p});
 const number=group.LevelNumberLabel=new TextField(group,'LevelNumberLabel','Futura',24),label=group.LevelLabel=new TextField(group,'LevelLabel','Futura',18);
 Object.assign(label,{text:'LEVEL',textWidth:52,textHeight:20});Object.assign(number,{text:'24',textWidth:20,textHeight:20});
 for(const digits of ['24','100','999']){
  number.text=digits;number.textWidth=digits.length*10;
  for(let i=0;i<6;i++){
   parts.forEach((p,j)=>p._y=[8.5,8.3,8.5][j]); // native timeline refresh
   ctl.layout.loading();
   assert.equal((label._x+number._x+number._width)/2,bar._x);
   assert.equal(group._x,40);assert.equal(group._y,40);assert.equal(bar._x,150);assert.equal(bar._y,52);
   assert.equal(label._y,number._y);assert(label._y>=0);
   assert(label._y+label._height<bar._y+parts[0]._y);
   assert(parts[0]._y>=-42&&parts[0]._y+12<=4);
   for(const p of parts){assert.equal(p._xscale,100);assert.equal(p._yscale,100);}
   assert.equal(frame._y,0);assert.equal(bar._currentframe,70);assert.equal(bar._totalframes,140);
  }
 }
});
