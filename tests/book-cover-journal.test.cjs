// Execute the shipped passive AS2 wrapper with a bounded display-list double.
// This validates transforms and ownership, not Skyrim's renderer.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
class MovieClip {
 constructor(parent,name){Object.assign(this,{_parent:parent,_name:name,_x:0,_y:0,_xscale:100,_yscale:100,_visible:true,commands:[]});}
 createEmptyMovieClip(name){return this[name]=new MovieClip(this,name);}
 localToGlobal(p){for(let q=this;q;q=q._parent){p.x=p.x*q._xscale/100+q._x;p.y=p.y*q._yscale/100+q._y;}}
 globalToLocal(p){const parents=[];for(let q=this;q;q=q._parent)parents.unshift(q);for(const q of parents){p.x=(p.x-q._x)*100/q._xscale;p.y=(p.y-q._y)*100/q._yscale;}}
 clear(){this.commands=[];} lineStyle(...v){this.commands.push(['style',...v]);} moveTo(...v){this.commands.push(['move',...v]);} lineTo(...v){this.commands.push(['line',...v]);}
}
class TextFormat {}
class TextField {
 constructor(parent,name,x=0,y=0){Object.assign(this,{_parent:parent,_name:name,_x:x,_y:y,_width:260,_height:40,textWidth:45,format:{size:30,font:'Carolingia',align:'left'}});parent[name]=this;}
 getTextFormat(){return {...this.format};} setTextFormat(format){Object.assign(this.format,format);}
}
function compile(raw,name){
 const fields=[...raw.slice(0,raw.indexOf('    function '+name+'(')).matchAll(/var (\w+):\w+;/g)].map(m=>m[1]);
 raw=raw.replace(/:(?:MovieClip|TextField|TextFormat|Boolean|Number|String|Object|Void)\b/g,'').replace(/typeof\(value\)=="movieclip"/g,'value instanceof MovieClip');
 const methods=[],pattern=/function\s+(\w+)\s*\(([^)]*)\)\s*\{/g;pattern.lastIndex=raw.indexOf('{')+1;let match;
 while((match=pattern.exec(raw))){let end=pattern.lastIndex,depth=1,quote='',line=false,block=false;
  for(;end<raw.length&&depth;end++){const c=raw[end],n=raw[end+1];if(line){if(c==='\n')line=false;continue;}if(block){if(c==='*'&&n==='/'){block=false;end++;}continue;}if(quote){if(c==='\\'){end++;continue;}if(c===quote)quote='';continue;}if(c==='/'&&n==='/'){line=true;end++;continue;}if(c==='/'&&n==='*'){block=true;end++;continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='{')depth++;if(c==='}')depth--;}
  methods.push({name:match[1],args:match[2],body:raw.slice(pattern.lastIndex,end-1)});pattern.lastIndex=end;
 }
 const constructor=methods.find(m=>m.name===name);
 return `function ${name}(${constructor.args}){${fields.map(f=>`this.${f}=undefined;`).join('')}with(this){${constructor.body}}}\n`+methods.filter(m=>m!==constructor).map(m=>`${name}.prototype.${m.name}=function(${m.args}){with(this){${m.body}}};`).join('\n');
}
const code=compile(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosBookCoverJournal.as'),'utf8'),'OuroborosBookCoverJournal');
function setup(sx=100,sy=100){
 const host=new MovieClip(null,'root');Object.assign(host,{_x:123,_y:87,_xscale:sx,_yscale:sy,__OuroborosQuestWide:true});
 const fader=host.createEmptyMovieClip('QuestJournalFader'),back=fader.createEmptyMovieClip('__OuroborosPanel');
 Object.assign(back,{_x:24,_y:28,_xscale:113,_yscale:93});
 const art=back.createEmptyMovieClip('art'),menu=fader.createEmptyMovieClip('Menu_mc');
 Object.assign(art,{_yscale:652/664*100});
 for(let i=0;i<3;i++){const folio=back.createEmptyMovieClip('__folio59_'+i);Object.assign(folio,{_x:10,_y:49});new TextField(folio,'chapter59',24,14).format.size=14;new TextField(folio,'title59',24,34);}
 const date=new TextField(menu,'DateText',840,55);date._width=200;date.format.size=14;
 const quests=menu.createEmptyMovieClip('QuestsFader'),page=quests.createEmptyMovieClip('Page_mc');
 Object.assign(page,{_x:76.8,_y:86,_xscale:88,_yscale:88,__crFolioFit59:true,__crQuestPage59:true});
 const owner=page.createEmptyMovieClip('TitleList_mc'),list=owner.createEmptyMovieClip('List_mc');owner._x=30;
 const callback=()=>42;owner.onPress=callback;list.mask=list.createEmptyMovieClip('ListMask');
 const layer=page.createEmptyMovieClip('__OuroborosOrnaments'),frame=layer.createEmptyMovieClip('__OuroborosQuestList');
 frame._x=20;frame.__crBox=page.__crQuestBox59={x:20,y:8,w:450,h:546};
 const sandbox={MovieClip,TextField,TextFormat,Math,_root:host,OuroborosBookCoverSurface:class{fit(w,h){this.size=[w,h];}}};
 vm.createContext(sandbox);vm.runInContext(code,sandbox);const wrapper=new sandbox.OuroborosBookCoverJournal(art,false);
 return {host,fader,back,art,menu,date,page,owner,list,frame,wrapper,sandbox,callback};
}
function reference(node){const p={x:node._x,y:node._y};node._parent.localToGlobal(p);let root=node._parent;while(root._parent)root=root._parent;root.globalToLocal(p);return {x:p.x*1.2,y:p.y*1.2};}
function near(a,b){assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);}
test('all three native folio headings and the named date use the clear middle band',()=>{
 for(const scale of [[78,78],[130,130],[175,96]]){
  const q=setup(...scale),formats=[];for(let i=0;i<3;i++)formats.push({...q.back['__folio59_'+i].title59.format});
  q.wrapper.fit(1232,664);
  for(let i=0;i<3;i++){const f=q.back['__folio59_'+i],a=reference(f.chapter59),b=reference(f.title59);near(a.x,256);near(a.y,65.6);near(b.y,62);assert(b.x>=322);assert.deepEqual(f.title59.format,formats[i]);}
  const right={x:q.date._x+q.date._width,y:q.date._y};q.date._parent.localToGlobal(right);q.host.globalToLocal(right);near(right.x*1.2,1271.6);near(right.y*1.2,66.8);assert.equal(q.date.format.size,14);assert.equal(q.date.format.align,'right');
  assert.equal(q.wrapper.headerRule.hitTestDisable,true);assert.equal(q.wrapper.headerRule.enabled,false);
 }
});
test('quest list, its live masks, and separate frame shift together without accumulating',()=>{
 const q=setup(130,130),before=reference(q.owner),frameBefore=reference(q.frame),mask=q.list.mask;
 for(let i=0;i<120;i++)q.wrapper.fit(1232,664);
 near(reference(q.owner).x,before.x+40);near(reference(q.frame).x,frameBefore.x+40);assert.equal(q.owner.onPress,q.callback);assert.equal(q.list.mask,mask);assert.equal(q.owner._xscale,100);assert.equal(q.frame.__crBox,q.page.__crQuestBox59);
 // An original controller refresh may write its baseline back to the owner.
 q.owner._x=30;q.wrapper.fit(1232,664);near(reference(q.owner).x,before.x+40);
 q.host.__OuroborosQuestWide=false;q.wrapper.fit(1232,664);near(q.owner._x,30);near(q.frame._x,20);assert.equal(q.date.format.align,'left');assert.equal(q.wrapper.headerRule._visible,false);
 q.host.__OuroborosQuestWide=true;q.wrapper.fit(1232,664);near(reference(q.owner).x,before.x+40);
});
test('long chapter labels keep native font size and push only the folio title clear',()=>{
 const q=setup(),f=q.back.__folio59_0;f.chapter59.textWidth=135;q.wrapper.fit(1232,664);assert(f.title59._x>=f.chapter59._x+139);assert.equal(f.chapter59.format.size,14);assert.equal(f.title59.format.size,30);
});
test('masked copies, unready lists, lower DateText rows, and unrelated owners remain untouched',()=>{
 const q=setup(),other=q.fader.createEmptyMovieClip('OtherPanel'),copy=other.createEmptyMovieClip('art');
 const clipped=new q.sandbox.OuroborosBookCoverJournal(copy,true);clipped.fit(1178,648);near(q.owner._x,30);near(q.date._x,840);
 const unrelated=new q.sandbox.OuroborosBookCoverJournal(copy,false);unrelated.fit(1232,664);near(q.owner._x,30);
 q.page.__crQuestPage59=false;q.date._y=500;q.wrapper.fit(1232,664);near(q.owner._x,30);near(q.date._x,840);near(q.date._y,500);
});
