const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const {catalogue,frameFamily,themes,defaults,contracts,fit,draw,materialSource,fixedLayout,dynamicLayout}=require('../PC-Preview/book-cover-backgrounds.js');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'authoring/book-cover-variants.json'),'utf8'));
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
function assetMatches(asset){const bytes=fs.readFileSync(path.join(root,asset.asset));assert.equal(bytes.subarray(1,4).toString(),'PNG');assert.equal(bytes.readUInt32BE(16),asset.width);assert.equal(bytes.readUInt32BE(20),asset.height);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),asset.sha256,asset.asset);}

test('seven generated dark materials share two foreground silver assets at natural exposure',()=>{
 assert.deepEqual(catalogue,manifest,'the offline preview embeds the exact authoritative contract');
 assert.equal(manifest.version,3);assert.equal(themes.length,7);assert.equal(new Set(themes.map(t=>t.id)).size,7);
 assert.equal(defaults.theme,'carved-walnut');assert.equal(defaults.brightness,1);assert.equal(defaults.frameBrightness,1);
 assert.equal(manifest.rendering.upperMaterialAlpha,.8);assert.deepEqual(manifest.rendering.upperMaterialFeather,[72,12]);
 assert.deepEqual(Object.keys(frameFamily.assets),['wide','bindings']);
 for(const asset of Object.values(frameFamily.assets))assetMatches(asset);
 for(const theme of themes){const v=contracts[theme.id];assetMatches(v.material);assert.match(v.material.asset,/-material\.png$/);assert.deepEqual(v.material.sourceRect,[0,0,v.material.width,v.material.height]);assert(!v.assets&&!v.surfaces,'old per-theme ornamental covers are not active');if(v.crest)assetMatches(v.crest);}
});

test('upper, party, footer and compact each retain the complete alpha frame at uniform scale',()=>{
 for(const role of['upper','party','footer','compact'])for(const scale of[.665158,1,1.495]){
  const s=frameFamily.surfaces[role],r={x:-31,y:7,w:s.referenceSize[0]*scale,h:s.referenceSize[1]*scale},layout=fixedLayout(role,r),p=layout.piece;
  assert.deepEqual([p.sx,p.sy,p.sw,p.sh],s.sourceRect);close(p.sw/p.sh,p.w/p.h);
  assert(p.x>=r.x-1e-6&&p.y>=r.y-1e-6&&p.x+p.w<=r.x+r.w+1e-6&&p.y+p.h<=r.y+r.h+1e-6);
  assert.equal(layout.points.length,s.materialClip.points.length);
  for(const[x,y]of layout.points)assert(x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h,'material is contained inside this exact frame');
 }
});

test('wide frame keeps four complete proportional corners and clean tapered profiles at both panel sizes',()=>{
 for(const[w,h]of[[1642.9333333333,865],[1516,800],[1263.3333333333,666.6666666667]]){
  const layout=fixedLayout('wide',{x:0,y:0,w,h},.25),s=Math.min(w/1642.9333333333,h/865),corners=layout.parts.filter(p=>p.kind==='corner'),rails=layout.parts.filter(p=>p.kind==='continuation');
  assert.equal(corners.length,4);assert.equal(rails.length,4);
  for(const p of corners){const declared=frameFamily.surfaces.wide.assembly.corners[p.name];assert.deepEqual([p.sx,p.sy,p.sw,p.sh],declared.sourceRect);close(p.w/p.sw,p.h/p.sh);close(p.w/p.sw,declared.referenceScale*s);assert(p.x>=0&&p.y>=0&&p.x+p.w<=w+1e-6&&p.y+p.h<=h+1e-6);}
  for(const p of rails){assert.equal(p.nodes.length,4);assert(p.profileRgba.length>=16);assert(p.nodes[0][0]<p.nodes[3][0]);assert(p.nodes[1][0]<=p.nodes[2][0]);close(p.nodes[1][2],(p.horizontal?9:7)*s);close(p.nodes[2][2],p.nodes[1][2]);}
  close(layout.points[0][0],7*s);close(layout.points[0][1],8*s);
 }
});

test('one material crop retains the same grain density across narrow and tall surfaces',()=>{
 for(const variant of Object.values(contracts)){
  const m=variant.material,ratios=[];
  for(const[w,h]of[[1049.6,64],[570,128],[1488,34],[210,501],[600,240]]){
   const r=materialSource(m.width,m.height,{w,h},m.sourceRect,m.referenceSize,1),[x,y,sw,sh]=r;
   assert(x>=0&&y>=0&&x+sw<=m.width+1e-6&&y+sh<=m.height+1e-6);close(w/sw,h/sh);ratios.push(w/sw);
  }
  for(const scale of ratios)close(scale,ratios[0]);
 }
});

test('Magic preserves whole upper ornaments at its approved fit without changing lower corners or material',()=>{
 const rect={x:10,y:20,w:1516,h:800},normal=fixedLayout('wide',rect),magic=fixedLayout('wide',rect,1,'magic');
 assert.deepEqual(magic.points,normal.points);assert.deepEqual(magic.piece,normal.piece);
 for(const p of magic.parts.filter(p=>p.kind==='corner')){
  const before=normal.parts.find(q=>q.kind==='corner'&&q.name===p.name);
  assert.deepEqual([p.sx,p.sy,p.sw,p.sh],[before.sx,before.sy,before.sw,before.sh]);
  if(p.name.startsWith('top')){close(p.w,before.w*.7);close(p.h,before.h*.7);}else assert.deepEqual(p,before);
 }
 const top=magic.parts.find(p=>p.side==='top'),left=magic.parts.find(p=>p.name==='topLeft');
 close(top.nodes[0][1],left.y);close(top.nodes[0][2],16*left.w/left.sw);
 assert.equal(magic.parts.length,8);
});

test('dynamic dialogue frame keeps complete corners and clamps its art-only outset to the screen',()=>{
 for(const profile of['dialogue','roomy'])for(const available of[0,4,Infinity]){
  const r={x:20,y:30,w:480,h:140},p=dynamicLayout(r,profile,1,available);
  assert.equal(p.corners.length,4);assert.equal(p.rails.length,4);
  assert(p.outset<=available);assert(p.outset<=16);if(profile==='roomy')assert.equal(p.outset,0);
  for(const c of p.corners){assert.deepEqual([c.sx,c.sy,c.sw,c.sh],frameFamily.dynamic.corners[c.name]);close(c.w/c.sw,c.h/c.sh);assert(c.x>=p.box.x&&c.y>=p.box.y&&c.x+c.w<=p.box.x+p.box.w+1e-6&&c.y+c.h<=p.box.y+p.box.h+1e-6);}
  for(const rail of p.rails){assert.equal(rail.kind,'continuation');assert(rail.profileRgba.length>10);}
 }
});

test('invalid source crops are rejected rather than clipping ornaments',()=>{
 for(const r of[{w:0,h:10},{w:10,h:0},{w:-1,h:20},{w:Infinity,h:20}])assert.deepEqual(fit(1728,910,r),[]);
 for(const sourceRect of[[-1,0,100,100],[0,0,1729,910],[0,0,1728,911],[0,0,0,100],[0,0,100,NaN]])assert.deepEqual(fit(1728,910,{w:100,h:100},{sourceRect}),[]);
});

test('natural exposure drawing adds no brightness filter and restores context state',()=>{
 const ctx={filter:'contrast(1.1)',imageSmoothingEnabled:false,imageSmoothingQuality:'low',stack:[],calls:[],save(){this.stack.push([this.filter,this.imageSmoothingEnabled,this.imageSmoothingQuality]);},restore(){[this.filter,this.imageSmoothingEnabled,this.imageSmoothingQuality]=this.stack.pop();},drawImage(...a){this.calls.push({filter:this.filter,args:a});}};
 draw(ctx,{naturalWidth:1728,naturalHeight:910},{x:0,y:0,w:1642.9333333333,h:865});
 assert.equal(ctx.calls.length,1);assert.equal(ctx.calls[0].filter,'none');assert.equal(ctx.filter,'contrast(1.1)');assert.equal(ctx.imageSmoothingEnabled,false);
 const source=fs.readFileSync(path.join(root,'PC-Preview/character-stats-overlay.js'),'utf8');
 assert(!source.includes('inventoryPlainLeftRim'));assert(!source.includes('window-inventory-2k'));
 const css=fs.readFileSync(path.join(root,'PC-Preview/forged-r60.css'),'utf8');
 assert(css.includes('#menuFrame48'));assert(!/menuFrame48[^{}]*\{[^{}]*background:[^;]*url\(/.test(css));
});
