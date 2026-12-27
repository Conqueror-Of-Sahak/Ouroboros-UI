const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const fixture=require('./as2-title-harness-r17.cjs');
test('R20 keeps the main-menu dragon/wordmark visible after the centre title dissolves',()=>{
 const f=fixture();f.advance(24100);f.title.press('key:13');f.advance(700);f.title.release('key:13');f.advance(33);
 assert.equal(f.title.phase,'entering');assert.equal(f.title.pivot._visible,false);assert.equal(f.title.menuLogo._visible,true);
 f.owner.fog.active=false;f.advance(1200);assert.equal(f.title.phase,'menu');f.advance(10000);assert.equal(f.title.menuLogo._visible,true);assert.equal(f.title.menuLogo._alpha,100);
 assert.equal(f.title.menuLogo._x,56/1.2);assert.equal(f.title.menuLogo._y,166/1.2);
 assert.equal(f.title.menuLogo.art._xscale,f.title.menuLogo.art._yscale,'the persistent lettering remains uniformly fitted');
 assert(f.title.menuLogo.art._xscale*388/100<=272/1.2+1e-6);assert(f.title.menuLogo.art._yscale*111/100<=78/1.2+1e-6);
});
test('all three frame materials have both the intro lettering and persistent menu logo',()=>{
 const r=path.join(__dirname,'..'),report=JSON.parse(fs.readFileSync(path.join(r,'docs/qa-still-title-r20/assets.json')));
 for(const [edition,v]of Object.entries(report)){assert(v.texture.includes(edition==='Ultra_Silver'?'material-ultra-silver':edition==='Silver'?'material-crimson-silver':'runtime/10-'));
  for(const file of Object.values(v.files))assert(fs.existsSync(path.join(r,file.path)));}
});
test('R20 has no impact effects or scaling as the new soundtrack plays',()=>{
 const f=fixture();for(let t=0;t<60000;t+=31){const p=f.cues.pose(t);assert.equal(p.y,360);assert.equal(p.scale,1);assert.equal(p.gain,100);assert.equal(p.alpha,100);assert.equal(p.flash,undefined);}assert.equal(f.title.fx,undefined);
});
