const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function atlasSize(asset){const png=fs.readFileSync(path.resolve(root,'PC-Preview',asset));assert.equal(png.subarray(1,4).toString(),'PNG');return[png.readUInt32BE(16),png.readUInt32BE(20)];}
class Node{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.style={};this.dataset={};}setAttribute(k,v){this.attrs[k]=String(v)}append(...children){this.children.push(...children)}insertBefore(n,b){const i=this.children.indexOf(b);this.children.splice(i<0?0:i,0,n)}get firstChild(){return this.children[0]}replaceChildren(...c){this.children=c}querySelector(){return null}}
function api(){const c={window:{},document:{documentElement:{dataset:{}},createElementNS:(_,t)=>new Node(t)}};vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview/nordic-frame-r71.js'),'utf8'),c);return c.window.OuroborosNordicFrame71;}
test('ordinary internal frames retain their textured material, with main menu excluded',()=>{
 const a=api();for(const d of Object.values(a.data.frames)){
  assert.notEqual(d.scene,'01_Main_Menu_Load');const svg=new Node('svg');a.draw(svg,d.rect,d.corner);
  const tiles=svg.children;assert.equal(tiles.length,8);assert.equal(tiles.filter(n=>['TL','TR','BL','BR'].includes(n.dataset.silver77Tile)).length,4);
  for(const n of tiles){assert.equal(n.tag,'svg');assert.equal(n.attrs.overflow,'hidden');assert.equal(n.children.length,1);assert(n.children[0].attrs.href.endsWith('/r77/frame-inner.png'));assert.equal(n.children[0].tag,'image');}
  assert.equal(a.matching(d.scene,d.match[0]).key,d.key);
 }
 assert.equal(a.matching('01_Main_Menu_Load',[535,170,935,585]),undefined);
});
test('resizing preserves corner proportions and uses eight nonrepeating bounded crops',()=>{
 const a=api();for(const [w,h]of [[90,38],[691,278],[1536,864],[2560,1440]])for(const scale of [.5,1,1.5]){
 const ps=a.pieces([12,20,w*scale,h*scale],48*scale,scale);
 assert.equal(ps.length,8);assert.equal(ps.filter(p=>p.tile.length===2).length,4);
 for(const p of ps){const[x,y,pw,ph]=p.rect,[sx,sy,sw,sh]=p.source,[tw,th]=atlasSize(p.asset),spec=JSON.parse(fs.readFileSync(path.join(root,'authoring/shared-frame-r79.json'))).styles.Plain,[aw,ah]=spec.logicalSourceSize||spec.physicalSize;assert(tw<=2560&&th<=2560);assert(x>=12-1e-8&&y>=20-1e-8);assert(x+pw<=12+w*scale+1e-8&&y+ph<=20+h*scale+1e-8);assert(pw>0&&ph>0);assert(sx>=0&&sy>=0&&sx+sw<=aw&&sy+sh<=ah);
 if(p.tile.length===2)assert.equal(pw,ph);else assert(pw>0&&ph>0);}
 }
 assert.equal(a.pieces([0,0,0,0]).length,0);
});
test('continuous material is below source artwork and inventory aperture retains its owner',()=>{
 const a=api(),svg=new Node('svg'),source=new Node('image');svg.append(source);a.attach(svg,a.data.frames.journal);
 assert.equal(svg.children.filter(n=>n.attrs['data-ground77']==='single').length,1);assert(svg.children.find(n=>n.attrs['data-ground77']==='single').attrs['clip-path']);
 for(const key of ['inventory','perkTree']){const s=new Node('svg');s.append(source);a.attach(s,a.data.frames[key]);assert.equal(s.children[0],source,'do not close the character/world aperture');}
});
test('frame rebuild preserves the approved R80 tall grid with square inventory cells',()=>{
 const d=JSON.parse(fs.readFileSync(path.join(root,'authoring/concept-inventory-r62.json'))),approved=JSON.parse(fs.readFileSync(path.join(root,'authoring/approved-inventory-layout-r79.json')));
 assert.equal(d.grid.logicalColumns,9);assert.equal(d.grid.visibleRows,17);
 assert.deepEqual(d.grid.rect,approved.rects.grid);
 assert(Math.abs(d.grid.cell*9-d.grid.rect[2])<1e-5);
 assert(Math.abs(d.grid.cell*17-d.grid.rect[3])<1e-5);
});

test('message boxes use the four-corner symbol image and do not change main-menu art',()=>{const a=api(),svg=new Node('svg');a.attach(svg,a.data.frames.confirmation);const tiles=svg.children.filter(n=>n.dataset.silver77Tile);assert.equal(tiles.length,8);assert.equal(tiles.filter(n=>n.dataset.silver77Tile.length===2).length,4);assert(tiles.every(n=>n.children[0].attrs.href.endsWith('/frame-message.png')));});

test('message borders preserve four triquetra corners at 64 units from the approved ornate source',()=>{
 const a=api(),r=[489,284,691,308];
 const grid=a.pieces(r,44,1,false,false),message=a.pieces(r,44,1,true,true),outer=a.pieces(r,44,1,true,false);
 assert.equal(grid.length,8);assert.equal(message.length,8);assert.equal(outer.length,8);
 for(let i=0;i<8;i++){
  assert.notDeepEqual(Array.from(outer[i].source),Array.from(grid[i].source));
  assert(outer[i].asset.endsWith('/r80/menu-frame.png'));
  assert.deepEqual(atlasSize(outer[i].asset),[1672,941]);
  assert.deepEqual(atlasSize(message[i].asset),[1671,941]);
  if(message[i].tile.length===2){assert.deepEqual(Array.from(message[i].rect.slice(2)),[64,64]);assert.deepEqual(Array.from(grid[i].rect.slice(2)),[8,8]);}
 }
 assert.deepEqual(Array.from(message[4].source),[13,9,200,200]);
 const svg=new Node('svg');a.draw(svg,r,44,1,true,true);
 for(const piece of svg.children){assert.equal(Number(piece.children[0].attrs.width),1671);assert.equal(Number(piece.children[0].attrs.height),941);}
});

test('large menu shells use the exact supplied bitmap and measured sealed ground',()=>{
 const a=api();for(const key of ['magic','journal','stats','system','mcm','container','inspect']){
  const svg=new Node('svg');a.attach(svg,a.data.frames[key]);
  const tiles=svg.children.filter(n=>n.dataset.silver77Tile);
  const clip=svg.children.find(n=>n.tag==='defs').children[0];assert.equal(clip.children.length,1,'no retired rectangular navbar ground');assert.equal(clip.children[0].tag,'polygon');
  assert.equal(clip.children[0].attrs.points.split(' ').length,a.exactOuter79.sealContour.length);
  assert.equal(tiles.length,8,key);
  for(const tile of tiles)assert(tile.children[0].attrs.href.endsWith('/r80/menu-frame.png'),key);
  for(const tile of tiles.filter(n=>n.dataset.silver77Tile.length===2)){
   const source=a.exactOuter79.slices[tile.dataset.silver77Tile];
   assert(Math.abs(Number(tile.attrs.width)/Number(tile.attrs.height)-source[2]/source[3])<1e-10,key);
  }
 }
});

test('shared torn-ink frame uses bounded nonoverlapping strips and proportional corners',()=>{
 const a=api();for(const key of ['inventory','magic','journal','stats','system','mcm','container','inspect']){
  const r=a.data.frames[key].rect,parts=a.pieces(r,32,1,true,false);
  assert.deepEqual(parts,a.pieces(r,32,1,true,false));assert.equal(parts.length,8);
  for(const p of parts){const sx=p.rect[2]/p.source[2],sy=p.rect[3]/p.source[3];
   if(p.tile.length===2)assert(Math.abs(sx/sy-1)<1e-8,key+' corner distortion');
   assert(p.source[0]>=0&&p.source[1]>=0&&p.source[0]+p.source[2]<=1672&&p.source[1]+p.source[3]<=941);
   assert(p.rect[0]>=r[0]&&p.rect[1]>=r[1]&&p.rect[0]+p.rect[2]<=r[0]+r[2]+1e-8&&p.rect[1]+p.rect[3]<=r[1]+r[3]+1e-8);
   for(const q of parts){if(p===q)continue;const overlapX=Math.min(p.rect[0]+p.rect[2],q.rect[0]+q.rect[2])-Math.max(p.rect[0],q.rect[0]),overlapY=Math.min(p.rect[1]+p.rect[3],q.rect[1]+q.rect[3])-Math.max(p.rect[1],q.rect[1]);assert(overlapX<1e-8||overlapY<1e-8,'frame pieces must not double-paint or cover content');}
  }
  assert(parts.find(p=>p.tile==='B').rect[3]>parts.find(p=>p.tile==='T').rect[3],'bottom preserves room for the approved torn ink');
 }
});
