/* Execute the actual notification controller and fog collector together. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {compileClass,types:{MovieClip,TextField,TextFormat}}=require('./as2-title-harness-r17.cjs');
TextField.prototype.getNewTextFormat=function(){return this.getTextFormat()};
let now=0,nativeCalls=0;
const host=new MovieClip(null,'root',0),hud=host.createEmptyMovieClip('HUDMovieBaseInstance',1),base=hud.createEmptyMovieClip('QuestUpdateBaseInstance',1);
const owner={host,kind:'hudmenu',driver:host.createEmptyMovieClip('driver',32000),live:{passive(n){n.enabled=false;n.hitTestDisable=true}},
 font(f){f.setTextFormat(new TextFormat('Carolingia',f.__crStableSize||18,0xffffff));},fieldBox(){return{x:0,y:0,w:200,h:24}},
 loadArt(parent,name){if(parent[name])return parent[name];const n=parent.createEmptyMovieClip(name,parent.getNextHighestDepth());n.__crLoaded=true;n.__OuroborosComponent=true;n.bounds={xMin:-275,yMin:-50,xMax:275,yMax:50};
  const art=n.createEmptyMovieClip('art',1);art.bounds={...n.bounds};
  const fill=art.createEmptyMovieClip('BookContainer',1);fill.__crSurfaceBox={x:0,y:0,w:550,h:100};fill.__OuroborosStableArt=true;
  art.createEmptyMovieClip('SideFrames',2).__OuroborosFrame=true;art.createEmptyMovieClip('Ornament',3);return n;}
};
const context={MovieClip,TextField,TextFormat,Math,Number,String,Array,isNaN,getTimer:()=>now,_global:{gfx:{io:{GameDelegate:{call(){}}}}},OuroborosTheme:{clip:n=>n instanceof MovieClip,text:n=>n instanceof TextField}};
vm.createContext(context);
for(const name of ['OuroborosFogReveal','OuroborosQuestNotifications'])vm.runInContext(compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/'+name+'.as'),'utf8'),name),context);
const animation=base.createEmptyMovieClip('AnimatedLetter_mc',2);animation.EndPosition=104;animation.Letter_mc=animation.createEmptyMovieClip('Letter_mc',1);animation.Letter_mc.createTextField('LetterTextInstance',1,0,0,200,24);
base.ShowNotification=function(){nativeCalls++;return 91};
let category=0;host.__OuroborosQuestType=()=>category;
const notifications=new context.OuroborosQuestNotifications(owner);notifications.attach(base);
let checks=0;
for(const status of ['Started','Completed','Failed','Updated','Ended'])for(category=0;category<12;category++){
 now+=10000;base._visible=true;assert.equal(base.ShowNotification('A Quest '+category,status,'UIQuest',2,0),91);
 const glyph=base.createEmptyMovieClip('letter0',4);glyph.Letter_mc=glyph.createEmptyMovieClip('Letter_mc',1);glyph.Letter_mc.createTextField('LetterTextInstance',1,0,0,200,24);
 notifications.tick();const panel=base.__OuroborosNoticeEmblems,fog=notifications.fog;
 assert.equal(fog.nodes.length,1);assert.equal(fog.nodes[0].target,panel);assert(panel.mask);
 assert.equal(panel.art.__OuroborosNoticeCopy.NoticeHeading.text,status);
 for(const child of [panel.art.BookContainer,panel.art.SideFrames,panel.art.Ornament,panel.art.__OuroborosNoticeCopy]){
  let p=child;while(p&&p!==panel)p=p._parent;assert.equal(p,panel,'every layer belongs to the masked panel');
 }
 now+=1100;notifications.tick();assert.equal(panel.mask,null);assert.equal(panel._visible,true);
 glyph._alpha=55;notifications.tick();assert(panel.mask,'native timeline exit re-masks the whole panel');assert.equal(panel._alpha,100);
 assert.equal(fog.nodes[0].target,panel);assert.equal(base.__crNoticeExiting,true);
 glyph._alpha=0;notifications.tick();assert.equal(panel._visible,false);assert.equal(panel.mask,null);checks++;
}
assert.equal(nativeCalls,60);assert.equal(checks,60);
base.ShowNotification('Archery','','',0,1);notifications.tick();assert.equal(base.__OuroborosNoticeEmblems._visible,false);
console.log('PASS: 60 actual AS2 quest cases (5 statuses × 12 categories), whole backing/frame/emblem/text masks, native exit visibility, queue calls and non-quest isolation');
