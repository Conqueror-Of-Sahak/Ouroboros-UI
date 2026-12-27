// Execute the shipped AS2 geometry and passive ownership code with a bounded
// display-list double. These are portable source tests, not a Skyrim run.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'authoring/book-cover-variants.json')));
function transpile(raw,name){
 const first=raw.search(/(?:static\s+)?function\s+/);
 const fields=[...raw.slice(0,first).matchAll(/var\s+(\w+):\w+;/g)].map(m=>m[1]);
 raw=raw.replace(/:(?:MovieClipLoader|MovieClip|TextField|TextFormat|Boolean|Number|String|Object|Array|Color|Void)\b/g,'')
  .replace(/typeof\((\w+)\)=="movieclip"/g,'($1 instanceof MovieClip)')
  .replace(/typeof\((\w+)\)!="movieclip"/g,'!($1 instanceof MovieClip)');
 const methods=[],rx=/(static\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*\{/g;let match;
 while((match=rx.exec(raw))){let end=rx.lastIndex,depth=1,quote='',line=false,block=false;
  for(;end<raw.length&&depth;end++){const c=raw[end],n=raw[end+1];if(line){if(c==='\n')line=false;continue;}if(block){if(c==='*'&&n==='/'){block=false;end++;}continue;}if(quote){if(c==='\\'){end++;continue;}if(c===quote)quote='';continue;}if(c==='/'&&n==='/'){line=true;end++;continue;}if(c==='/'&&n==='*'){block=true;end++;continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='{')depth++;if(c==='}')depth--;}
  methods.push({static:!!match[1],name:match[2],args:match[3],body:raw.slice(rx.lastIndex,end-1)});rx.lastIndex=end;
 }
 const ctor=methods.find(m=>m.name===name);
 const statics=methods.filter(m=>m.static).map(m=>m.name);
 const body=m=>statics.reduce((s,key)=>s.replace(new RegExp(`(?<![\\w.])${key}\\s*\\(`,'g'),`${name}.${key}(`),m?.body||'');
 return `function ${name}(${ctor?.args||''}){${fields.map(f=>`this.${f}=undefined;`).join('')}with(this){${body(ctor)}}}\n`+
 methods.filter(m=>m!==ctor).map(m=>`${name}${m.static?'':'.prototype'}.${m.name}=function(${m.args}){${m.static?body(m):`with(this){${body(m)}}`}};`).join('\n');
}
function setup(){
 const requests=[],colours=[];
 class MovieClip{
  constructor(parent,name,depth=0){Object.assign(this,{_parent:parent,_name:name,_depth:depth,_x:0,_y:0,_xscale:100,_yscale:100,_alpha:100,_visible:true,commands:[],next:1});}
  createEmptyMovieClip(name,depth){const c=new MovieClip(this,name,depth);this[name]=c;return c;}
  attachMovie(symbol,name,depth){const c=this.createEmptyMovieClip(name,depth);c.symbol=symbol;return c;}
  removeMovieClip(){if(this._parent)delete this._parent[this._name];}
  getNextHighestDepth(){return this.next++;}getDepth(){return this._depth;}
  localToGlobal(p){for(let q=this;q;q=q._parent){p.x=p.x*q._xscale/100+q._x;p.y=p.y*q._yscale/100+q._y;}}
  globalToLocal(p){const a=[];for(let q=this;q;q=q._parent)a.unshift(q);for(const q of a){p.x=(p.x-q._x)*100/q._xscale;p.y=(p.y-q._y)*100/q._yscale;}}
  clear(){this.commands=[];}beginFill(...x){this.commands.push(['fill',...x]);}beginGradientFill(...x){this.commands.push(['gradient',...x]);}
  moveTo(...x){this.commands.push(['move',...x]);}lineTo(...x){this.commands.push(['line',...x]);}endFill(){}lineStyle(){}
  setMask(mask){this.mask=mask;}
 }
 class MovieClipLoader{addListener(l){this.listener=l;}loadClip(url,target){requests.push({url,target,listener:this.listener});}}
 class Color{constructor(target){this.target=target;}setTransform(value){colours.push({target:this.target,value});}}
 class TextField{}class TextFormat{}
 const host=new MovieClip(null,'root');host._xscale=host._yscale=120;
 const sandbox={Math,MovieClip,MovieClipLoader,Color,TextField,TextFormat,_root:host};vm.createContext(sandbox);
 for(const name of ['OuroborosBookCoverData','OuroborosBookCoverFrameRaster','OuroborosBookCoverRaster','OuroborosBookCoverSurface','OuroborosBookCoverJournal','OuroborosBookCoverLoading']){
  const raw=fs.readFileSync(path.join(root,'authoring/theme',name+'.as'),'utf8');vm.runInContext(transpile(raw,name),sandbox);
 }
 return {host,sandbox,MovieClip,requests,colours,F:sandbox.OuroborosBookCoverFrameRaster};
}
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('actual AS2 assembled corners use the common panel scale and exact anchors',()=>{
 const {F}=setup(),surface=catalog.frameFamily.surfaces.wide;
 for(const [w,h]of [[1642.9333333333,865],[1516,800],[1280,720],[910,480]]){
  const g=F.geometry('wide',w,h,1,0),s=Math.min(w/surface.referenceSize[0],h/surface.referenceSize[1]);
  assert.equal(g.kind,'assembled');assert.equal(g.corners.length,4);assert.equal(g.rails.length,4);
  for(const p of g.corners){const a=surface.assembly.corners[p.name];near(p.k,a.referenceScale*s);near(p.w/p.h,a.sourceRect[2]/a.sourceRect[3]);near(p.x,p.name.includes('Right')?w-p.w:0);near(p.y,p.name.startsWith('bottom')?h-p.h:0);}
  for(const p of g.rails){const a=surface.assembly.rails[p.side];assert.equal(p.nodes.length,4);near(p.nodes[1][2],a.referenceThickness*s);near(p.nodes[2][2],a.referenceThickness*s);assert.equal(p.profile.length,a.profileRgba.length);assert(p.nodes[3][0]>=p.nodes[2][0]);}
 }
});
test('fixed binding material masks preserve the audited source polygons',()=>{
 const {F,host}=setup();
 for(const role of ['upper','party','footer','compact']){
  const d=catalog.frameFamily.surfaces[role],g=F.geometry(role,...d.referenceSize,1,0),mask=host.createEmptyMovieClip(role,1);
  F.mask(mask,g,1.7,.8);const points=mask.commands.filter(c=>c[0]==='move'||c[0]==='line');
  assert.equal(points.length,d.materialClip.points.length+1);
  d.materialClip.points.forEach((p,i)=>{near(points[i][1],(g.x+(p[0]-d.sourceRect[0])*g.k)/1.7);near(points[i][2],(g.y+(p[1]-d.sourceRect[1])*g.k)/.8);});
 }
});
test('dynamic corner scale stays uniform and clamps only to fit opposing corners',()=>{
 const {F}=setup();
 for(const [w,h,spare]of [[480,300,16],[780,100,16],[80,25,0],[260,420,4]]){
  const g=F.geometry('dynamic-dialogue',w,h,1,spare);assert.equal(g.kind,'dynamic');
  assert(g.box.x>=-spare);assert(g.box.y>=-spare);
  for(const c of g.corners)near(c.w/c.h,c.source[2]/c.source[3]);
  assert(g.corners[0].w+g.corners[1].w<=g.box.w+1e-8);
  assert(g.corners[0].h+g.corners[2].h<=g.box.h+1e-8);
  for(const r of g.rails)assert.equal(r.nodes.length,2);
 }
});
test('authored-dark material has no RGB transform and keeps constant crop density',()=>{
 const {host,sandbox,colours}=setup(),target=host.createEmptyMovieClip('material',1);
 const renderer=new sandbox.OuroborosBookCoverRaster(target,{material:[1728,910]});
 renderer.fit(240,50,'material');const scale=renderer.layer.image._xscale;
 renderer.fit(600,360,'material');near(renderer.layer.image._xscale,scale);near(renderer.layer.image._xscale,renderer.layer.image._yscale);
 assert.equal(colours.length,0);assert.equal(renderer.layer.image.symbol,'Material');
});
test('theme selection is whitelisted, frame loads once, and stale material callbacks are ignored',()=>{
 const {host,sandbox,requests}=setup(),target=host.createEmptyMovieClip('surface',1);
 host.__OuroborosBookCoverTheme='../../old-cover';host.__OuroborosSurfaceAlpha=85;
 const surface=new sandbox.OuroborosBookCoverSurface(target,'wide','all');surface.fit(900,500);
 assert.equal(surface.selected(),'carved-walnut');assert.equal(requests.length,2);
 assert.equal(requests[0].url,'Ouroboros/book-covers/carved-walnut.swf');
 assert.equal(requests[1].url,'Ouroboros/book-covers/shared-silver-frame.swf');
 near(surface.paper._alpha,85);near(target._alpha,100);near(surface.frame._alpha,100);
 surface.fit(900,500);assert.equal(requests.length,2);
 host.__OuroborosBookCoverTheme='moss-emerald';surface.fit(900,500);assert.equal(requests.length,3);
 const fits=[];requests[0].target.__OuroborosFitArtwork=()=>fits.push('stale');
 requests[2].target.__OuroborosFitArtwork=(w,h,role)=>fits.push([w,h,role]);
 requests[0].listener.onLoadInit(requests[0].target);assert.equal(surface.loaded,false);assert.equal(fits.length,0);
 requests[2].listener.onLoadInit(requests[2].target);assert.equal(surface.loaded,true);
 assert.deepEqual(fits,[[900,500,'material']]);assert.equal(surface.paper.commands.length,0);
 assert.equal(requests.filter(r=>r.url.includes('shared-silver-frame')).length,1);
});
test('loading replaces the exact reveal owner and never recreates its controller',()=>{
 const {host,sandbox,requests}=setup(),old=host.createEmptyMovieClip('LoadingOuterFrameR42',2),paper=host.createEmptyMovieClip('BlackR42',1);
 const driver=()=>17;host.onEnterFrame=driver;old._alpha=37;old.savedMask={id:'original'};old.setMask(old.savedMask);
 const cover=new sandbox.OuroborosBookCoverLoading(paper);
 const request=requests.find(r=>r.url.endsWith('/shared-silver-frame.swf'));assert(request);assert.equal(request.target,old);assert.equal(old._depth,2);assert.equal(host.onEnterFrame,driver);assert.equal(old.mask,old.savedMask);
 old.__OuroborosFitArtwork=(w,h,role)=>{old.lastFit=[w,h,role];};request.listener.onLoadInit(old);cover.fit();
 assert.equal(old._visible,true);assert.deepEqual(old.lastFit,[1280,720,'wide']);assert.equal(host.onEnterFrame,driver);assert.equal(old._alpha,37);
 assert.equal(requests.filter(r=>r.url.endsWith('/shared-silver-frame.swf')).length,1);
});
test('journal suppresses only old edge art and reuses its live owner',()=>{
 const {host,sandbox}=setup();host.__OuroborosQuestWide=true;
 const fader=host.createEmptyMovieClip('QuestJournalFader',1),panel=fader.createEmptyMovieClip('__OuroborosPanel',1),art=panel.createEmptyMovieClip('art',1);
 const edge=fader.createEmptyMovieClip('__OuroborosEdging',4),old=edge.createEmptyMovieClip('art',1),well=fader.createEmptyMovieClip('internalWell',2);edge._alpha=63;
 const journal=new sandbox.OuroborosBookCoverJournal(art,false);journal.fit(1232,664);
 assert.equal(old._visible,false);assert.equal(well._visible,true);assert.equal(edge._alpha,63);assert(edge.__OuroborosBookFrame);const frame=edge.__OuroborosBookFrame;
 journal.fit(1232,664);assert.equal(edge.__OuroborosBookFrame,frame);assert.equal(frame._parent,edge);
 assert.equal(journal.cover.mode,'material');assert.equal(frame.__bookFrame.mode,'frame');
});
