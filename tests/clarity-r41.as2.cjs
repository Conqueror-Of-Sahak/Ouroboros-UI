const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {compileClass,types:{MovieClip}}=require('./as2-title-harness-r17.cjs');
const source=fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosReferenceFitR41.as'),'utf8').replace(/:OuroborosReferenceFitR41\b/g,'');
class Color{constructor(c){this.clip=c}setTransform(t){this.clip.colour=t}}
function make(sx,sy,config){
 const root=new MovieClip(null,'root',0),parent=root.createEmptyMovieClip('nativeParent',1),art=parent.createEmptyMovieClip('art',1);
 parent._xscale=sx*100;parent._yscale=sy*100;
 const sandbox={MovieClip,Color,Math,Number,String,Array};vm.createContext(sandbox);vm.runInContext(compileClass(source,'OuroborosReferenceFitR41'),sandbox);
 const painter=new sandbox.OuroborosReferenceFitR41(art,config);return {root,parent,art,painter};
}
function scales(node){const p={x:0,y:0},x={x:1,y:0},y={x:0,y:1};node.localToGlobal(p);node.localToGlobal(x);node.localToGlobal(y);return [Math.hypot(x.x-p.x,x.y-p.y),Math.hypot(y.x-p.x,y.y-p.y)];}
test('actual AS2 frame method preserves carving aspect under unequal native parent scales',()=>{
 for(const [sx,sy]of [[1,1],[1.4,.7],[.65,1.8],[2.5,2.5]]){
  const f=make(sx,sy,{corner:35,edge:12,rw:1563,rh:841,scale:.75,fill:true,frame:true,iw:1254,ih:1254});
  f.art.__OuroborosFitArtwork(1232,664);
  const layer=f.art.ArtworkR41,parts=Object.values(layer).filter(n=>n instanceof MovieClip&&n._parent===layer);
  assert(parts.length>=8);
  for(const p of parts){const [x,y]=scales(p.image);assert(Math.abs(x-y)<1e-8,`${p.image.link} was distorted ${x}:${y}`);assert.equal(p.hitTestDisable,true);assert.equal(p.image.hitTestDisable,true);if(p.image.link==='Detail41'){assert(Math.abs(x-1/3)<1e-8);assert.equal(p.image.colour.ra,52);}}
  f.art.__OuroborosFitArtwork(1232,664);assert.equal(f.art.ArtworkR41,layer,'unchanged dimensions must reuse the fitted display list');
 }
});
test('cropped rails adapt to a narrow selector without flattening corners or intercepting input',()=>{
 const f=make(1.9,.4,{corner:17,edge:9,rw:386,rh:31,scale:.5,fill:false,frame:true,iw:1254,ih:1254});f.painter.fit(324,32);
 const parts=Object.values(f.art.ArtworkR41).filter(n=>n instanceof MovieClip&&n._parent===f.art.ArtworkR41);
 assert(parts.length>8);for(const p of parts){const [x,y]=scales(p.image);assert(Math.abs(x-y)<1e-8);assert.equal(p.enabled,false)}
 assert(parts.some(p=>p.image.mask),'partial rails use clipping');
});
test('footer is proportional under vanilla width and height transforms',()=>{
 const f=make(1232/1280,2,{single:true,scale:.8,rw:1585,edge:5});f.painter.fit(1280,18);
 for(const p of Object.values(f.art.ArtworkR41).filter(n=>n instanceof MovieClip&&n._parent===f.art.ArtworkR41)){const [x,y]=scales(p.image);assert(Math.abs(x-.8)<1e-8);assert(Math.abs(y-.8)<1e-8);}
});
