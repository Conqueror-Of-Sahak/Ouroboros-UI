const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const web=require('./web-path.cjs');

test('liquid loads baked artwork without unsupported runtime canvas pixel operations',()=>{
 const source=fs.readFileSync(path.join(web,'liquid-view.js'),'utf8');
 assert.doesNotMatch(source,/\b(?:getImageData|putImageData)\s*\(|\.filter\s*=|getContext\(['"](?:webgl|webgpu)/);
 for(const name of ['orb-health','body-health','body-magicka','body-stamina','glow-magicka','glow-stamina']){
  const png=fs.readFileSync(path.join(web,'assets','hud-liquid-'+name+'-v042.png'));
  assert.equal(png.subarray(1,4).toString(),'PNG');assert(png.length>10000);
 }
});

test('production HUD uses no SVG masks or gradient strokes that fail in the game renderer',()=>{
 const h=require('./harness.cjs')(web);
 const markup=fs.readFileSync(path.join(web,'index.html'),'utf8')+
   h.ids.get('orb-display').innerHTML+h.ids.get('journal-materials').innerHTML+h.ids.get('orb-end-fittings').innerHTML;
 assert.doesNotMatch(markup,/<mask\b|\bmask="|\bpathLength=|stroke="url\(/i);
 assert.doesNotMatch(fs.readFileSync(path.join(web,'hud-design.css'),'utf8'),/(?:^|[;{])\s*(?:-webkit-)?mask\s*:/m);
});

test('all six options resolve real shipped art, and orb clearance is not a CSS fragment reference',()=>{
 const h=require('./harness.cjs')(web);
 for(const layout of ['bars','orb'])for(const character of ['dragon','paladin','kawa']){
  h.ctx.OuroborosHUD.setOptions({layout,character});
  const image=h.ids.get('avatar');
  assert.ok(fs.statSync(path.join(web,image.src)).size>10000);
  if(layout==='orb')assert.deepEqual([image.style.left,image.style.top,image.style.width,image.style.height],['0px','0px','332px','392px']);
 }
});

test('zero, short and full resource bands have finite explicit geometry without repeated dashes',()=>{
 const h=require('./harness.cjs')(web),band=h.ctx.OuroborosHUDDesign.arcBand;
 for(const [radius,width,start,end] of [[116,14,-133,133],[132,11,-121,121]]){
  assert.equal(band(radius,width,start,start),'');
  for(const value of [.001,.25,.5,.999,1]){
   const d=band(radius,width,start,start+(end-start)*value);
   assert.ok(d.endsWith(' Z'));assert.equal((d.match(/ A/g)||[]).length,4);
   assert.doesNotMatch(d,/NaN|Infinity/);
   const numbers=d.match(/-?\d+(?:\.\d+)?/g).map(Number);
   assert.ok(numbers.every(n=>Number.isFinite(n)&&Math.abs(n)<600));
  }
 }
});
