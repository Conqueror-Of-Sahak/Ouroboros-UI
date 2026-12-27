const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {compileClass,types:{MovieClip}}=require('./as2-title-harness-r17.cjs');
const root=path.resolve(__dirname,'..');
class Color{constructor(clip){this.clip=clip}setTransform(value){this.clip.colour=value}}
function fixture(className,sx,sy,config){
 const raw=fs.readFileSync(path.join(root,'authoring/theme/'+className+'.as'),'utf8').replace(new RegExp(':'+className+'\\b','g'),':Object');
 const scene=new MovieClip(null,'root',0),parent=scene.createEmptyMovieClip('parent',1),art=parent.createEmptyMovieClip('art',1);parent._xscale=sx*100;parent._yscale=sy*100;
 const context={MovieClip,Color,Math,Number,String,Array};vm.createContext(context);vm.runInContext(compileClass(raw,className),context);
 return {art,parent,painter:new context[className](art,config)};
}
function cfg(name){const raw=fs.readFileSync(path.join(root,'authoring/theme/NordicFit43_'+name+'.as'),'utf8');return vm.runInNewContext('('+raw.match(/OuroborosReferenceFitR43\(mc,(.*)\);/)[1]+')')}
function scale(node){let o={x:0,y:0},a={x:1,y:0},b={x:0,y:1};node.localToGlobal(o);node.localToGlobal(a);node.localToGlobal(b);return [Math.hypot(a.x-o.x,a.y-o.y),Math.hypot(b.x-o.x,b.y-o.y)]}
function children(layer){return Object.values(layer).filter(n=>n instanceof MovieClip&&n._parent===layer)}
test('actual R43 fitted frame method compensates unequal native parent transforms',()=>{
 for(const [name,w,h] of [['journal_frame',1232,664],['message_panel',480,300],['selection_plate',324,32],['reference_tab_r37',180,44]])for(const [sx,sy] of [[1,1],[1.4,.7],[.65,1.8],[2.5,2.5]]){
  const config=cfg(name),f=fixture('OuroborosReferenceFitR43',sx,sy,config);f.painter.fit(w,h);const layer=f.art.ArtworkR43,parts=children(layer);assert(parts.length>=8);
  for(const p of parts){const [x,y]=scale(p.image);assert(Math.abs(x-y)<1e-8,`${name}/${p.image.link} distorted ${x}:${y}`);assert.equal(p.enabled,false);assert.equal(p.image.hitTestDisable,true)}
  assert.equal(parts.filter(p=>['TL43','TR43','BL43','BR43'].includes(p.image.link)).length,4);
  f.painter.fit(w,h);assert.equal(f.art.ArtworkR43,layer);
 }
});
test('shallow rectangular corner crops retain their source proportions and rails crop at the end',()=>{
 const config=cfg('selection_plate');assert.equal(config.cx,224);assert.equal(config.cy,160);assert.equal(config.parts.L43[1],12);
 const f=fixture('OuroborosReferenceFitR43',1.9,.4,config);f.painter.fit(324,32);assert(children(f.art.ArtworkR43).some(p=>p.image.mask));
});
test('menu separator samples are uniform despite unequal width and height transforms',()=>{
 for(const vertical of [false,true]){const config={vertical,start:true,iw:vertical?100:466,ih:vertical?50:100,scale:1.4/22};const f=fixture('OuroborosNordicRailR43',.7,1.8,config);f.painter.fit(vertical?20:400,vertical?400:20);for(const p of children(f.art.NordicRailR43)){const [x,y]=scale(p.image);assert(Math.abs(x-y)<1e-8);assert.equal(p.image.hitTestDisable,true)}}
});
