const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),art=require('../PC-Preview/inventory-tooltip-art.js');
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const specimen={assets:{atlas:{width:1536,height:1024},material:{width:724,height:2172}},surfaces:{
 header:{image:'atlas',sourceRect:[45,22,1446,296]},
 footer:{image:'atlas',sourceRect:[45,354,1446,162]},
 material:{image:'material',sourceRect:[0,0,724,2172]}
},layout:{width:360,top:34,side:30,rail:8.2},exposure:{material:1,ornament:1}};
test('five rarity identities retain the existing score-based palette without tempering labels',()=>{
 assert.deepEqual(art.rarities.map(r=>r.id),['common','uncommon','rare','exquisite','gold']);
 assert.deepEqual(art.rarities.map(r=>r.label),['Common','Uncommon','Rare','Exquisite','Gold']);
 const source=fs.readFileSync(path.join(root,'PC-Preview/loot-frames.js'),'utf8');
 for(const r of art.rarities){assert(source.includes("['"+r.label+"','"+r.metal+"','"+r.ink+"']"));assert.equal(art.rarity(r.band).id,r.id);}
 assert.equal(art.rarity('Legendary').id,'common','a tempering word is never a rarity identity');
});
test('variable cards retain each complete authored header/footer at one uniform width scale',()=>{
 for(const width of [220,360,440])for(const height of [160,260,704]){
  const {pieces,rails}=art.layout(width,height,specimen);
  assert.equal(pieces.length,3);assert.equal(pieces.filter(p=>p.kind==='header').length,1);assert.equal(pieces.filter(p=>p.kind==='footer').length,1);
  for(const p of pieces){
   assert(p.x>=0&&p.y>=0&&p.x+p.w<=width+.0001&&p.y+p.h<=height+.0001);
   const asset=specimen.assets[p.image];
   assert(p.sx>=0&&p.sy>=0&&p.sx+p.sw<=asset.width&&p.sy+p.sh<=asset.height);
   close(p.sw/p.sh,p.w/p.h);
   if(p.kind!=='material'){
    assert.deepEqual([p.sx,p.sy,p.sw,p.sh],specimen.surfaces[p.kind].sourceRect,'the whole ornamental piece is preserved');
    close(p.w,width);
   }
  }
  const header=pieces.find(p=>p.kind==='header'),footer=pieces.find(p=>p.kind==='footer');
  close(header.h,296*width/1446);close(footer.h,162*width/1446);close(footer.y+footer.h,height);
  close(rails[0].x,8.2*width/360);close(rails[1].x,width-rails[0].x);
 }
});
test('the variable body samples only the declared quiet material once',()=>{
 const calls=[],ctx={filter:'none',save(){},restore(){},clearRect(){},fillRect(){},createLinearGradient(){return{addColorStop(){}};},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(...args){calls.push({filter:this.filter,args});}};
 const image={width:1536,height:1024};
 const shape=art.paint(ctx,360,580,specimen,{atlas:image,material:{width:724,height:2172}},4);
 assert.equal(calls.length,3,'one material sample plus two intact frame pieces, without wallpaper repetition');
 const body=shape.pieces.find(p=>p.kind==='material');
 assert.equal(body.sx,0);assert.equal(body.sy,0);assert.equal(body.sw,724);assert(body.sh<=2172);
 assert(calls.every(c=>c.filter==='brightness(1)'),'tooltip natural exposure remains separate from darkened book backgrounds');
 const shorter=art.layout(360,240,specimen).pieces.find(p=>p.kind==='material');
 close(body.w/body.sw,shorter.w/shorter.sw);close(body.h/body.sh,shorter.h/shorter.sh);
 assert.equal(shorter.sy,body.sy,'the stable top crop keeps grain in place as the body grows');
});
test('plain rails join different authored cap widths with a continuous taper',()=>{
 const tapered={...specimen,layout:{...specimen.layout,headerRailInset:5.5,footerRailInset:6.8}};
 const {rails}=art.layout(360,704,tapered);
 assert.equal(rails[0].x,5.5);assert.equal(rails[0].endX,6.8);
 assert.equal(rails[1].x,354.5);assert.equal(rails[1].endX,353.2);
 assert.equal(rails[0].topWidth,rails[1].topWidth);assert.equal(rails[0].bottomWidth,rails[1].bottomWidth);
});
test('screen-edge placement flips before clamping and keeps the entire measured card visible',()=>{
 const screen={w:1280,h:720};
 const right=art.place({w:360,h:240},{x:50,y:110,w:80,h:90},screen,840);
 assert.equal(right.x,852,'bag inspection prefers the open region after both storage grids');
 const flipped=art.place({w:360,h:240},{x:1160,y:650,w:100,h:50},screen,1260);
 assert.equal(flipped.x,788);assert.equal(flipped.y,472);
 for(const viewport of [{w:1280,h:720},{w:640,h:360},{w:220,h:180}])for(const x of [0,viewport.w-1])for(const y of [0,viewport.h-1]){
  const p=art.place({w:360,h:704},{x,y,w:20,h:20},viewport,viewport.w-20);
  assert(p.x>=8&&p.y>=8&&p.x+p.w<=viewport.w-8&&p.y+p.h<=viewport.h-8);
 }
});
test('invalid or undersized geometry cannot crop an ornamental piece or draw outside its source',()=>{
 assert.deepEqual(art.layout(360,40,specimen).pieces,[]);
 assert.deepEqual(art.layout(NaN,500,specimen).pieces,[]);
 const broken=structuredClone(specimen);broken.surfaces.header.sourceRect=[1500,0,100,100];
 assert.equal(art.source(broken,'header'),null);assert.equal(art.intact(broken,'header',{x:0,y:0,w:360,h:72}),null);
 const cap=art.maxHeight(360,specimen);assert(cap>1100&&cap<1300);
 assert.equal(art.layout(360,cap+10,specimen).pieces.filter(p=>p.kind==='material').length,0,'an overlarge body is never height-fitted or repeated');
});
const manifestPath=path.join(root,'authoring/rarity-tooltip-variants.json');
test('the shipped catalog embeds all five exact assets and source rectangles',{skip:!fs.existsSync(manifestPath)},()=>{
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 assert.deepEqual(manifest.tiers.map(t=>t.id),art.rarities.map(r=>r.id));
 for(const tier of manifest.tiers){
  const record=art.contracts[tier.id];assert(record,tier.id+' is embedded');
  const bytes=fs.readFileSync(path.join(root,tier.asset.asset));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),tier.asset.sha256);
  assert.equal(bytes.readUInt32BE(16),tier.asset.width);assert.equal(bytes.readUInt32BE(20),tier.asset.height);
  for(const role of ['header','footer','material'])assert.deepEqual(record.surfaces[role].sourceRect,role==='material'&&manifest.materialAsset?manifest.materialAsset.sourceRect:tier.surfaces[role].sourceRect);
  assert.equal(record.layout.top,tier.layout.titleTop);assert.equal(record.layout.side,tier.layout.sideInset);assert.equal(record.layout.rail,tier.layout.railInset);
  assert.equal(record.exposure.material,manifest.rendering.materialBrightness);assert.equal(record.exposure.ornament,manifest.rendering.frameBrightness);
 }
});
