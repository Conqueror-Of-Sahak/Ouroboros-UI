'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,'PC-Preview',name),'utf8');

// Execute the shipped fixture, equipment defaults and renderer. These DOM stubs
// only collect its output; they do not reimplement filtering or placement.
function fixture(){
 class Element{
  constructor(){this.children=[];this.style={};this.dataset={};this.classList={remove(){},add(){},toggle(){}};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(){this.children=[];}
  remove(){}
  setAttribute(){}
  querySelectorAll(selector){return selector==='.bag-item'?this.children.filter(n=>n.className?.startsWith('bag-item')):[];}
 }
 const ids=new Map(),get=id=>{if(!ids.has(id))ids.set(id,new Element());return ids.get(id);};
 const h={$:get,document:{createElement:()=>new Element(),querySelectorAll:()=>[]},button:()=>new Element(),asset:s=>s,investments:0};
 h.window=h;vm.createContext(h);
 const reference=read('reference-layout-r34.js'),equipment=reference.split('\n').find(line=>line.startsWith('const equipped='));
 assert(equipment,'the test must use the actual player and companion equipment defaults');
 vm.runInContext(equipment+';window.OuroborosReference34={state:{equipped,dropped:new Set()}};',h);
 const core=read('preview-core-r45.js');
 vm.runInContext(core.slice(core.indexOf('const inventoryCapacity='),core.indexOf('const assetURLs='))+core.slice(core.indexOf('const coinPouchBands='),core.indexOf("$('sortButton').onclick")),h);
 const run=code=>vm.runInContext(code,h),boards=run('playerBoards');
 function snapshot(board='main'){
  const node=boards[board],tiles=node.querySelectorAll('.bag-item'),occupied=new Set(),itemIds=[];
  for(const tile of tiles){
   const d=tile.dataset;itemIds.push(+d.itemIndex);
   assert(+d.col>=0&&+d.row>=0&&+d.col+ +d.w<=+node.dataset.columns&&+d.row+ +d.h<=+node.dataset.rows);
   for(let y=+d.row;y<+d.row+ +d.h;y++)for(let x=+d.col;x<+d.col+ +d.w;x++){
    const cell=y*+node.dataset.columns+x;
    assert(cell<+node.dataset.capacity,'carried items cannot enter locked cells');
    assert(!occupied.has(cell),'carried items cannot overlap');occupied.add(cell);
   }
  }
  assert.equal(new Set(itemIds).size,itemIds.length,'every rendered item has its own identity');
  return {node,tiles,occupied,itemIds,demand:+node.dataset.usedSlots,unplaced:+node.dataset.unplacedCount,
   locked:node.children.filter(n=>n.className==='locked-cell').map(n=>Number(n.title.match(/\d+/)[0])-1)};
 }
 h.renderGrid();return {h,run,snapshot};
}

test('the starting backpack has occupied top rows, an empty usable middle and the original locked lower cells',()=>{
 const {run,snapshot}=fixture(),s=snapshot();
 assert.deepEqual(Array.from(run('[inventoryCapacity.columns,inventoryCapacity.totalRows,inventoryBaseCells,inventoryTotalCells]')),[9,17,77,153]);
 assert.equal(s.demand,53);assert.equal(s.occupied.size,53);assert.equal(s.unplaced,0);assert.equal(s.itemIds.length,21);
 assert(s.itemIds.includes(31),'Banded Horn is carried and visible');
 assert.equal(77-s.occupied.size,24);
 assert(Math.max(...s.occupied)<54,'all starting goods fit within the top six rows');
 for(let cell=54;cell<77;cell++)assert(!s.occupied.has(cell),'the usable rows immediately above the locks stay empty');
 assert.deepEqual(s.locked,Array.from({length:76},(_,i)=>77+i));
});

test('sorting preserves every carried item and does not spend the empty middle or change capacity',()=>{
 const {h,run,snapshot}=fixture(),before=snapshot();run('sorted=true');h.renderGrid();const after=snapshot();
 assert.deepEqual([...after.itemIds].sort((a,b)=>a-b),[...before.itemIds].sort((a,b)=>a-b));
 assert.equal(after.demand,53);assert.equal(after.occupied.size,53);assert.equal(after.unplaced,0);
 assert.equal(after.node.dataset.capacity,'77');assert.equal(after.locked.length,76);
 for(let cell=63;cell<77;cell++)assert(!after.occupied.has(cell),'sorting retains a clear usable band above the locks');
});

test('selection stays on a visible carried item and recovers when that item is removed',()=>{
 const {h,run,snapshot}=fixture();
 let s=snapshot(),active=s.tiles.filter(tile=>tile.className.split(' ').includes('active'));
 assert.equal(active.length,1);assert(s.itemIds.includes(run('selectedItem')));
 run('selectedItem=31');h.renderGrid();
 assert.equal(run('selectedItem'),31,'a valid carried selection is preserved');
 h.OuroborosReference34.state.dropped.add(31);h.renderGrid();s=snapshot();
 active=s.tiles.filter(tile=>tile.className.split(' ').includes('active'));
 assert.equal(active.length,1);assert(s.itemIds.includes(run('selectedItem')));assert.notEqual(run('selectedItem'),31);
});

test('worn equipment and special storage are excluded from carried demand without deleting catalog entries',()=>{
 const {h,run,snapshot}=fixture(),s=snapshot();
 for(const id of Object.values(h.OuroborosReference34.state.equipped.get('player')))assert(!s.itemIds.includes(id));
 assert.deepEqual(snapshot('keys').itemIds,[23]);assert.deepEqual(snapshot('quest').itemIds,[25]);
 assert.equal(run('itemData.length'),36);
 assert.deepEqual(Array.from(run('[itemData[1][0],...itemSize(itemData[1]),itemData[2][0],...itemSize(itemData[2])]')),['Iron Armor',4,4,'Leather Armor',3,3]);
});

test('putting both spare armor sets back in the player bag retains honest overflow and all item records',()=>{
 const {h,run,snapshot}=fixture();run("itemData[1][6]='main';itemData[2][6]='main'");h.renderGrid();const s=snapshot();
 assert.equal(s.demand,78,'actual carried demand is never clamped to capacity');
 assert.equal(s.occupied.size,76);assert.equal(s.unplaced,1);assert(!s.itemIds.includes(31));
 assert.equal(run('itemData[31][0]'),'Banded Horn','an unplaced item remains owned');
 assert.equal(run('itemData.length'),36);assert.equal(s.locked.length,76);
});

test('companion armor still uses its explicit roster even when absent from the player starting bag',()=>{
 for(const [actor,index] of [['auri',2],['taliesin',1]]){
  const {h,run,snapshot}=fixture(),party=read('fix43-party.js');
  run(party.slice(party.indexOf('const roster='),party.indexOf('const races=')));
  h.active=()=>run(`roster.find(member=>member.id===${JSON.stringify(actor)})`);h.worn={};
  run(party.slice(party.indexOf('function followerGrid('),party.indexOf('function gridVersion(')));
  h.followerGrid();assert(!snapshot().itemIds.includes(0),'the companion initially wears the first roster item');
  delete h.OuroborosReference34.state.equipped.get(actor).body;h.followerGrid();
  const tile=snapshot().tiles.find(n=>+n.dataset.itemIndex===0);assert(tile,'unequipped companion armor returns to its bag');
  assert.deepEqual([+tile.dataset.w,+tile.dataset.h],Array.from(run(`itemSize(itemData[${index}])`)));
 }
});
