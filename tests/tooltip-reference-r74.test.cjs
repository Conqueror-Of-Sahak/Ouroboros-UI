/* Executes the shipping tooltip compositor against unchanged reference art.
   This is a DOM/source geometry check, not browser rendering. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const script=read('PC-Preview/concept-tooltip-r63.js');
class Element {
 constructor(tag){this.tagName=tag;this.attrs={};this.dataset={};this.children=[];this.parentNode=null;}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v);}
 append(...nodes){for(const n of nodes){n.remove();n.parentNode=this;this.children.push(n);}}
 prepend(n){n.remove();n.parentNode=this;this.children.unshift(n);}
 remove(){if(this.parentNode){const a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null;}}
 querySelector(selector){
  if(selector===':scope > .tooltip63-art')return this.children.find(n=>n.attrs.class==='tooltip63-art');
  if(selector==='defs')return this.children.find(n=>n.tagName==='defs');
  throw Error('Unexpected selector: '+selector);
 }
}
function walk(node){return [node,...node.children.flatMap(walk)];}
function runtime({missing=[],defer=false}={}){
 const requested=[],pending=[],errors=[],listeners={},observers=[];let sharedFrames=0;
 const document={readyState:'loading',documentElement:{dataset:{}},fonts:{ready:Promise.resolve()},
  createElementNS:(_,tag)=>new Element(tag),getElementById:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
 const window={addEventListener:(event,fn)=>listeners[event]=fn,OuroborosNordicFrame71:{attach:()=>sharedFrames++}};
 class Image {
  set src(url){requested.push(url);const settle=()=>{
   const file=path.resolve(root,'PC-Preview',url);
   if(missing.some(s=>url.includes(s))||!fs.existsSync(file))this.onerror();else this.onload();
  };if(defer)pending.push(settle);else queueMicrotask(settle);}
 }
 const context={window,document,Image,Promise,Map,console:{error:e=>errors.push(String(e))},
  requestAnimationFrame:()=>1,MutationObserver:class{constructor(fn){observers.push(fn);}observe(){}},ResizeObserver:class{observe(){}}};
 vm.runInNewContext(script.replace(/\n\}\)\(\);\s*$/,'\nwindow.__test={D,assetURL,compactShell79,framePieces79,referenceUnit79,init,ready};\n})();'),context);
 assert(window.__test,'fixture must execute the complete shipping module');
 return {...window.__test,requested,pending,errors,listeners,observers,sharedFrames:()=>sharedFrames};
}
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const manifest=JSON.parse(read('authoring/gem-tooltip-frames-r79.json'));
test('active tooltip loads the four supplied PNGs unchanged in native and preview',async()=>{
 const r=runtime();await r.init();assert.equal(await r.ready,true);assert.equal(r.requested.length,4);
 assert.deepEqual(JSON.parse(JSON.stringify(r.D)),manifest);
 for(const spec of Object.values(manifest.tiers))for(const owner of spec.shippingOwners)assert.equal(digest(path.join(root,owner)),spec.sha256);
 assert(r.requested.every(url=>url.includes('r79/tooltips-gem/')));
});
test('slim shells preserve original corner and gem proportions for short and tall cards',()=>{
 const r=runtime();
 for(const spec of Object.values(r.D.tiers))for(const [w,h,unit]of [[140,90,.6],[264,207,1],[310,580,1],[560,880,1.95]]){
  const shell=r.framePieces79(spec,w,h,unit);assert(shell.pieces.length>8&&shell.pieces.length<=256);
  assert(shell.pieces.some(p=>p.part==='corner'));assert(shell.pieces.some(p=>p.part==='top-rail'));
  for(const p of shell.pieces){const [sx,sy,sw,sh]=p.source,[x,y,pw,ph]=p.target;
   assert(sw>0&&sh>0&&pw>0&&ph>0);assert(sx>=0&&sy>=0&&sx+sw<=1448&&sy+sh<=1086);
   assert(x>=-.001&&y>=-.001&&x+pw<=w+.001&&y+ph<=h+.001);
   assert(Math.abs(sw/sh-pw/ph)<1e-7,'frame details must not stretch with content');
  }
  const host=new Element('div'),record=r.D.frames[spec.tier]||Object.values(r.D.frames).find(f=>f.asset===spec.asset);
  const svg=r.compactShell79(host,record,w,h,unit),nodes=walk(svg);
  assert.equal(svg.attrs['data-frame-owner'],'supplied-gem79');assert.equal(svg.dataset.dividers79,'title-only');
  assert.equal(nodes.filter(n=>n.tagName==='image').length,shell.pieces.length);
  for(const image of nodes.filter(n=>n.tagName==='image')){assert.equal(image.attrs.href,r.assetURL(spec.asset));assert.equal(image.attrs.width,'1448');assert.equal(image.attrs.height,'1086');}
  assert.equal(nodes.filter(n=>n.attrs['data-tooltip63-ground']==='true').length,1);
  assert.equal(nodes.find(n=>n.attrs['data-tooltip63-ground']==='true').attrs['fill-rule'],'nonzero');
 }
});
test('rarity switches retain the supplied gem color without stacking old shells',()=>{
 const r=runtime(),host=new Element('div');let previous=null;
 for(const name of ['common','uncommon','rare','exquisite','gold','common']){
  const record=r.D.frames[name],svg=r.compactShell79(host,record,264,207,1);
  assert.equal(host.children.length,1);assert.equal(svg.dataset.rarity,name);
  assert(walk(svg).filter(n=>n.tagName==='image').every(n=>n.attrs.href===r.assetURL(record.asset)));
  assert.equal(r.compactShell79(host,record,264,207,1),svg,'unchanged card uses cached geometry');
  if(previous&&svg!==previous)assert.equal(previous.parentNode,null);previous=svg;
 }
 const resized=r.compactShell79(host,r.D.frames.common,300,550,1);assert.notEqual(resized,previous);assert.equal(host.children.length,1);
 assert.equal(r.sharedFrames(),0);
});
test('opaque shaped interior survives a missing frame without reviving hidden cards',async()=>{
 const r=runtime({missing:['tooltips-gem/rare.png'],defer:true}),host=new Element('div'),svg=r.compactShell79(host,r.D.frames.rare,264,207,1);
 const ground=walk(svg).filter(n=>n.attrs['data-tooltip63-ground']==='true');assert.equal(ground.length,1);assert.equal(ground[0].attrs.fill,'#171714');assert(ground[0].attrs.d.length>100);
 const init=r.init();for(const settle of r.pending)settle();await init;assert.equal(await r.ready,false);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(svg.dataset.ready,'false');assert(r.errors.length>0);assert.equal(host.children.length,1);
 assert.equal(typeof r.listeners['ouroboros-route-changed'],'function');assert.equal(typeof r.listeners.resize,'function');
});
test('native tooltip uses the gem painter while content owns the single title divider',()=>{
 const native=read('native/GridInventory/src/ui/OuroborosItemTooltip.cpp'),ground=native.split('void Ground(',2)[1].split('\nvoid Text(',1)[0];
 assert(ground.includes('OuroborosTooltipStyle79::PaintFrame'));assert(read('native/GridInventory/src/ui/OuroborosTooltipStyle79.h').includes('OuroborosGemTooltipFrames79::Paint')); assert(!ground.includes('OuroborosApprovedReference79'));
 const header=read('native/GridInventory/src/ui/OuroborosGemTooltipFrames79.h');assert(header.includes('1448')&&header.includes('1086'));assert(header.includes('DividerPieces'));
});
