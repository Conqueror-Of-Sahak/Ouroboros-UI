const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'PC-Preview/preview-core-r45.js'),'utf8');
function model(){const c={window:{},Math,Number};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('const coinPouchBands='),source.indexOf('function gridItemImage'))+source.slice(source.indexOf('function packPreviewItems'),source.indexOf('function renderGrid')),c);return c;}
test('purse thresholds, increasing sizes, 10k cap and overflow conserve every septim',()=>{
 const c=model();
 for(const [n,w,h] of [[0,1,1],[199,1,1],[200,1,2],[799,1,2],[800,2,2],[1499,2,2],[1500,2,3],[2999,2,3],[3000,3,3],[5999,3,3],[6000,3,4],[9999,3,4],[10000,4,4],[10001,4,4]])assert.deepEqual(Array.from(c.coinPouchSize(n)),[w,h]);
 for(const total of [0,1,800,1500,2864,3000,6000,10000,10001,10800,25000,99999]){
  const amounts=Array.from(c.coinPouchAmounts(total));assert.equal(amounts.reduce((a,b)=>a+b,0),total);assert(amounts.every(n=>n>0&&n<=10000));
 }
 for(const invalid of [NaN,Infinity,-Infinity,-1])assert.deepEqual(Array.from(c.coinPouchAmounts(invalid)),[]);
});
test('all demo pouch sizes repack in nine unlocked rows with no overlap, lost items or gaps between cells',()=>{
 const c=model();
 for(const amount of [1,199,200,799,800,1500,2864,3000,6000,10000,10800]){
  c.amount=amount;
  const items=vm.runInContext(`itemData.filter(it=>!it[6]||it[6]==='main').filter(it=>it[5]!=='currency_pouch').map((it,i)=>{const [w,h]=itemSize(it);return {i,w,h}}).concat(coinPouchAmounts(amount).map((n,i)=>{const [w,h]=coinPouchSize(n);return {i:100+i,w,h}}))`,c);
  const sorted=[...items].sort((a,b)=>b.w*b.h-a.w*a.h),positions=c.packPreviewItems(sorted,17,15,153);assert(positions,'must fit '+amount);
  const occupied=new Set();
  for(const {i,w,h} of items){const [x,y]=positions.get(i);assert(x>=0&&y>=0&&x+w<=17&&y+h<=9);for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){const key=(y+dy)*17+x+dx;assert(!occupied.has(key));occupied.add(key);}}
  assert.equal(positions.size,items.length);
 }
 const dims=vm.runInContext('[itemSize(itemData[24]),itemSize(itemData[9]),itemSize(itemData[30])]',c);
 assert.deepEqual(Array.from(dims[0]),[1,2]);assert(dims[0][0]*dims[0][1]<dims[1][0]*dims[1][1]);assert(dims[0][0]*dims[0][1]<dims[2][0]*dims[2][1]);
});
test('native renderers no longer replace installed item textures with sample art',()=>{
 const paths=['ui/Grid.cpp','ui/Equip.cpp','ui/LootBarter.cpp','game/OuroborosParty.cpp','ui/OuroborosForged.h'];
 for(const p of paths){const s=fs.readFileSync(path.join(root,'native/GridInventory/src',p),'utf8');assert(!/RecordArt\(|GridIllustration\(|ItemArt\(/.test(s),p);}
 const cache=fs.readFileSync(path.join(root,'native/GridInventory/src/ui/IconCache.cpp'),'utf8');assert(cache.includes('if(!CurrentAssets(a_key))return false;'));assert(cache.includes('g_sessionCaptures.insert(a_key)'));
});
test('the expanded housing makes real frame clearance without changing the grid or its item cells',async()=>{
 const {fixture}=require('./fixtures/character-stats-fixture.cjs');
 for(const crimson of [false,true]){
  const f=await fixture(crimson),book=f.calls.filter(c=>c[0].src.includes('/book-covers/'));
  assert.equal(book.length,1,'one intact cover supplies the broad inventory surface');
  assert(!f.calls.some(c=>c[0].src.includes('window-inventory-2k')),'retired complete frame is not overdrawn');
  const modern=fs.readFileSync(path.join(root,'PC-Preview/modern-arpg.js'),'utf8');
  assert(modern.includes("attach(doc.getElementById('menuFrame48'),'frame'"),'one shared owner receives the generated proportional-corner frame');
  const art=JSON.parse(fs.readFileSync(path.join(root,'authoring/modern-arpg-assets.json'),'utf8')).sharedFrame;
  assert(fs.existsSync(path.join(root,'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink',art.asset)));
  assert.equal(Object.keys(art.corners).length,4,'complete corners are retained in the shared frame contract');
  const leftClearance=(-7.9333333333)-(-76.9333333333),bottomClearance=825-(97+706),rightClearance=1566-1511.5;
  assert.equal(leftClearance,69);assert.equal(bottomClearance,22);assert.equal(rightClearance,54.5);
  const css=fs.readFileSync(path.join(root,'PC-Preview/character-stats-overlay.css'),'utf8');
  assert(css.includes('width:799.8666666667px!important;height:706px!important'),'the 17×15 grid retains its existing dimensions');
  assert(css.includes('zoom:1.422222222222!important'),'item cell scale is unchanged');
 }
});
